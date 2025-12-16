const projectService = require("../services/projectService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");
const { uploader } = require("cloudinary").v2;
const { hasRole } = require("../utils/roles");


const create = async (req, res) => {
  try {
    const payload = req.body;
    const user = req.user;

    if (!hasRole(user, ["formulador", "fries", "administrador"])) {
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

    const created = await projectService.createProject(payload, user);
    return res.status(201).send(created);

  } catch (error) {
    console.error("Error al crear proyecto:", error);
    return handlerError(res, 500, error.message || errorsConstants.serverError);
  }
};

/* ============================================================
   📌 GET ALL PROJECTS (según rol)
============================================================ */
const getAll = async (req, res) => {
  try {
    const user = req.user;

    if (!hasRole(user, [
      "administrador",
      "decano",
      "director_programa",
      "fries",
      "formulador",
      "vicerrectoria"
    ])) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    let projects = [];

    if (hasRole(user, ["administrador", "fries"])) {
      projects = await projectService.getAllProjects();
    }
    else if (hasRole(user, ["formulador"])) {
      projects = await projectService.getProjectsByCreator(user.id);
    }
    else if (hasRole(user, ["decano"])) {
      projects = await projectService.getProjectsForDecano(user.id);
    }
    else if (hasRole(user, ["director_programa"])) {
      projects = await projectService.getProjectsForDirectorPrograma(user.id);
    }
    else if (hasRole(user, ["vicerrectoria"])) {
      projects = await projectService.getProjectsByStatus("en_revision_vicerrectoria");
    }

    return res.status(200).send(projects);

  } catch (error) {
    console.error("Error al obtener proyectos:", error);
    return handlerError(res, 500, errorsConstants.serverError);
  }
};


/* ============================================================
   📌 GET PROJECTS FOR SPECIFIC USER
============================================================ */
const getProjectsForUser = async (req, res) => {
  try {
    const user = req.user;
    const projects = await projectService.getProjectsForUser(user);
    return res.status(200).send(projects);

  } catch (error) {
    console.error(error);
    return handlerError(res, 500, "Error en el servidor");
  }
};

/* ============================================================
   📌 GET PROJECT BY ID
============================================================ */
const getById = async (req, res) => {
  try {
    if (!hasRole(req.user, [
      "administrador",
      "decano",
      "director_programa",
      "fries",
      "formulador",
    ])) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const { id } = req.params;
    const doc = await projectService.getProjectById(id);

    if (!doc) {
      return handlerError(res, 404, errorsConstants.notFound);
    }

    return res.status(200).send(doc);

  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 UPDATE PROJECT
============================================================ */
const update = async (req, res) => {
  try {
    if (!hasRole(req.user, [
      "administrador",
      "decano",
      "director_programa",
      "fries",
      "formulador",
    ])) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const { id } = req.params;
    const updated = await projectService.updateProject(id, req.body);

    if (!updated) {
      return handlerError(res, 404, errorsConstants.notFound);
    }

    return res.status(200).send(updated);

  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 DELETE PROJECT
============================================================ */
const remove = async (req, res) => {
  try {
    if (!hasRole(req.user, ["administrador", "fries", "formulador"])) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const { id } = req.params;
    const deleted = await projectService.deleteProject(id);

    return res.status(200).send({
      success: true,
      message: "Proyecto eliminado correctamente",
      deleted,
    });

  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/* ============================================================
   📌 UPDATE STATUS WORKFLOW
============================================================ */
const updateStatus = async (req, res) => {
  try {
    if (!hasRole(req.user, [
      "administrador",
      "decano",
      "director_programa",
      "fries",
      "vicerrectoria",
      "formulador",
    ])) {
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

/* ============================================================
   📌 ADD REVIEW / OBSERVACIONES
============================================================ */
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



/* ============================================================
   📌 UPLOAD DOCUMENT WITH CLOUDINARY
============================================================ */
const uploadDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const file = req.files?.file;
    const { name } = req.body;
    const user = req.user;

    if (!file) {
      return handlerError(res, 400, "No se ha proporcionado un archivo.");
    }

    const allowed = ["pdf", "jpg", "jpeg", "png", "docx", "xlsx"];
    const ext = file.name.split(".").pop().toLowerCase();

    if (!allowed.includes(ext)) {
      return handlerError(res, 400, "Extensión no permitida.");
    }

    // 📤 Subir a Cloudinary usando STREAM
    const uploadStream = () =>
      new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: `projects/${id}`, resource_type: "auto" },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        streamifier.createReadStream(file.data).pipe(stream);
      });

    const uploaded = await uploadStream();

    // Guardar en BD
    const updatedProject = await projectService.addProjectDocument(id, {
      name,
      type: ext,
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
      uploadedBy: user.id,
    });

    return res.status(200).send(updatedProject);

  } catch (error) {
    console.error("Error al subir documento:", error);
    return handlerError(res, 500, error.message);
  }
};

/* ============================================================
   📄 OBTENER DOCUMENTOS
============================================================ */
const getDocuments = async (req, res) => {
  try {
    const { id } = req.params;
    const docs = await projectService.getProjectDocuments(id);
    return res.status(200).send(docs);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   🗑️ ELIMINAR DOCUMENTO
============================================================ */
const deleteDocument = async (req, res) => {
  try {
    const { id, documentId } = req.params;

    // Obtener proyecto primero
    const project = await projectService.getProjectById(id);
    if (!project) return handlerError(res, 404, "Proyecto no encontrado");

    const doc = project.documents.find(
      (d) => d._id.toString() === documentId
    );
    if (!doc) return handlerError(res, 404, "Documento no encontrado");

    // Eliminar en Cloudinary
    if (doc.publicId) {
      try {
        await cloudinary.uploader.destroy(doc.publicId);
      } catch (err) {
        console.warn("⚠ Cloudinary delete failed:", err.message);
      }
    }

    // Eliminar de Mongo
    project.documents = project.documents.filter(
      (d) => d._id.toString() !== documentId
    );
    await project.save();

    return res.status(200).send({ message: "Documento eliminado correctamente." });

  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR DOCUMENTO
============================================================ */
const updateDocument = async (req, res) => {
  try {
    const { id, documentId } = req.params;
    const { name } = req.body;
    const file = req.files?.file;

    const updateData = {};
    if (name) updateData.name = name;

    // Si viene archivo nuevo, subirlo
    if (file) {
      const allowed = ["pdf", "docx", "xlsx", "jpg", "jpeg", "png"];
      const ext = file.name.split(".").pop().toLowerCase();

      if (!allowed.includes(ext)) {
        return handlerError(res, 400, "Extensión no permitida");
      }

      const uploaded = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: `projects/${id}`, resource_type: "auto" },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        streamifier.createReadStream(file.data).pipe(stream);
      });

      updateData.url = uploaded.secure_url;
      updateData.type = ext;
      updateData.publicId = uploaded.public_id;
    }

    const updated = await projectService.updateProjectDocument(
      id,
      documentId,
      updateData
    );

    return res.status(200).send({
      message: "Documento actualizado correctamente",
      document: updated,
    });

  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};
const changeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { nextStatus } = req.body;
    const roles = req.user.roles;
    
    const result = await projectService.changeStatus(
      id,
      roles,
      nextStatus
    );

    return res.status(200).send(result);

  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

module.exports = {
  create,
  getAll,
  getProjectsForUser,
  getById,
  update,
  remove,
  updateStatus,
  addReview,
  uploadDocument,
  getDocuments,
  deleteDocument,
  updateDocument,
  changeStatus
};
