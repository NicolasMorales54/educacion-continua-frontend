const commentService = require("../services/commentService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");

/** 📌 Crear comentario */
const create = async (req, res) => {
  try {
    const { projectId } = req.params;
    const user = req.user;

    const allowedRoles = ["formulador", "fries", "administrador", "decano", "director_programa"];
    if (!allowedRoles.includes(user.role)) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const comment = await commentService.createComment(projectId, user.id, req.body);
    return res.status(201).send(comment);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/** 📌 Obtener comentarios del proyecto */
const getByProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    const allowedRoles = ["formulador", "fries", "administrador", "decano", "director_programa"];
    if (!allowedRoles.includes(req.user.role)) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const comments = await commentService.getCommentsByProject(projectId, req.user.role);
    return res.status(200).send(comments);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/** 📌 Actualizar comentario */
const update = async (req, res) => {
  try {
    const { commentId } = req.params;
    const comment = await commentService.updateComment(commentId, req.user.id, req.body);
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

    return res.status(200).send({ message: "Comentario eliminado correctamente" });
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
