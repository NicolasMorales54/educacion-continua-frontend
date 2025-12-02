const commentService = require("../services/commentService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");
const { hasRole } = require("../utils/roles");
/** 📌 Crear comentario */
const create = async (req, res) => {
  try {

    const { projectId } = req.params;
    const user = req.user;
    const roles = user.roles || [];

   if(!projectId, !roles, !user){
    return handlerError(res, 400, errorsConstants.inputRequired);
   }
    const project = await commentService.getProjectById(projectId);
    if (!project) {
      return handlerError(res, 404, "Proyecto no encontrado");
    }
    const state = project.status;
    // 🔥 FRIES y ADMIN siempre pueden comentar
    if (roles.includes("fries") || roles.includes("administrador")) {
      const comment = await commentService.createComment(
        projectId,
        user.id,
        req.body
      );
      return res.status(201).send(comment);
    }

    // ⛔ Formulador NO puede comentar nunca
    if (roles.includes("formulador")) {
      return handlerError(res, 403, "No tienes permiso para comentar.");
    }

    // 🎓 Director de Programa — solo en en_revision_director
    if (roles.includes("director_programa")) {
      if (state !== "en_revision_director") {
        return handlerError(
          res,
          403,
          "Solo puedes comentar cuando el proyecto está en revisión del director."
        );
      }
    }

    // 🎓 Decano — solo en en_revision_decano
    if (roles.includes("decano")) {
      if (state !== "en_revision_decano") {
        return handlerError(
          res,
          403,
          "Solo puedes comentar cuando el proyecto está en revisión del decano."
        );
      }
    }

    // 🏛 Vicerrectoría — solo en en_revision_vicerrectoria
    if (roles.includes("vicerrectoria")) {
      if (state !== "en_revision_vicerrectoria") {
        return handlerError(
          res,
          403,
          "Solo puedes comentar cuando el proyecto está en revisión de vicerrectoría."
        );
      }
    }

    // Si cumple condiciones → crear comentario
    const comment = await commentService.createComment(
      projectId,
      user.id,
      req.body
    );

    return res.status(201).send(comment);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/** 📌 Obtener comentarios del proyecto */
const getByProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const user = req.user;
    const roles = req.user.roles;

    if (
      !hasRole(user, [
        "formulador",
        "fries",
        "administrador",
        "decano",
        "director_programa",
      ])
    ) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }
    const comments = await commentService.getCommentsByProject(
      projectId,
      roles
    );
    return res.status(200).send(comments);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/** 📌 Actualizar comentario */
const update = async (req, res) => {
  try {
    const { commentId } = req.params;
    const comment = await commentService.updateComment(
      commentId,
      req.user.id,
      req.body
    );
    return res.status(200).send(comment);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/** 📌 Eliminar comentario */
const remove = async (req, res) => {
  try {
    const { commentId } = req.params;

    await commentService.deleteComment(commentId, req.user.id, req.user.role);

    return res
      .status(200)
      .send({ message: "Comentario eliminado correctamente" });
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

module.exports = {
  create,
  getByProject,
  update,
  remove,
};
