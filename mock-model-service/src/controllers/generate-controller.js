const mockModel = require("../services/mock-model");

async function generateResponse(req, res) {
    const { prompt, mode = "normal", delayMs = 0, requestId, attemptNumber = 1  } = req.body;

    const validation = mockModel.validateGenerationInput({ prompt, mode, delayMs });

    if (!validation.valid) {
        return res.status(validation.status).json({
            success: false,
            error: validation.error,
            ...(validation.allowedModels && {
                allowedModels: validation.allowedModels
            })
        });
    }

    const result = await mockModel.generateMockResponse({ prompt, mode, delayMs, requestId, attemptNumber });

    return res.status(result.status).json(result.data);
}

module.exports = { generateResponse }