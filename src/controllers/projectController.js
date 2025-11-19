const projectService = require("../services/projectService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");
const { uploader } = require("cloudinary").v2;
const create = async (req, res) => {
  try {
    const payload = req.body;
    const userRole = req.user?.role;
    const user = req.user;
    // 🔐 Verificar roles permitidos
    const allowedRoles = ["formulador", "fries", "administrador"];
    if (!allowedRoles.includes(userRole)) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    if (
      !payload.title ||
      !payload.typeProject ||
      !payload.year ||
      !payload.semester ||
      !payload.faculty
    ) {
      return handlerError(res, 400, errorsConstants.inputRequired);
    }

    // ✅ Crear proyecto
    const created = await projectService.createProject(payload, user);
    return res.status(201).send(created);
  } catch (error) {
    console.error("Error al crear proyecto:", error);
    return handlerError(res, 500, error.message || errorsConstants.serverError);
  }
};

const getAll = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.user.id;

    const allowedRoles = [
      "administrador",
      "decano",
      "director_programa",
      "fries",
      "formulador",
    ];

    if (!allowedRoles.includes(userRole)) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    let projects;

    // 🔹 Filtros según el rol
    if (["administrador", "fries"].includes(userRole)) {
      projects = await projectService.getAllProjects();
    } else if (userRole === "formulador") {
      projects = await projectService.getProjectsByDirector(userId);
    } else if (userRole === "decano") {
      projects = await projectService.getProjectsByStatus("en_revision_decano");
    } else if (userRole === "director_programa") {
      projects = await projectService.getProjectsByStatus("en_revision_director");
    } else {
      projects = [];
    }

    return res.status(200).send(projects);
  } catch (error) {
    console.error("Error al obtener proyectos:", error);
    return handlerError(res, 500, errorsConstants.serverError);
  }
};
const getProjectsForUser = async (req, res) => {
  try {
    userRole = req.user
    const projects = await projectService.getProjectsForUser(userRole);
    return res.status(200).send(projects);
  } catch (error) {
    console.error(error);
    return res.status(500).send({ message: "Error en el servidor" });
  }
};
const getById = async (req, res) => {
  try {
    const usersValid = ["administrador", "decano", "director_programa", "fries","formulador"];
        if (!usersValid.includes(req.user.role)){
          return handlerError(res, 403, errorsConstants.unauthorized);
        }
    const { id } = req.params;
    const doc = await projectService.getProjectById(id);
    if (!doc)
      return handlerError(
        res,
        404,
        errorsConstants.notFound || "Project not found"
      );
    return res.status(200).send(doc);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const update = async (req, res) => {
  try {
    const usersValid = [
      "administrador",
      "decano",
      "director_programa",
      "fries",
      "formulador",
    ];
    if (!usersValid.includes(req.user.role)) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }
    const { id } = req.params;
    const data = req.body;
    const updated = await projectService.updateProject(id, data);
    if (!updated)
      return handlerError(
        res,
        404,
        errorsConstants.notFound || "Project not found"
      );
    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const remove = async (req, res) => {
  try {
    const usersValid = ["administrador", "fries", "formulador"];
    if (!usersValid.includes(req.user.role)) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const { id } = req.params;

    const deleted = await projectService.deleteProject(id);

    return res.status(200).send({
      success: true,
      message: "Proyecto y entidades vinculadas eliminados correctamente",
      deleted
    });

  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/** 📤 Enviar proyecto al siguiente estado (flujo de revisión) */
const updateStatus = async (req, res) => {
  try {
    const usersValid = [
      "administrador",
      "decano",
      "director_programa",
      "fries",
      "vicerrectoria",
      "formulador",
    ];
    if (!usersValid.includes(req.user.role)) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }
    const { id } = req.params;
    const { newStatus } = req.body;

    const updated = await projectService.updateProjectStatus(id, newStatus);
    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/** 🧾 Registrar revisión (comentarios, observaciones, aprobaciones) */
const addReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewedBy, role, comment, status } = req.body;

    const updated = await projectService.addProjectReview(id, {
      reviewedBy,
      role,
      comment,
      status,
    });

    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/** 📎 Agregar documento adjunto */
const addDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, url, type, uploadedBy } = req.body;

    const updated = await projectService.addProjectDocument(id, {
      name,
      url,
      type,
      uploadedBy,
    });

    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

const uploadDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const file = req.files?.file;
    const user = req.user;

    if (!file)
      return handlerError(res, 400, "No se ha proporcionado un archivo.");

    const allowedExts = ["pdf", "jpg", "jpeg", "png", "docx", "xlsx"];
    const fileExt = file.name.split(".").pop().toLowerCase();

    if (!allowedExts.includes(fileExt)) {
      return handlerError(res, 400, "Extensión de archivo no permitida.");
    }

    // 📤 SUBIR A CLOUDINARY
    const streamUpload = () =>
      new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `projects/${id}`,
            resource_type: "auto",
          },
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );
        streamifier.createReadStream(file.data).pipe(stream);
      });

    const uploadResult = await streamUpload();

    // Guardar en BD
    const updatedProject = await projectService.addProjectDocument(id, {
      name,
      url: uploadResult.secure_url,
      type: fileExt,
      uploadedBy: user?.id,
      publicId: uploadResult.public_id, // 👈 AHORA SI SE GUARDA
    });

    return res.status(200).send(updatedProject);
  } catch (error) {
    console.error("Error al subir documento:", error);
    return handlerError(res, 500, error.message);
  }
};


