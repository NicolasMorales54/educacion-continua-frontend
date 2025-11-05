const ProjectEntity = require("../models/ProjectEntity");
const Entity = require("../models/Entity");
const Project = require("../models/Project");

// Crear relación proyecto-entidad
exports.createProjectEntity = async (project, entity, aporteEspecie, aporteEfectivo) => {

  const projectExist = await Project.findById(project);
  if (!projectExist) throw new Error("Proyecto no encontrado");

  const entityExist = await Entity.findById(entity);
  if (!entityExist) throw new Error("Entidad no encontrada");
  const existing = await ProjectEntity.findOne({ project, entity });
  if (existing) throw new Error("La entidad ya está vinculada al proyecto");
  
  const created = await ProjectEntity.create({
    project,
    entity,
    aporteEspecie,
    aporteEfectivo,
  });
  
  // 💥 Esto actualiza directamente el documento en Mongo sin necesidad de markModified
  await Project.updateOne(
    { _id: project },
    { $push: { entity: created._id } }
  );

  return created;
};



// Obtener todas las entidades vinculadas a un proyecto
exports.getEntitiesByProject = async (projectId) => {
  return await ProjectEntity.find({ project: projectId })
    .populate("entity", "name nit typeEntity sector")
    .sort({ createdAt: -1 });
};

// Actualizar aportes de una entidad vinculada
exports.updateProjectEntity = async (id, data) => {
  const updated = await ProjectEntity.findByIdAndUpdate(id, data, { new: true });
  if (!updated) throw new Error("Vinculación no encontrada");
  return updated;
};

// Eliminar una entidad del proyecto
exports.deleteProjectEntity = async (id) => {
  const link = await ProjectEntity.findById(id);
  if (!link) throw new Error("Vinculación no encontrada");

  await Project.findByIdAndUpdate(link.project, {
    $pull: { entity: id },
  });

  await link.deleteOne();
  return { message: "Entidad desvinculada correctamente" };
};
