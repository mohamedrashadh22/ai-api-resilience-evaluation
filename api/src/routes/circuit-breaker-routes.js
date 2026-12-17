const express = require("express");
const router = express.Router();

const circuitBreakerStatus = require("../controllers/circuit-breaker-controller");

router.get("/", circuitBreakerStatus.getCircuitBreakerStatus);

module.exports = router;