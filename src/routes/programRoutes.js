const express = require("express");
const router = express.Router();
const ProgramController = require("../controllers/programController");
const Auth = require('../middlewares/authMiddleware');



// CRUD
router.post("/", Auth,ProgramController.create);
router.get("/", Auth, ProgramController.getAll);
router.get("/:id", Auth, ProgramController.getById);
router.put("/:id", Auth, ProgramController.update);
router.delete("/:id", Auth, ProgramController.remove);
router.get("/faculty/:facultyId", Auth, ProgramController.getByFaculty);
// Asignar director a programa
router.put("/:programId/director", Auth, ProgramController.assignDirector);
router.put("/:programId/director/remove", Auth, ProgramController.removeDirector);

// Asignar programa a proyecto
router.put("/:programId/project/:projectId", Auth,ProgramController.assignProgramToProject);

module.exports = router;
