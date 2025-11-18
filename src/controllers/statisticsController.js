// controllers/statistics.controller.js
const statisticsService = require("../services/statisticsService");
const { errorsConstants } = require("../constants/errors.constant");
const { handlerError } = require("../handlers/errors.handlers");

exports.getDashboardSummary = async (req, res) => {
  try {
    const summary = await statisticsService.getDashboardSummary();
    return res.status(200).send(summary);
  } catch (error) {
    console.error("Error in getDashboardSummary:", error);
    return handlerError(res, 500, errorsConstants.serverError);
  }
};
