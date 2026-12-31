const { pool } = require("../config/database");

function getRoot(req, res) {
    res.status(200).json({
        success: true,
        message: "AI API Resilience Evaluation API",
        version: "1.0.0"
    });
}

function getLive(req, res) {
    res.status(200).json({
        success: true,
        status: "alive",
        service: "ai-api-resilience-evaluation"
    });
}

async function getReady(req, res) {

    try {

        await pool.query("SELECT 1");

        return res.status(200).json({
            success: true,
            status: "ready",
            service: "ai-api-resilience-evaluation",
            dependencies: {
                database: "connection"
            }
        });
    } catch (error) {

        console.error("Readiness check failed:", error.message);

        return res.status(503).json({
            success: false,
            status: "not_ready",
            service: "ai-api-resilience-evaluation",
            dependencies: {
                database: "unavailable"
            }
        });
    }

}

function getHealth(req, res) {
    res.status(200).json({
        success: true,
        message: "healthy",
        service: "ai-api-resilience-evaluation"
    });
}

module.exports = { getRoot, getLive, getReady, getHealth }