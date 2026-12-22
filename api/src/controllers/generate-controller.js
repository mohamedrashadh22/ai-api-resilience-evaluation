const generationService = require("../services/generation-service");

async function generateResponse(req, res) {

    const { prompt, mode = "normal", delayMs = 0, requestId, attemptNumber = 1 } = req.body;

    if (typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({
            success: false,
            error: "A valid prompt is required."
        });
    }

    if (!["normal", "error", "delay", "transient"].includes(mode)) {
        return res.status(400).json({
            success: false,
            error: "Invalid simulation mode."
        });
    }

    if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > 10000) {
        return res.status(400).json({
            success: false,
            error: "Delay must be an integer between 0 and 10000 milliseconds."
        });
    }

    const result = await generationService.executeGeneration({
        prompt: prompt.trim(),
        mode,
        delayMs,
        requestId,
        attemptNumber
    });

    return res.status(result.statusCode).json(result.body);

}

module.exports = { generateResponse }