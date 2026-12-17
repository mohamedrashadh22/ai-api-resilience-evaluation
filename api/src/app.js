const express = require("express");
const app = express();

app.use(express.json({ limit: '10kb' }));

const healthRoutes = require("./routes/health-routes");
const generateRoutes = require("./routes/generate-routes");
const circuitBreakerRoutes = require("./routes/circuit-breaker-routes");
const circuitBreaker = require("./resilience/circuit-breaker");

app.use("/", healthRoutes);
app.use("/api", generateRoutes);
app.use("/api/circuit-breaker", circuitBreakerRoutes);

app.locals.resetCircuitBreaker = circuitBreaker.resetCircuitBreaker;

module.exports = app;