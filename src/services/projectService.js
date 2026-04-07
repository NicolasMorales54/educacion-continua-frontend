const Project = require("../models/Project");
const ProjectEntity = require("../models/ProjectEntity");
const Faculty = require("../models/Faculty");
const Program = require("../models/Program"); 
const Entity = require("../models/Entity");
const Comment = require("../models/Comment");
const { errorsConstants } = require("../constants/errors.constant");
const cloudinary = require("../config/cloudinary");
const path = require("path");
const { ref } = require("process");
const { canTransition, validateRequiredFields } = require("../utils/transitionRules");

/** 🧩 Crear proyecto con entidades vinculadas */
 
exports.createProject = async (payload, user) => {


  const { faculty, year } = payload;
  if (!faculty) {
    throw new Error("El campo 'faculty' es obligatorio.");
  }

  const projectYear = year || new Date().getFullYear();

  // Buscar último proyecto del año actual que empiece por EXT + Año
  const lastProject = await Project.find({
    code: { $regex: `^EXT${projectYear}\\d+$` }
  })
    .sort({ createdAt: -1 })
    .limit(1)
    .lean();

  let nextNumber = 1;

  if (lastProject.length > 0) {
    const lastCode = lastProject[0].code; // Ej: EXT2026001

    // Regex correcta usando constructor
    const regex = new RegExp(`^EXT${projectYear}(\\d+)$`);
    const match = lastCode.match(regex);

    if (match && match[1]) {
      nextNumber = parseInt(match[1]) + 1;
    }
  }

  // Construcción del nuevo código
  const generatedSequence = String(nextNumber).padStart(3, "0");
  const generatedCode = `EXT${projectYear}${generatedSequence}`;

  // Crear proyecto
  const newProject = new Project({
    ...payload,
    code: generatedCode,
    createdBy: user.id,
    status: "en_formulacion",
  });

  await newProject.save();
  return newProject;
};



/** 📋 Obtener todos los proyectos (populate completo) */
const basePopulate = [
  { path: "faculty", select: "name code decano", ref: "Faculty", populate: { path: "decano", select: "firstName firstLastName email", ref: "User"  } },
  { path: "program", select: "name code director faculty", populate: { path: "director", select: "firstName firstLastName email", ref: "User"  } },
  { path: "coauthors", select: "firstName firstLastName email" },
  { path: "students", select: "firstName firstLastName email" },
  { 
    path: "entity", 
    model: "ProjectEntity",
    populate: { path: "entity", select: "name typeEntity" }
  },
  { path: "comments" }
];

// ========================================================
// 1️⃣ ADMINISTRADOR / FRIES  → TODOS LOS PROYECTOS
// ========================================================
exports.getAllProjects = async () => {
  const projects = await Project.find()
    .populate(basePopulate)
    .sort({ createdAt: -1 })
    .lean();

  return projects;
};

// ========================================================
// 2️⃣ FORMULADOR → SOLO PROYECTOS QUE ÉL CREÓ
// ========================================================
exports.getProjectsByCreator = async (userId) => {
  const projects = await Project.find({ createdBy: userId })
    .populate(basePopulate)
    .sort({ createdAt: -1 })
    .lean();

  return projects;
};

// ========================================================
// 3️⃣ DECANO → PROYECTOS DE SU FACULTAD + STATUS en_revision_decano
// ========================================================
exports.getProjectsForDecano = async (decanoId) => {
  // 1) Buscar la facultad del decano
  const faculty = await Faculty.findOne({ decano: decanoId }).lean();

  if (!faculty) return []; // No está asociado como decano

  // 2) Proyectos filtrados por facultad y estado
  const projects = await Project.find({
    faculty: faculty._id,
    status: "en_revision_decano"
  })
    .populate(basePopulate)
    .sort({ createdAt: -1 })
    .lean();

  return projects;
};

// ========================================================
// 4️⃣ DIRECTOR DE PROGRAMA → PROYECTOS DE SU PROGRAMA + STATUS en_revision_director
// ========================================================
exports.getProjectsForDirectorPrograma = async (directorId) => {
  // 1) Obtener el programa del director
  const program = await Program.findOne({ director: directorId }).lean();

  if (!program) return []; // No dirige ningún programa

  // 2) Obtener proyectos filtrados
  const projects = await Project.find({
    program: program._id,
    status: "en_revision_director"
  })
    .populate(basePopulate)
    .sort({ createdAt: -1 })
    .lean();

  return projects;
};

