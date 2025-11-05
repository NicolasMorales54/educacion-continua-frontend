const express = require("express");
const router = express.Router();
const projectMemberController = require("../controllers/projectMemberController");
const Auth = require("../middlewares/authMiddleware");

router.get("/:projectId", Auth, projectMemberController.getProjectMembers);

// 🔹 Agregar miembro
router.post("/", Auth, projectMemberController.addProjectMember);

// 🔹 Eliminar miembro
router.delete(
  "/:projectId/:role/:userId",
  Auth,
  projectMemberController.removeProjectMember
);

module.exports = router;