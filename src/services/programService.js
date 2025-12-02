const Program = require("../models/Program");
const Faculty = require("../models/Faculty");
const User = require("../models/User");
const Project = require("../models/Project");

// =====================================================
// 📌 Crear Programa
// =====================================================
exports.createProgram = async (data) => {
  const program = new Program(data);
  return await program.save();
};

exports.programRemove = async (programId) => {
  return await Program.findByIdAndUpdate(programId,
      { director: null },
      { new: true }
    ); },

// =====================================================
// 📌 Obtener todos los programas
// =====================================================
exports.getAllPrograms = async () => {
  return await Program.find()
    .populate("faculty", "name code")
    .populate("director", "firstName firstLastName email")
    .sort({ createdAt: -1 })
    .lean();
};
exports.getDirectorsProgram = async () => {
  // usuarios con rol director_programa
  const directors = await User.find({ roles: "director_programa" })
    .select("firstName firstLastName email roles")
    .lean();

  // Buscar qué programa tiene director asignado
  const programs = await Program.find()
    .select("director _id")
    .lean();

  // crear mapa de director → programa
  const assignmentMap = {};
  programs.forEach((p) => {
    if (p.director) {
      assignmentMap[p.director.toString()] = p._id.toString();
    }
  });

  // Agregar campo assignedProgram
  return directors.map((d) => ({
    ...d,
    assignedProgram: assignmentMap[d._id] || null,
  }));
};
// =====================================================
// 📌 Obtener un programa por ID
// =====================================================
exports.getProgramById = async (id) => {
  return await Program.findById(id)
    .populate("faculty", "name code")
    .populate("director", "firstName firstLastName email")
    .lean();
};

// =====================================================
// 📌 Actualizar programa
// =====================================================
exports.updateProgram = async (id, data) => {
  return await Program.findByIdAndUpdate(id, data, { new: true })
    .populate("faculty")
    .populate("director")
    .lean();
};

// =====================================================
// 📌 Eliminar programa
// =====================================================
exports.deleteProgram = async (id) => {
  return await Program.findByIdAndDelete(id);
};

// =====================================================
// 📌 Asignar director al programa
// =====================================================
exports.assignDirector = async (programId, directorId) => {
  const program = await Program.findById(programId);
  if (!program) throw new Error("Programa no encontrado");

  // Obtener director actual (si existe)
  const previousDirector = program.director;

  // 1. Si el programa ya tenía director → lo liberamos
  if (previousDirector) {
    await User.findByIdAndUpdate(previousDirector, {
      $unset: { assignedProgram: "" },
    });
  }

  // 2. Asignamos el nuevo director
  const newDirector = await User.findById(directorId);
  if (!newDirector) throw new Error("Director no encontrado");

  if (!newDirector.roles.includes("director_programa"))
    throw new Error("El usuario no tiene rol director_programa");

  // Marcar nuevo director como asignado
  await User.findByIdAndUpdate(directorId, {
    assignedProgram: programId,
  });

  // 3. Actualizar el programa
  program.director = directorId;
  await program.save();

  return await Program.findById(programId)
    .populate("faculty", "name")
    .populate("director", "firstName firstLastName email assignedProgram");
};

// =====================================================
// 📌 Asignar programa a un proyecto
// =====================================================
exports.assignProgramToProject = async (projectId, programId) => {
  const program = await Program.findById(programId);
  if (!program) throw new Error("Programa no existe");

  return await Project.findByIdAndUpdate(
    projectId,
    { program: programId },
    { new: true }
  )
    .populate("faculty")
    .populate("program")
    .populate("director");
};

exports.getProgramsByFaculty = async (facultyId) => {
  return await Program.find({ faculty: facultyId })
    .populate("faculty", "name code")
    .populate("director", "firstName firstLastName email")
    .sort({ name: 1 })
    .lean();
}
