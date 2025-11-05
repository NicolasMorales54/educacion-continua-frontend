const express = require("express");
const router = express.Router();
const entityController = require("../controllers/entityController");
const Auth = require("../middlewares/authMiddleware");

router.get("/", Auth, entityController.getAll);
router.get("/all", Auth, entityController.getAllEntities);
router.post("/", Auth, entityController.create);
router.get("/:id", Auth, entityController.getById);
router.put("/:id", Auth, entityController.update);
router.post("/toggle/:id", Auth, entityController.toggle);
router.delete("/:id", Auth, entityController.remove);

module.exports = router;
