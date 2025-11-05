const entityService = require("../services/entityService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");

const create = async (req, res) => {
  try {

    const { name, nit, typeEntity, sector, representative, contactEmail, contactPhone, address, city, country, website } = req.body;
    if(!name || !nit || !typeEntity){
      return handlerError(res, 400, errorsConstants.inputRequired);
    }
    const created = await entityService.createEntity(name, nit, typeEntity, sector, representative, contactEmail, contactPhone, address, city, country, website);
    return res.status(201).send(created);
  } catch (error) {
    return handlerError(res, 500, error.message || errorsConstants.serverError);
  }
};

const getAll = async (req, res) => {
  try {
    const { q } = req.query;
    const list = await entityService.getAllEntities(q);
    return res.status(200).send(list);
  } catch (error) {
    console.error("Error en getAll:", error);
    return handlerError(res, 500, errorsConstants.serverError);
  }
};
const toggle = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await entityService.toggleEntityActive(id);
    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const getAllEntities = async (req, res) => {
  try {
    const entities = await entityService.getAll();
    return res.status(200).send(entities);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
  };

const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await entityService.getEntityById(id);
    if (!doc) return handlerError(res, 404, errorsConstants.entityNotFound || 'Entity not found');
    return res.status(200).send(doc);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const update = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const updated = await entityService.updateEntity(id, data);
    if (!updated) return handlerError(res, 404, errorsConstants.entityNotFound || 'Entity not found');
    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const remove = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await entityService.deleteEntity(id);
    return res.status(200).send({ success: true, id: deleted._id });
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

module.exports = {
  create,
  getAll,
  getById,
  update,
  remove,
  getAllEntities,
  toggle,
};
