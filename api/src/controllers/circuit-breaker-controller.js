const circuitBreaker = require("../resilience/circuit-breaker");

function getCircuitBreakerStatus(req, res) {
    return res.status(200).json(circuitBreaker.getCircuitBreakerStatus());
}

module.exports = { getCircuitBreakerStatus }