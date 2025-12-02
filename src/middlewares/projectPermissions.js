// middleware/projectPermissions.js
const Project = require("../models/Project");

exports.ensureCanUpload = async (req, res, next) => {
  try {
    const projectId = req.params.id;
    const user = req.user;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).send("Proyecto no encontrado");

    const roles = user.roles || [];

    // administrador y fries siempre pueden
    if (roles.includes("administrador") || roles.includes("fries")) {
      return next();
    }

    // formulador → solo cuando está en formulación
    if (
      roles.includes("formulador") &&
      project.createdBy.toString() === user.id &&
      project.status === "en_formulacion"
    ) {
      return next();
    }

    // director de programa
    if (
      roles.includes("director_programa") &&
      project.status === "en_revision_director"
    ) {
      return next();
    }

    // decano
    if (
      roles.includes("decano") &&
      project.status === "en_revision_decano"
    ) {
      return next();
    }

    return res.status(403).send("No tienes permisos para subir documentos");
  } catch (error) {
    return res.status(500).send(error.message);
  }
};
exports.ensureCanDelete = async (req, res, next) => {
  try {
    const { id, documentId } = req.params;
    const user = req.user;

    const project = await Project.findById(id);
    if (!project) return res.status(404).send("Proyecto no encontrado");

    const document = project.documents.find(
      (d) => d._id.toString() === documentId
    );
    if (!document) return res.status(404).send("Documento no encontrado");

    const roles = user.roles || [];

    // administrador y fries siempre pueden
    if (roles.includes("administrador") || roles.includes("fries")) {
      return next();
    }

    // autor del documento
    if (document.uploadedBy.toString() === user.id) {
      return next();
    }

    // formulador → solo mientras el proyecto está en formulación
    if (
      roles.includes("formulador") &&
      project.createdBy.toString() === user.id &&
      project.status === "en_formulacion"
    ) {
      return next();
    }

    return res.status(403).send("No tienes permisos para eliminar este documento");
  } catch (err) {
    return res.status(500).send(err.message);
  }
};
