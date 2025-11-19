const Project = require("../models/Project");
const ProjectEntity = require("../models/ProjectEntity");
const Faculty = require("../models/Faculty"); 
const Entity = require("../models/Entity");
const Comment = require("../models/Comment");
const { errorsConstants } = require("../constants/errors.constant");
const cloudinary = require("../config/cloudinary");
const path = require("path");

/** 🧩 Crear proyecto con entidades vinculadas */

exports.createProject = async (payload, user) => {
  const { faculty, code } = payload;

  // ⚙️ Verificar que faculty y code vengan en el payload
  if (!faculty || !code) {
    throw new Error("El campo 'faculty' y 'code' (prefijo base) son obligatorios.");
  }

  // 🧩 Prefijo: usar el code directamente (por ejemplo, '115')
  const prefix = String(code).trim().toUpperCase();

  // 🔎 Buscar el último proyecto que comience con ese prefijo
  const lastProject = await Project.findOne({ code: { $regex: `^${prefix}PROY` } })
    .sort({ createdAt: -1 })
    .select("code")
    .lean();

  let nextNumber = 1;

  if (lastProject?.code) {
    // Extrae el número consecutivo (ej: de "115PROY007" obtiene "007")
    const match = lastProject.code.match(/PROY(\d+)/);
    if (match) {
      nextNumber = parseInt(match[1]) + 1;
    }
  }

  // 🧮 Formatear número a 3 dígitos (001, 002, ...)
  const formattedNumber = String(nextNumber).padStart(3, "0");

  // 🆕 Generar nuevo código completo
  const generatedCode = `${prefix}PROY${formattedNumber}`;

  // 🧱 Crear nuevo proyecto
  const newProject = new Project({
    ...payload,
    code: generatedCode,
    createdBy: user._id,
    status: "en_formulacion",
  });

  await newProject.save();
  return newProject;
};

/** 📋 Obtener todos los proyectos (populate completo) */
exports.getAllProjects = async () => {
  const projects = await Project.find()
    .populate({
      path: "faculty",
      model: "Faculty",
      select: "name code",
    })
    .populate({
      path: "director",
      model: "User",
      select: "firstName firstLastName email",
    })
    .populate({
      path: "coauthors",
      model: "User",
      select: "firstName firstLastName email",
    })
    .populate({
      path: "students",
      model: "User",
      select: "firstName firstLastName email",
    })
    .populate({
      path: "entity",
      model: "ProjectEntity",
      populate:{ path:"entity" ,select: "name typeEntity",}
    })
    .populate("comments")
    .sort({ createdAt: -1 })
    .lean();

  return projects.map((project) => ({
    ...project,
    faculty: project.faculty || "Sin asignar",
    director: project.director || null,
    coauthors: project.coauthors || [],
    students: project.students || [],
    comments: project.comments || [],
  }));
};

// 🔹 Proyectos creados por un formulador
exports.getProjectsByDirector = async (userId) => {
  const projects = await Project.find({ director: userId })
    .populate({
      path: "director",
      model: "User",
      select: "firstName firstLastName email",
    })
    .sort({ createdAt: -1 })
    .lean();

  return projects.map((project) => ({
    ...project,
    faculty: project.faculty || "Sin asignar",
    director: project.director || null,
  }));
};

// 🔹 Proyectos filtrados por estado
exports.getProjectsByStatus = async (status) => {
  const projects = await Project.find({ status })
    .populate({
      path: "director",
      model: "User",
      select: "firstName firstLastName email",
    })
    .sort({ createdAt: -1 })
    .lean();

  return projects.map((project) => ({
    ...project,
    faculty: project.faculty || "Sin asignar",
    director: project.director || null,
  }));
};

/** 🔍 Obtener un proyecto por ID */
exports.getProjectById = async (id) => {  
  return await Project.findById(id)
  .populate({
    path: "faculty",
    model: "Faculty",
    select: "name code",
  })
  .populate({
    path: "director",
    model: "User",
    select: "firstName firstLastName academic_program email",
  })
  .populate({
    path: "coauthors",
    model: "User",
    select: "firstName firstLastName academic_program email",
  })
  .populate({
    path: "students",
    model: "User",
    select: "firstName firstLastName academic_program email",
  });
};

/** ✏️ Actualizar datos generales del proyecto */
exports.updateProject = async (id, data) => {
  return await Project.findByIdAndUpdate(id, data, { new: true });
};

