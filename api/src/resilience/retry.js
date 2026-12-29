const config = require("../config/env");

const RETRYABLE_STATUSES = [502, 503, 504];

function getMaxRetries() {
    return config.ENABLE_RETRIES ? config.MAX_MODEL_RETRIES : 0;
}

function shouldRetryResponse(status, attempt, maxRetries) {
    return (
        config.ENABLE_RETRIES && RETRYABLE_STATUSES.includes(status) && attempt < maxRetries
    );
}

function shouldRetryError(error, attempt, maxRetires) {
    const isTimeout = error.name === "TimeoutError" || error.name === "AbortError";

    return (
        config.ENABLE_RETRIES && !isTimeout && attempt < maxRetires
    );
}

function waitBeforeRetry() {
    return new Promise((resolve) => {
        setTimeout(resolve, config.RETRY_DELAY_MS)
    });
}

module.exports = { getMaxRetries, shouldRetryResponse, shouldRetryError, waitBeforeRetry }