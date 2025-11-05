const express = require("express");
const router = express.Router();
const projectEntityController = require("../controllers/projectEntityController");
const Auth = require ("../middlewares/authMiddleware");

// Crear relación
router.post("/", Auth, projectEntityController.create);

// Listar entidades de un proyecto
router.get("/:projectId", Auth, projectEntityController.listByProject);

// Actualizar aportes
router.put("/:id", Auth, projectEntityController.update);

// Eliminar vínculo
router.delete("/:id", Auth, projectEntityController.remove);

module.exports = router;
