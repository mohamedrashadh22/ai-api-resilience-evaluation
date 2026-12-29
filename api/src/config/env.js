function readBooleanEnv(name, defaultValue = true) {
    const value = process.env[name];

    if (value === undefined) {
        return defaultValue;
    }

    if (value.toLowerCase() === "true") {
        return true;
    }

    if (value.toLowerCase() === "false") {
        return false;
    }

    throw new Error(`${name} must be either "true" or "false"`);
}

const config = {
    ENABLE_TIMEOUT: readBooleanEnv("ENABLE_TIMEOUT"),
    ENABLE_RETRIES: readBooleanEnv("ENABLE_RETRIES"),
    ENABLE_CIRCUIT_BREAKER: readBooleanEnv("ENABLE_CIRCUIT_BREAKER"),

    MODEL_SERVICE_URL: process.env.MODEL_SERVICE_URL || "http://localhost:4001",

    MODEL_SERVICE_TIMEOUT_MS: Number(process.env.MODEL_SERVICE_TIMEOUT_MS) || 2000,

    MAX_MODEL_RETRIES: Number(process.env.MAX_MODEL_RETRIES) || 2,

    RETRY_DELAY_MS: Number(process.env.RETRY_DELAY_MS) || 250,

    CIRCUIT_FAILURE_THRESHOLD: Number(process.env.CIRCUIT_FAILURE_THRESHOLD) || 3,

    CIRCUIT_RESET_TIMEOUT_MS: Number(process.env.CIRCUIT_RESET_TIMEOUT_MS) || 10000
};

module.exports = config;