const express = require('express');
const router = express.Router();
const facultyController = require('../controllers/facultyController');
const Auth = require('../middlewares/authMiddleware');

router.post('/', Auth, facultyController.createFaculty);
router.get('/', Auth, facultyController.getAllFaculties);
router.get('/:id', Auth, facultyController.getFacultyById);
router.post('/:id', Auth, facultyController.updateFaculty);
router.post('/toggle/:id', Auth, facultyController.toggleFacultyActive);
router.delete('/:id', Auth, facultyController.deleteFaculty);

module.exports = router;
