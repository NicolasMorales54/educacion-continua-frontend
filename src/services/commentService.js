const Comment = require("../models/Comment");
const Project = require("../models/Project");

/** 📌 Crear comentario */
exports.createComment = async (projectId, authorId, data) => {
  const { text, visibleToFormulator = true } = data;
 // Obtener proyecto
    const project = await Project.findById(projectId);
    if (!project) return handlerError(res, 404, "Proyecto no encontrado");
  
  if (!text || text.trim() === "") {
    throw new Error("El comentario no puede estar vacío");
  }

  // Crear comentario
  const comment = await Comment.create({
    projectId,
    author: authorId,
    text,
    visibleToFormulator,
  });

  // Asociarlo al proyecto
  await Project.findByIdAndUpdate(projectId, {
    $push: { comments: comment._id },
  });

  return await Comment.findById(comment._id)
    .populate("author", "firstName firstLastName roles email")
    .lean();
};

exports.getProjectById = async (projectId) => {
  return await Project.findById(projectId).lean();
}

/** 📌 Obtener comentarios por proyecto */
exports.getCommentsByProject = async (projectId, userRoles) => {
  let comments = await Comment.find({ projectId })
    .populate("author", "firstName firstLastName roles email")
    .sort({ createdAt: 1 })
    .lean();

  const roles = Array.isArray(userRoles) ? userRoles : [userRoles];

  // Formular, FRIES, Administrador → pueden ver TODO
  if (
    roles.includes("formulador") ||
    roles.includes("fries") ||
    roles.includes("administrador")
  ) {
    return comments;
  }

  // Decano y director_programa también pueden ver TODO
  if (
    roles.includes("decano") ||
    roles.includes("director_programa")
  ) {
    return comments;
  }

  // Otros roles → solo comentarios visibles
  return comments.filter((c) => c.visibleToFormulator === true);
};

/** 📌 Actualizar comentario */
exports.updateComment = async (commentId, userId, data) => {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new Error("Comentario no encontrado");

  if (comment.author.toString() !== userId) {
    throw new Error("No puedes editar comentarios de otros usuarios");
  }

  comment.text = data.text ?? comment.text;
  if (data.visibleToFormulator !== undefined) {
    comment.visibleToFormulator = data.visibleToFormulator;
  }

  await comment.save();

  return await Comment.findById(commentId)
    .populate("author", "firstName firstLastName role email")
    .lean();
};

/** 📌 Eliminar comentario */
exports.deleteComment = async (commentId, userId, userRole) => {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new Error("Comentario no encontrado");

  // Solo autor o administrador o fries pueden eliminar
  if (
    comment.author.toString() !== userId &&
    !["administrador", "fries"].includes(userRole)
  ) {
    throw new Error("No tienes permisos para eliminar este comentario");
  }

  await Comment.findByIdAndDelete(commentId);

  // Remover del proyecto
  await Project.updateMany({ comments: commentId }, { $pull: { comments: commentId } });

  return true;
};
