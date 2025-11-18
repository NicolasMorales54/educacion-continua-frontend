// routes/statistics.routes.js
const express = require("express");
const router = express.Router();

const Auth = require('../middlewares/authMiddleware');
const statisticsController = require("../controllers/statisticsController");

// Solo administradores / fries pueden ver el dashboard completo (ajusta a tu gusto)
router.get(
  "/overview",
  Auth,
  statisticsController.getDashboardSummary
);

module.exports = router;
