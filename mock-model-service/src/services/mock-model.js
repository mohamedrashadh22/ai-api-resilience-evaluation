const ALLOWED_MODES = ["normal", "delay", "error", "transient"];

function validateGenerationInput({ prompt, mode, delayMs }) {
    if (typeof prompt !== "string" || !prompt.trim()) {
        return {
            valid: false,
            status: 400,
            error: "A valid prompt is required"
        };
    }

    if (!ALLOWED_MODES.includes(mode)) {
        return {
            valid: false,
            status: 400,
            error: "Invalid simulation mode",
            allowedModels: ALLOWED_MODES
        }
    }

    if (mode === "delay" && (!Number.isInteger(delayMs) || delayMs < 1 || delayMs > 10000)) {
        return {
            valid: false,
            status: 400,
            error: "delayMs must be an integer between 1 and 10000"
        };
    }

    return { valid: true }
}

async function generateMockResponse({ prompt, mode, delayMs, requestId, attemptNumber = 1 }) {
    if (mode === "error") {
        return {
            status: 503,
            data: {
                success: false,
                error: "Simulated mode service unavailable."
            }
        }
    }

    if (mode === "transient") {
        
        if (attemptNumber <= 2) {
            return {
                status: 503,
                data: {
                    success: false,
                    error: "Simulated temporary model service failure.",
                    simulatedAttempt: attemptNumber
                }
            }
        }

    }

    if (mode === "delay") {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    return {
        status: 200,
        data: {
            success: true,
            model: "mock-ai-model-v1",
            response: `Mock AI response to: ${prompt.trim()}`,
            simulation: {
                delayMs: mode === "delay" ? delayMs : 0
            }
        }
    };
}

module.exports = { validateGenerationInput, generateMockResponse }