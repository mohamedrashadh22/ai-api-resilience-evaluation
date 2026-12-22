const config = require("../config/env");
const { createTimeoutSignal } = require("../resilience/timeout");

async function generateResponse({ prompt, mode, delayMs, requestId, attemptNumber }) {
    const signal = createTimeoutSignal();

    const response = await fetch(
        `${config.MODEL_SERVICE_URL}/generate`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                prompt,
                mode,
                delayMs,
                requestId,
                attemptNumber
            }),
            ...(signal ? { signal } : {})
        }
    );

    return response;
}

module.exports = { generateResponse }