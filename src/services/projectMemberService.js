const Project = require("../models/Project");
const User = require("../models/User");

// 🟢 Obtener todos los miembros de un proyecto
exports.getProjectMembers = async (projectId) => {
  const project = await Project.findById(projectId)
    .populate("director", "firstName firstLastName email role academic_program")
    .populate("coauthors", "firstName firstLastName email academic_program role")
    .populate("students", "firstName firstLastName email academic_program role")
    .lean();

  if (!project) return null;

  return {
    director: project.director || null,
    coauthors: project.coauthors || [],
    students: project.students || [],
  };
};

// 🟢 Agregar miembro al proyecto
exports.addProjectMember = async ({ project, user, roleInProject }) => {
  const projectDoc = await Project.findById(project);
  console.log("projectDoc", projectDoc);
  if (!projectDoc) throw new Error("Proyecto no encontrado");

  const userDoc = await User.findById(user);
  if (!userDoc) throw new Error("Usuario no encontrado");

  if (roleInProject === "director") {
    if (projectDoc.director) {
      throw new Error("El proyecto ya tiene un director asignado");
    }
    projectDoc.director = user;
  } else if (roleInProject === "coautor") {
    if (projectDoc.coauthors.includes(user)) {
      throw new Error("El coautor ya está vinculado");
    }
    projectDoc.coauthors.push(user);
  } else if (roleInProject === "estudiante") {
    if (projectDoc.students.includes(user)) {
      throw new Error("El estudiante ya está vinculado");
    }
    projectDoc.students.push(user);
  } else {
    throw new Error("Rol inválido");
  }

  await projectDoc.save();

  const updated = await Project.findById(project)
    .populate("director")
    .populate("coauthors")
    .populate("students");

  return updated;
};

// 🟢 Eliminar miembro de un proyecto
exports.removeProjectMember = async ({ projectId, role, userId }) => {
  const project = await Project.findById(projectId);
  if (!project) throw new Error("Proyecto no encontrado");

  if (role === "director") {
    project.director = undefined;
  } else if (role === "coautor") {
    project.coauthors = project.coauthors.filter(
      (id) => id.toString() !== userId
    );
  } else if (role === "estudiante") {
    project.students = project.students.filter(
      (id) => id.toString() !== userId
    );
  } else {
    throw new Error("Rol inválido");
  }

  await project.save();
  return { success: true };
};
