const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const Auth = require('../middlewares/authMiddleware');
const { ensureCanUpload, ensureCanDelete } = require('../middlewares/projectPermissions');

router.get("/my-projects", Auth, projectController.getProjectsForUser);
router.get('/', Auth, projectController.getAll);
router.post('/', Auth, projectController.create);
router.get('/:id', Auth, projectController.getById);
router.put('/:id', Auth, projectController.update);
router.delete('/:id', Auth, projectController.remove);
router.put('/:id/status', Auth, projectController.updateStatus);


router.get("/:id/documents", Auth, projectController.getDocuments);

router.post("/:id/documents/upload", Auth, ensureCanUpload, projectController.uploadDocument);

router.delete("/:id/documents/:documentId", Auth, ensureCanDelete, projectController.deleteDocument);

router.put("/:id/documents/:documentId", Auth, ensureCanUpload, projectController.updateDocument);

router.put("/:id/change-status", Auth, projectController.changeStatus);

module.exports = router;
