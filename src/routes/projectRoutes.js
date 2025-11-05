const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const Auth = require('../middlewares/authMiddleware');

router.get('/', Auth, projectController.getAll);
router.post('/', Auth, projectController.create);
router.get('/:id', Auth, projectController.getById);
router.put('/:id', Auth, projectController.update);
router.delete('/:id', Auth, projectController.remove);
router.put('/:id/status', Auth, projectController.updateStatus);

module.exports = router;
