const generationService = require("../services/generation-service");
const experimentState = require("../services/experiment-state");

async function generateResponse(req, res) {

    if (experimentState.isExperimentRunning()) {
        return res.status(409).json({
            success: false,
            error: "Normal generation request are temporarily unavailable while an experiment is running."
        });
    }

    // Validate the request body before accessing its properties.
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({
            success: false,
            error: "A valid JSON request body is required."
        });
    }

    const { prompt, mode = "normal", delayMs = 0 } = req.body;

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
        delayMs
    });

    return res.status(result.statusCode).json(result.body);

}

module.exports = { generateResponse }