const projectService = require("../services/projectService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");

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
    if (!deleted) {
      return res.status(404).send({ success: false, message: deleted });
    }
    return res.status(200).send({ success: true });
  } catch (error) {
    return handlerError(res, 500, error.message || errorsConstants.serverError);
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
    const { id } = req.params; // ID del proyecto
    const { name } = req.body;
    const file = req.files?.file;
    const user = req.user; // opcional, si el usuario está autenticado

    if (!file) return handlerError(res, 400, "No se ha proporcionado un archivo.");

    // Validar extensión
    const allowedExts = ["pdf", "jpg", "jpeg", "png", "docx", "xlsx"];
    const fileExt = file.name.split(".").pop().toLowerCase();

    if (!allowedExts.includes(fileExt)) {
      return handlerError(res, 400, "Extensión de archivo no permitida.");
    }

    // 📤 Subida a Cloudinary (usando streamifier)
    const streamUpload = () =>
      new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `projects/${id}`,
            resource_type: "auto", // Permite PDFs, imágenes, etc.
          },
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );
        streamifier.createReadStream(file.data).pipe(stream);
      });

    const uploadResult = await streamUpload();

    // 🧠 Guardar información del documento en la BD
    const updatedProject = await projectService.addProjectDocument(id, {
      name,
      url: uploadResult.secure_url,
      type: fileExt,
      uploadedBy: user?.id || "system",
      publicId: uploadResult.public_id,
    });

    return res.status(200).send(updatedProject);
  } catch (error) {
    console.error("Error al subir documento:", error);
    return handlerError(res, 500, error.message || errorsConstants.serverError);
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
    const user = req.user;

    // Obtener el proyecto con sus documentos
    const project = await projectService.getProjectById(id);
    if (!project) {
      return handlerError(res, 404, errorsConstants.notFound);
    }

    // Buscar el documento dentro del proyecto
    const doc = project.documents.find((d) => d._id.toString() === documentId);
    if (!doc) {
      return handlerError(res, 404, errorsConstants.notFound);
    }

    // 🧹 Eliminar archivo de Cloudinary si existe
    if (doc.publicId) {
      try {
        const result = await cloudinary.uploader.destroy(doc.publicId, {
          resource_type: "auto",
        });
        console.log("✅ Archivo eliminado de Cloudinary:", result);
      } catch (error) {
        console.warn("⚠️ No se pudo eliminar de Cloudinary:", error.message);
      }
    }

    // 🧾 Eliminar del arreglo de documentos
    project.documents = project.documents.filter(
      (d) => d._id.toString() !== documentId
    );
    await project.save();

    return res.status(200).send({
      message: "Documento eliminado correctamente de Cloudinary y del proyecto.",
    });
  } catch (error) {
    console.error("Error en deleteDocument:", error);
    return handlerError(res, 500, errorsConstants.serverError);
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
};
