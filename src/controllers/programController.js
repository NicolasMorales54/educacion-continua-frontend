const programService = require("../services/programService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");

// =====================================================
// 📌 Crear Programa
// =====================================================
exports.create = async (req, res) => {
  try {
    const program = await programService.createProgram(req.body);
    return res.status(201).send(program);
  } catch (error) {
    return handlerError(res, 400, error.message);
  }
};

// =====================================================
// 📌 Listar todos
// =====================================================
exports.getAll = async (req, res) => {
  try {
    const programs = await programService.getAllPrograms();
    return res.status(200).send(programs);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};
exports.getDirectorsProgram = async (req, res) => {
  try {
    const users = await userService.getDirectorsProgram();
    return res.status(200).send(users);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};
// =====================================================
// 📌 Obtener por ID
// =====================================================
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const program = await programService.getProgramById(id);
    return res.status(200).send(program);
  } catch (error) {
    return handlerError(res, 404, error.message);
  }
};

// =====================================================
// 📌 Actualizar programa
// =====================================================
exports.update = async (req, res) => {
  try {
    const program = await programService.updateProgram(req.params.id, req.body);
    return res.status(200).send(program);
  } catch (error) {
    return handlerError(res, 400, error.message);
  }
};

// =====================================================
// 📌 Eliminar programa
// =====================================================
exports.remove = async (req, res) => {
  try {
    await programService.deleteProgram(req.params.id);
    return res.status(200).send({ message: "Programa eliminado" });
  } catch (error) {
    return handlerError(res, 400, error.message);
  }
};

// =====================================================
// 📌 Asignar director a un programa
// =====================================================
exports.assignDirector = async (req, res) => {
  try {
    const { programId } = req.params;
    const { directorId } = req.body;

    const program = await programService.assignDirector(programId, directorId);

    return res.status(200).send(program);
  } catch (error) {
    return handlerError(res, 400, error.message);
  }
};
exports.removeDirector = async (req, res) => {
  try {
    const { programId } = req.params;

    const updated = await programService.programRemove(programId);

    return res.status(200).send(updated);
  } catch (error) {
    return handlerError(res, 400, error.message);
  }
};
// =====================================================
// 📌 Asignar programa a un proyecto
// =====================================================
exports.assignProgramToProject = async (req, res) => {
  try {
    const { projectId, programId } = req.params;

    const updatedProject = await programService.assignProgramToProject(
      projectId,
      programId
    );

    return res.status(200).send(updatedProject);
  } catch (error) {
    return handlerError(res, 400, error.message);
  }
};

exports.getByFaculty = async (req, res) => {
  try {
    const { facultyId } = req.params;
    const programs = await programService.getProgramsByFaculty(facultyId);
    return res.status(200).send(programs);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};