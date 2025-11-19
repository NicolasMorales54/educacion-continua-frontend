const facultyService = require("../services/facultyService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");

const createFaculty = async (req, res) => {
  try {
    const { code, name, description, decano } = req.body;
    if (!code || !name) return handlerError(res, 400, errorsConstants.inputRequired);

    const created = await facultyService.createFaculty({ code, name, description, decano });
    if (!created || typeof created === "string") {
      return handlerError(res, 400, created || errorsConstants.facultyNotCreate);
    }

    return res.status(201).send(created);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const getAllFaculties = async (req, res) => {
  try {
    const faculties = await facultyService.getAllFaculties();
    return res.status(200).send(faculties);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const getFacultyById = async (req, res) => {
  try {
    const { id } = req.params;
    const faculty = await facultyService.getFacultyById(id);
    if (!faculty) return handlerError(res, 404, errorsConstants.facultyNotFound);
    return res.status(200).send(faculty);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const updateFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const updated = await facultyService.updateFaculty(id, data);
    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const toggleFacultyActive = async (req, res) => {
  try {
    const { id } = req.params;

    const updated = await facultyService.toggleFacultyActive(id);
    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

const deleteFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    const removed = await facultyService.deleteFaculty(id);
    return res.status(200).send({ success: true, message: 'Faculty.deleted.successfully', removed });
  } catch (error) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

module.exports = {
  createFaculty,
  getAllFaculties,
  getFacultyById,
  updateFaculty,
  toggleFacultyActive,
  deleteFaculty,
};
