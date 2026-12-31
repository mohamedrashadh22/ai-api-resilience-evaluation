const express = require("express");
const router = express.Router();

const healthController = require("../controllers/health-controller");

router.get("/", healthController.getRoot);
router.get("/health/live", healthController.getLive);
router.get("/health/ready", healthController.getReady);
router.get("/health", healthController.getHealth);

module.exports = router;