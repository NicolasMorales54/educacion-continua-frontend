// services/statisticsService.js
const Project = require("../models/Project");
const User = require("../models/User");
const Faculty = require("../models/Faculty");

exports.getDashboardSummary = async () => {
  // 1) Métricas principales del dashboard
  const [
    totalProjects,
    projectsByStatusAgg,
    projectsByTypeAgg,
    projectsByFacultyAgg,
    projectsByYearAgg,
    studentsTotal,
    teachersTotal,
    studentsInProjectsAgg,
    teachersInProjectsAgg,
    populationsAgg,
  ] = await Promise.all([
    Project.countDocuments(),

    // Proyectos por estado
    Project.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),

    // Proyectos por tipo (Remunerado / Solidario)
    Project.aggregate([
      {
        $group: {
          _id: "$typeProject",
          count: { $sum: 1 },
        },
      },
    ]),

    // Proyectos por facultad
    Project.aggregate([
      {
        $group: {
          _id: "$faculty",
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "faculties",
          localField: "_id",
          foreignField: "_id",
          as: "faculty",
        },
      },
      { $unwind: "$faculty" },
      {
        $project: {
          _id: 0,
          facultyId: "$faculty._id",
          facultyName: "$faculty.name",
          count: 1,
        },
      },
    ]),

    // Proyectos por año
    Project.aggregate([
      {
        $group: {
          _id: { $year: "$createdAt" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // Total estudiantes activos
    User.countDocuments({ roles: "estudiante", delete: false }),

    // Total docentes activos
    User.countDocuments({ roles: "docente", delete: false }),

    // Estudiantes únicos dentro de proyectos
    Project.aggregate([
      { $unwind: "$students" },
      { $group: { _id: "$students" } },
      { $count: "count" },
    ]),

    // 🔥 Docentes únicos (director + coautores) SIN repetirse
    Project.aggregate([
      {
        $project: {
          teachers: {
            $setUnion: [
              [
                { $ifNull: ["$director", null] } // Director como array
              ],
              "$coauthors", // Coautores array
            ],
          },
        },
      },
      { $unwind: "$teachers" },
      { $match: { teachers: { $ne: null } } },
      { $group: { _id: "$teachers" } },
      { $count: "count" },
    ]),

    // Poblaciones globales (sumando ciclos_vital, condicion, grupo)
    Project.aggregate([
      {
        $project: {
          population_groups: {
            $concatArrays: [
              "$populations.ciclo_vital",
              "$populations.condicion",
              "$populations.grupo",
            ],
          },
        },
      },
      { $unwind: "$population_groups" },
      {
        $group: {
          _id: "$population_groups.name",
          count: { $sum: "$population_groups.numberOfPeople" },
        },
      },
      { $sort: { count: -1 } },
    ]),
  ]);

  // Sanitizar valores
  const studentsInProjects = studentsInProjectsAgg[0]?.count || 0;
  const teachersInProjects = teachersInProjectsAgg[0]?.count || 0;

  // Tasas
  const totalUsers = studentsTotal + teachersTotal;
  const totalParticipantsUnique = studentsInProjects + teachersInProjects;

  const studentParticipationRate =
    studentsTotal > 0 ? (studentsInProjects / studentsTotal) * 100 : 0;

  const teacherParticipationRate =
    teachersTotal > 0 ? (teachersInProjects / teachersTotal) * 100 : 0;

  const institutionalParticipationRate =
    totalUsers > 0 ? (totalParticipantsUnique / totalUsers) : 0;

  // Normalizar datos para frontend
  const projectsByStatus = projectsByStatusAgg.map((item) => ({
    status: item._id,
    count: item.count,
  }));

  const projectsByType = projectsByTypeAgg.map((item) => ({
    type: item._id,
    count: item.count,
  }));

  const projectsByFaculty = projectsByFacultyAgg;

  const projectsByYear = projectsByYearAgg.map((item) => ({
    year: item._id,
    count: item.count,
  }));

  const populations = populationsAgg.map((item) => ({
    population: item._id,
    count: item.count,
  }));
  console.log(populations);
  return {
    totalProjects,
    projectsByStatus,
    projectsByType,
    projectsByFaculty,
    projectsByYear,

    // Totales reales
    studentsTotal,
    teachersTotal,

    // Participantes reales
    studentsInProjects,
    teachersInProjects,

    // Tasas
    studentParticipationRate,
    teacherParticipationRate,
    institutionalParticipationRate,

    // Poblaciones
    populations,
  };
};