/** 📂 Obtener todos los documentos de un proyecto */
const getDocuments = async (req, res) => {
  try {
    const { id } = req.params;
    const docs = await projectService.getProjectDocuments(id);
    return res.status(200).send(docs);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const deleteDocument = async (req, res) => {
  try {
    const { id, documentId } = req.params;

    const project = await projectService.getProjectById(id);
    if (!project) {
      return handlerError(res, 404, "Proyecto no encontrado");
    }

    const doc = project.documents.find(
      (d) => d._id.toString() === documentId
    );

    if (!doc) {
      return handlerError(res, 404, "Documento no encontrado");
    }

    // Detectar resource_type según extensión
    const extension = doc.type?.toLowerCase();

    // 🗑 Eliminar en Cloudinary
    if (doc.publicId) {
      try {
        const result = await uploader.destroy(doc.publicId);

        console.log("Cloudinary delete result:", result);
      } catch (err) {
        console.warn("⚠️ No se pudo eliminar en Cloudinary:", err.message);
      }
    }

    // Quitar de la BD
    project.documents = project.documents.filter(
      (d) => d._id.toString() !== documentId
    );
    await project.save();

    return res.status(200).send({
      message: "Documento eliminado correctamente.",
    });
  } catch (error) {
    console.error("Error en deleteDocument:", error);
    return handlerError(res, 500, error.message);
  }
};
const updateDocument = async (req, res) => {
  try {
    const { id, documentId } = req.params;
    const { name } = req.body;
    const file = req.files?.file;

    const updateData = {};

    if (name) updateData.name = name;

    // 📁 Si viene archivo, procesarlo
    if (file) {
      const allowedExts = ["pdf", "docx", "xlsx", "jpg", "jpeg", "png"];
      const ext = file.name.split(".").pop().toLowerCase();

      if (!allowedExts.includes(ext)) {
        return handlerError(res, 400, "Extensión no permitida");
      }

      // Subir a Cloudinary
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `projects/${id}`,
            resource_type: "auto",
          },
          (error, uploadResult) => {
            if (uploadResult) resolve(uploadResult);
            else reject(error);
          }
        );

        streamifier.createReadStream(file.data).pipe(stream);
      });

      updateData.url = result.secure_url;
      updateData.type = ext;
      updateData.publicId = result.public_id;
    }

    const updatedDoc = await projectService.updateProjectDocument(
      id,
      documentId,
      updateData
    );

    return res.status(200).send({
      message: "Documento actualizado correctamente",
      document: updatedDoc,
    });
  } catch (error) {
    console.error("❌ Error en updateDocument:", error);
    return handlerError(res, 500, error.message);
  }
};



module.exports = {
  create,
  getAll,
  getById,
  update,
  remove,
  updateStatus,
  addReview,
  addDocument,
  uploadDocument,
  getDocuments,
  deleteDocument,
  updateDocument,
  getProjectsForUser
};
