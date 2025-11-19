const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const Auth = require('../middlewares/authMiddleware');

router.get("/my-projects", Auth, projectController.getProjectsForUser);
router.get('/', Auth, projectController.getAll);
router.post('/', Auth, projectController.create);
router.get('/:id', Auth, projectController.getById);
router.put('/:id', Auth, projectController.update);
router.delete('/:id', Auth, projectController.remove);
router.put('/:id/status', Auth, projectController.updateStatus);

router.get("/:id/documents", Auth, projectController.getDocuments);
router.post("/:id/documents/upload", Auth, projectController.uploadDocument);
router.delete("/:id/documents/:documentId", Auth, projectController.deleteDocument);
router.put("/:id/documents/:documentId", Auth, projectController.updateDocument);

module.exports = router;
