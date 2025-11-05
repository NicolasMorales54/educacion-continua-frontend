const { errorsConstants } = require("../constants/errors.constant");
const { handlerError } = require("../handlers/errors.handlers");
const projectMemberService = require("../services/projectMemberService");

// 🔹 Obtener todos los miembros de un proyecto
exports.getProjectMembers = async (req, res) => {
  try {
    const { projectId } = req.params;
    if (!projectId) {
      return handlerError(res, 400, errorsConstants.inputRequired);
    }

    const members = await projectMemberService.getProjectMembers(projectId);
    return res.status(200).send(members);
  } catch (error) {
    console.error("❌ Error en getProjectMembers:", error);
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

// 🔹 Agregar miembro (director, coautor o estudiante)
exports.addProjectMember = async (req, res) => {
  try {
    const { project, user, roleInProject } = req.body;

    if (!project || !user || !roleInProject) {
      return handlerError(res, 400, errorsConstants.inputRequired);
    }

    const updatedProject = await projectMemberService.addProjectMember({
      project,
      user,
      roleInProject,
    });

    return res.status(201).send(updatedProject);
  } catch (error) {
    console.error("❌ Error en addProjectMember:", error.message);
    return handlerError(
      res,
      500,
      error.message || errorsConstants.serverError
    );
  }
};

// 🔹 Eliminar miembro
exports.removeProjectMember = async (req, res) => {
  try {
    const { projectId, role, userId } = req.params;

    if (!projectId || !role || !userId) {
      return handlerError(res, 400, errorsConstants.inputRequired);
    }

    const result = await projectMemberService.removeProjectMember({
      projectId,
      role,
      userId,
    });

    return res.status(200).send(result);
  } catch (error) {
    console.error("❌ Error en removeProjectMember:", error.message);
    return handlerError(
      res,
      500,
      error.message || errorsConstants.serverError
    );
  }
};