/** ❌ Eliminar proyecto */
exports.deleteProject = async (projectId) => {
  // 1️⃣ Buscar proyecto
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  if (project.status !== "en_formulacion") {
    throw new Error("Solo se pueden eliminar proyectos en formulación");
  }

  // 2️⃣ Eliminar documentos del proyecto en Cloudinary
  if (Array.isArray(project.documents)) {
    for (const doc of project.documents) {
      if (doc.publicId) {
        try {
          await cloudinary.uploader.destroy(doc.publicId, {
            resource_type: "raw",
          });
        } catch (e) {
          console.warn("⚠ No se pudo eliminar archivo Cloudinary:", e.message);
        }
      }
    }
  }

  // 3️⃣ Eliminar ProjectEntity asociados al proyecto
  try {
    await ProjectEntity.deleteMany({ project: projectId });
    console.log("✔ ProjectEntities eliminados");
  } catch (e) {
    console.warn("⚠ No se pudieron eliminar projectentities:", e.message);
  }

  // 4️⃣ Eliminar el proyecto
  const deleted = await Project.findByIdAndDelete(projectId);
  return deleted;
};
exports.getProjectsForUser = async (user) => {
  const role = user.role;
  const userId = user.id;
  console.log('llega acá');
  // ADMINISTRADOR Y FRIES VEN TODO
  if (role === "administrador" || role === "fries") {
    return Project.find()
      .populate("faculty")
      .populate("director")
      .populate("coauthors")
      .populate("students");
  }

  // FORMULADOR — ve solo los creados por él
  if (role === "formulador") {
    return Project.find({ createdBy: userId })
      .populate("faculty")
      .populate("director");
  }

  // DECANO — ve SOLO proyectos de su facultad
  if (role === "decano") {
    console.log(userId);
    const faculty = await Faculty.findOne({ decano: userId });
    if (!faculty) return []; // No tiene facultad asignada

    return Project.find({
      faculty: faculty._id,
      status: "en_revision_decano",
    })
      .populate("faculty")
      .populate("director");
  }

  // DIRECTOR DE PROGRAMA — si lo necesitas luego
  if (role === "director_programa") {
    return Project.find({
      status: "en_revision_director",
      director: userId, // según tu flujo
    }).populate("faculty");
  }

  return []; // roles sin acceso
};



/** 🔄 Actualizar estado del proyecto */
exports.updateProjectStatus = async (id, newStatus) => {
  const validStatuses = [
    "en_formulacion",
    "en_revision_director",
    "en_revision_decano",
    "en_revision_fries",
    "aprobado",
    "rechazado",
  ];

  if (!validStatuses.includes(newStatus)) {
    throw new Error("Estado inválido para el proyecto");
  }

  const updated = await Project.findByIdAndUpdate(
    id,
    { status: newStatus },
    { new: true }
  );
  if (!updated) throw new Error("Proyecto no encontrado");
  return updated;
};

/** 🧾 Registrar revisión */
exports.addProjectReview = async (id, reviewData) => {
  const project = await Project.findById(id);
  if (!project) throw new Error("Proyecto no encontrado");

  project.reviewHistory.push(reviewData);
  await project.save();
  return project;
};

/** 📎 Agregar documento adjunto */
exports.addProjectDocument = async (projectId, docData) => {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  project.documents = project.documents || [];
  project.documents.push({
    name: docData.name,
    url: docData.url,
    type: docData.type,
    uploadedBy: docData.uploadedBy,
    publicId: docData.publicId,
    uploadedAt: new Date(),
  });

  await project.save();
  return project;
};

// 📤 Subir documento a Cloudinary y registrar en el proyecto
exports.uploadProjectDocument = async (projectId, file, metadata, user) => {
  if (!file) throw new Error("Debe adjuntar un archivo.");

  const ext = path.extname(file.name).toLowerCase().replace(".", "");
  let fileType = "otro";

  if (["pdf"].includes(ext)) fileType = "pdf";
  else if (["doc", "docx"].includes(ext)) fileType = "documento";
  else if (["xls", "xlsx", "csv"].includes(ext)) fileType = "excel";
  else if (["jpg", "jpeg", "png", "gif"].includes(ext)) fileType = "imagen";
  else if (["zip", "rar", "7z"].includes(ext)) fileType = "comprimido";
  else if (["mp4", "mov", "avi"].includes(ext)) fileType = "video";

  // 📤 Subir a Cloudinary
  const result = await cloudinary.uploader.upload(file.tempFilePath, {
    folder: `siprex/projects/${projectId}`,
    resource_type: "auto",
  });

  // Guardar en MongoDB
  const updated = await Project.findByIdAndUpdate(
    projectId,
    {
      $push: {
        documents: {
          name: metadata.name || file.name,
          type: fileType,
          url: result.secure_url,
          uploadedBy: user._id,
        },
      },
    },
    { new: true }
  ).populate("createdBy", "firstName firstLastName email");

  return updated;
};

/** 📂 Obtener documentos */
exports.getProjectDocuments = async (projectId) => {
  const project = await Project.findById(projectId).select("documents title code");
  if (!project) throw new Error("Proyecto no encontrado");
  return project.documents;
};

/** 🗑️ Eliminar documento */
exports.deleteProjectDocument = async (projectId, documentId) => {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  project.documents = project.documents.filter(
    (doc) => doc._id.toString() !== documentId
  );

  await project.save();
  return project;
};

exports.updateProjectDocument = async (projectId, documentId, updateData) => {
   try {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  const docIndex = project.documents.findIndex(
    (doc) => doc._id.toString() === documentId
  );

  if (docIndex === -1) {
    throw new Error("Documento no encontrado");
  }

  const doc = project.documents[docIndex];

  // 🗑 Eliminar archivo anterior si viene un nuevo publicId
  if (updateData.publicId && doc.publicId) {
    await cloudinary.uploader.destroy(doc.publicId);
   
     
  }

  // Mezclar el documento anterior con los nuevos datos
  project.documents[docIndex] = {
    ...doc._doc,
    ...updateData,
    uploadedAt: new Date(),
  };

  await project.save();

  return project.documents[docIndex];
  }
  catch (err) {
      console.warn("⚠ No se pudo eliminar el archivo antiguo:", err.message);
    }
};
