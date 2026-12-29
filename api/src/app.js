const express = require("express");
const app = express();

app.use(express.json({ limit: '10kb' }));

const errorHandler = require("./middleware/error-handler");

const healthRoutes = require("./routes/health-routes");
const generateRoutes = require("./routes/generate-routes");
const circuitBreakerRoutes = require("./routes/circuit-breaker-routes");
const configRoutes = require("./routes/config-routes");
const experimentRoutes = require("./routes/experiment-routes");

const circuitBreaker = require("./resilience/circuit-breaker");

app.use("/", healthRoutes);
app.use("/api", generateRoutes);
app.use("/api/circuit-breaker", circuitBreakerRoutes);
app.use("/api/config", configRoutes);
app.use("/api/experiments", experimentRoutes);

app.locals.resetCircuitBreaker = circuitBreaker.resetCircuitBreaker;

app.use(errorHandler);

module.exports = app;