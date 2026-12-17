const config = require("../config/env");
const circuitBreaker = require("../resilience/circuit-breaker");
const retry = require("../resilience/retry");
const modelService = require("../services/model-service");

async function generateResponse(req, res) {

    const { prompt, mode = "normal", delayMs = 0 } = req.body;

    if (typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({
            success: false,
            error: "A valid prompt is required."
        });
    }

    if (!circuitBreaker.canSendRequest()) {
        return res.status(503).json({
            success: false,
            error: "AI model service temporarily unavailable.",
            circuitState: circuitBreaker.getCircuitBreakerStatus().state,
            retryAfterMs: config.CIRCUIT_RESET_TIMEOUT_MS
        });
    }

    let attempts = 0;

    try {

        let modelResponse;

        const maxRetries = retry.getMaxRetries();

        // Initial attempt + the permitted retries
        for (let attempt = 0; attempt <= maxRetries; attempt++) {

            attempts++;

            try {

                modelResponse = await modelService.generateResponse({ prompt, mode, delayMs });
                
            } catch (error) {

                // Timeout error handlers
                if (error.name === "TimeoutError" || error.name === "AbortError") {
                    throw error;
                }

                // Retry connection failures within the configure limit
                if (retry.shouldRetryError(error, attempt, maxRetries)) {
                    console.log(`Model connection failed. Retrying (${attempts}/${maxRetries + 1})`);

                    await retry.waitBeforeRetry();
                    continue;
                }

                throw error;
                
            }

            if (retry.shouldRetryResponse(modelResponse.status, attempt, maxRetries)) {
                console.log(`Model service returned ${modelResponse.status}. Retrying (${attempts}/${maxRetries + 1})`);

                // Release the previous response before retrying
                await modelResponse.body?.cancel();

                await retry.waitBeforeRetry();
                continue;
            }



            // Success or a non-retryable/final response
            break;

        }

        const modelData = await modelResponse.json();

        if (!modelResponse.ok) {

            if (modelResponse.status >= 500) {
                circuitBreaker.recordCircuitFailure();
            } else {
                circuitBreaker.recordCircuitSuccess();
            }

            return res.status(modelResponse.status).json({
                success: false,
                error: "The AI model service returned an error.",
                upstreamStatus: modelResponse.status,
                details: modelData.error,
                attempts
            });
        }

        circuitBreaker.recordCircuitSuccess();

        return res.status(200).json({
            success: true,
            data: modelData,
            attempts
        });
        
    } catch (error) {

        circuitBreaker.recordCircuitFailure();

        // Handle model service timeout
        if (error.name === "TimeoutError" || error.name === "AbortError") {
            console.log("Model service request timed out.");

            return res.status(504).json({
                success: false,
                error: "The AI model service request timed out.",
                timeoutMs: config.MODEL_SERVICE_TIMEOUT_MS,
                attempts
            });
        }

        console.log("Model service communication error:", error.message);

        return res.status(502).json({
            success: false,
            error: "Unable to communicate with the AI model service.",
            attempts
        });
    }

}

module.exports = { generateResponse }