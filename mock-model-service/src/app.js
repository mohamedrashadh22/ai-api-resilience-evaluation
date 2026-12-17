const express = require("express");

const app = express();

app.use(express.json({ limit: "10kb" }));

const generateRoutes = require("./routes/generate-routes");

// Mock model service health check
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "healthy",
        service: "mock-ai-model-service"
    });
});

app.use("/", generateRoutes);

module.exports = app;