// ========================================================
// 5️⃣ VICERRECTORÍA → TODOS LOS PROYECTOS EN ese ESTADO
// ========================================================
exports.getProjectsByStatus = async (status) => {
  const projects = await Project.find({ status })
    .populate(basePopulate)
    .sort({ createdAt: -1 })
    .lean();

  return projects;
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

  } catch (e) {
    console.warn("⚠ No se pudieron eliminar projectentities:", e.message);
  }

  // 4️⃣ Eliminar el proyecto
  const deleted = await Project.findByIdAndDelete(projectId);
  return deleted;
};
exports.getProjectsForUser = async (user) => {
  const role = user.roles;
  const userId = user.id;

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


/** 📎 Agregar documento adjunto */
/* ============================================================
   📌 Obtener proyecto completo
============================================================ */
exports.getProjectById = async (projectId) => {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");
  return project;
};

/* ============================================================
   📌 Registrar documento en el proyecto
============================================================ */
exports.addProjectDocument = async (projectId, docData) => {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  project.documents = project.documents || [];

  project.documents.push({
    name: docData.name,
    url: docData.url,
    type: docData.type,
    publicId: docData.publicId,
    uploadedBy: docData.uploadedBy,
    uploadedAt: new Date(),
  });

  await project.save();
  return project;
};

/* ============================================================
   📌 Obtener documentos del proyecto
============================================================ */
exports.getProjectDocuments = async (projectId) => {
  const project = await Project.findById(projectId).select("documents title code");
  if (!project) throw new Error("Proyecto no encontrado");
  return project.documents;
};

/* ============================================================
   📌 Eliminar documento del proyecto
============================================================ */
exports.deleteProjectDocument = async (projectId, documentId) => {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  const document = project.documents.find((doc) => doc._id.toString() === documentId);

  if (!document) {
    throw new Error("Documento no encontrado");
  }

  // 🔥 Cloudinary delete only if exists
  if (document.publicId) {
    try {
      await cloudinary.uploader.destroy(document.publicId);
    } catch (err) {
      console.warn("⚠ No se pudo eliminar de Cloudinary:", err.message);
    }
  }

  project.documents = project.documents.filter(
    (doc) => doc._id.toString() !== documentId
  );

  await project.save();
  return true;
};

/* ============================================================
   📌 Actualizar documento (metadatos o archivo)
============================================================ */
exports.updateProjectDocument = async (projectId, documentId, updateData) => {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  const index = project.documents.findIndex(
    (doc) => doc._id.toString() === documentId
  );

  if (index === -1) {
    throw new Error("Documento no encontrado");
  }

  const oldDoc = project.documents[index];

  // Si el documento tiene nuevo archivo → borrar el anterior
  if (updateData.publicId && oldDoc.publicId) {
    try {
      await cloudinary.uploader.destroy(oldDoc.publicId);
    } catch (err) {
      console.warn("⚠ No se pudo eliminar archivo anterior:", err.message);
    }
  }

  // Mezclar datos anteriores con nuevos
  project.documents[index] = {
    ...oldDoc._doc,
    ...updateData,
    uploadedAt: new Date(),
  };

  await project.save();

  return project.documents[index];
};

exports.changeStatus = async (projectId, roles, nextStatus) => {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  // 🔍 Selección correcta del rol
  let role = null;

  if (Array.isArray(roles)) {
    if (roles.includes("administrador")) role = "administrador";
    else if (roles.includes("fries")) role = "fries";
    else role = roles[0]; // el primero si no es admin ni fries
  } else {
    role = roles;
  }

  const currentStatus = project.status;

  // 🔐 Validar transición
  const valid = canTransition(role, currentStatus, nextStatus);
  if (!valid) throw new Error("No puedes cambiar a ese estado.");

  // 🛑 Validar campos obligatorios si avanza
  if (nextStatus !== "en_formulacion") {
    const validationError = validateRequiredFields(project);
    if (validationError) throw new Error(validationError);
  }

  // Guardar estado
  project.status = nextStatus;
  await project.save();

  return {
    message: "Estado actualizado",
    status: project.status,
  };
};