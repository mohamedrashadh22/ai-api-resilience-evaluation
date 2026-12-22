const { randomUUID } = require("node:crypto");

const config = require("../config/env");
const circuitBreaker = require("../resilience/circuit-breaker");
const retry = require("../resilience/retry");
const modelService = require("./model-service");

async function executeGeneration({ prompt, mode = "normal", delayMs = 0 }) {
    const startTime = Date.now();
    const requestId = randomUUID();

    if (!circuitBreaker.canSendRequest()) {
        return {
            statusCode: 503,
            body: {
                success: false,
                error: "AI model service temporarily available.",
                circuitState: circuitBreaker.getCircuitBreakerStatus().state,
                retryAfterMs: config.CIRCUIT_RESET_TIMEOUT_MS
            },
            durationMs: Date.now() - startTime,
            attempts: 0
        };
    }

    let attempts = 0;

    try {

        let modelResponse;

        const maxRetries = retry.getMaxRetries();

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            attempts++;

            try {

                modelResponse = await modelService.generateResponse({ prompt, mode, delayMs, requestId, attemptNumber: attempts });
                
            } catch (error) {

                if (error.name === "TimeoutError" || error.name === "AbortError") {
                    throw error;
                }

                if (retry.shouldRetryError(error, attempt, maxRetries)) {
                    await retry.waitBeforeRetry();
                    continue;
                }

                throw error;
                
            }

            if (retry.shouldRetryResponse(modelResponse.status, attempt, maxRetries)) {
                await modelResponse.body?.cancel();
                await retry.waitBeforeRetry();
                continue;
            }

            break;
        }

        const modelData = await modelResponse.json();

        if (!modelResponse.ok) {
            if (modelResponse.status >= 500) {
                circuitBreaker.recordCircuitFailure();
            } else {
                circuitBreaker.recordCircuitSuccess();
            }

            return {
                statusCode: modelResponse.status,
                body: {
                    success: false,
                    error: "The AI model service returned an error.",
                    upstreamStatus: modelResponse.status,
                    details: modelData.error,
                    attempts
                },
                durationMs: Date.now() - startTime,
                attempts
            };
        }

        circuitBreaker.recordCircuitSuccess();

        return {
            statusCode: 200,
            body: {
                success: true,
                data: modelData,
                attempts
            },
            durationMs: Date.now() - startTime,
            attempts
        };
        
    } catch (error) {

        circuitBreaker.recordCircuitFailure();

        if (
            error.name === "TimeoutError" ||
            error.name === "AbortError"
        ) {
            return {
                statusCode: 504,
                body: {
                    success: false,
                    error: "The AI model service request timed out.",
                    timeoutMs: config.MODEL_SERVICE_TIMEOUT_MS,
                    attempts
                },
                durationMs: Date.now() - startTime,
                attempts
            };
        }

        return {
            statusCode: 502,
            body: {
                success: false,
                error: "Unable to communicate with the AI model service.",
                attempts
            },
            durationMs: Date.now() - startTime,
            attempts
        };
        
    }
}

module.exports = { executeGeneration }