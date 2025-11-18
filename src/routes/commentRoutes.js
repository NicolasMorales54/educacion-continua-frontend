const router = require("express").Router();
const Auth = require("../middlewares/authMiddleware");
const commentController = require("../controllers/commetController");

router.get("/:projectId", Auth, commentController.getByProject);
router.post("/:projectId", Auth, commentController.create);
router.put("/edit/:commentId", Auth, commentController.update);
router.delete("/delete/:commentId", Auth, commentController.remove);

module.exports = router;
