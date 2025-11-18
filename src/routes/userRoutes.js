const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const Auth = require ("../middlewares/authMiddleware");

router.get("/", Auth, userController.getAllUsers);
router.get("/query", Auth, userController.getAll);
router.post("/import", Auth, userController.importUsersFromFile);
router.post("/recovery-password/:token", userController.recoveryPassword);
router.post("/register", userController.register);
router.post("/login", userController.login);
router.put("/delete/:id", Auth, userController.deleteUser);
router.post('/forgot-password', userController.forgotPassword);
router.get("/:id", Auth,userController.getUserById);
router.put("/:id", Auth, userController.updateUser);
router.post("/enable/:id", Auth, userController.disableUser);
router.post("/send-email", Auth,userController.sendWelcomeEmail);
router.put("/:id/files", Auth, userController.updateUserFiles);
router.put("/:id/profile-image", Auth, userController.updateProfileImage);

module.exports = router;
