const config = require("../config/env");

let circuitState = "CLOSED";
let circuitFailureCount = 0;
let circuitOpenedAt = null;
let halfOpenProbeInProgress = false;

function refreshCircuitState() {
    if (!config.ENABLE_CIRCUIT_BREAKER) {
        return;
    }

    if (circuitState === "OPEN" && circuitOpenedAt !== null) {
        const elapsed = Date.now() - circuitOpenedAt;

        if (elapsed >= config.CIRCUIT_RESET_TIMEOUT_MS) {
            circuitState = "HALF_OPEN";
            console.log("Circuit breaker: HALF_OPEN");
        }
    }
}

function canSendRequest() {

    if (!config.ENABLE_CIRCUIT_BREAKER) {
        return true;
    }

    refreshCircuitState();

    if (circuitState === "CLOSED") {
        return true;
    }

    if (circuitState === "HALF_OPEN") {
        if (halfOpenProbeInProgress) {
            return false;
        }

        halfOpenProbeInProgress = true;
        return true;
    }

    return false;

}

function recordCircuitSuccess() {

    if (!config.ENABLE_CIRCUIT_BREAKER) {
        return;
    }

    circuitState = "CLOSED";
    circuitFailureCount = 0;
    circuitOpenedAt = null;
    halfOpenProbeInProgress = false;

    console.log("Circuit breaker: CLOSED");
}

function recordCircuitFailure() {

    if (!config.ENABLE_CIRCUIT_BREAKER) {
        return;
    }

    halfOpenProbeInProgress = false;

    // Keep the failure count within the configured threshold
    circuitFailureCount = Math.min(circuitFailureCount + 1, config.CIRCUIT_FAILURE_THRESHOLD);

    if (circuitState === "HALF_OPEN" || circuitFailureCount >= config.CIRCUIT_FAILURE_THRESHOLD) {
        circuitState = "OPEN";
        circuitOpenedAt = Date.now();

        console.log("Circuit breaker: OPEN");
    }
}

function resetCircuitBreaker() {
    circuitState = "CLOSED";
    circuitFailureCount = 0;
    circuitOpenedAt = null;
    halfOpenProbeInProgress = false;
}

function getCircuitBreakerStatus() {
    if (!config.ENABLE_CIRCUIT_BREAKER) {
        return {
            enabled: false,
            state: "DISABLED",
            failureCount: 0,
            failureThreshold: config.CIRCUIT_FAILURE_THRESHOLD,
            resetTimeoutMs: config.CIRCUIT_RESET_TIMEOUT_MS,
            probeInProgress: false
        };
    }

    refreshCircuitState();

    return {
        enabled: true,
        state: circuitState,
        failureCount: circuitFailureCount,
        failureThreshold: config.CIRCUIT_FAILURE_THRESHOLD,
        resetTimeoutMs: config.CIRCUIT_RESET_TIMEOUT_MS,
        probeInProgress: halfOpenProbeInProgress
    };
}

module.exports = { canSendRequest, recordCircuitSuccess, recordCircuitFailure, resetCircuitBreaker, getCircuitBreakerStatus }