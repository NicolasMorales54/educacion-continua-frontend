const { errorsConstants } = require("../constants/errors.constant");
const { handlerError } = require("../handlers/errors.handlers");
const projectEntityService = require("../services/projectEntityService");

exports.create = async (req, res) => {
  try {

    const { project, entity, aporteEspecie, aporteEfectivo } = req.body;
    if(!project || !entity) {
      return handlerError(res, 400, errorsConstants.inputRequired);
    }

    const created = await projectEntityService.createProjectEntity(
      project,
      entity,
      aporteEspecie,
      aporteEfectivo
    );
  
    return res.status(201).send(created);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

exports.listByProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const entities = await projectEntityService.getEntitiesByProject(projectId);
    return res.status(200).json(entities);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await projectEntityService.updateProjectEntity(id, req.body);
    return res.status(200).json(updated);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await projectEntityService.deleteProjectEntity(id);
    return res.status(200).json(result);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};
