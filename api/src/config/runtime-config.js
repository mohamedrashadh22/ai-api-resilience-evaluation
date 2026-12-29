const config = require("./env");

const BOOLEAN_SETTINGS = [
    "ENABLE_TIMEOUT",
    "ENABLE_RETRIES",
    "ENABLE_CIRCUIT_BREAKER"
];

const NUMBER_SETTINGS = {
    MODEL_SERVICE_TIMEOUT_MS: { min: 100, max: 60000 },
    MAX_MODEL_RETRIES: { min: 0, max: 10 },
    RETRY_DELAY_MS: { min: 0, max: 10000 },
    CIRCUIT_FAILURE_THRESHOLD: { min: 1, max: 20 },
    CIRCUIT_RESET_TIMEOUT_MS: { min: 1000, max: 120000 }
}

function getRuntimeConfig() {
    const settings = {};

    for (const key of BOOLEAN_SETTINGS) {
        settings[key] = config[key];
    }

    for (const key of Object.keys(NUMBER_SETTINGS)) {
        settings[key] = config[key];
    }

    return settings;
}

function updateRuntimeConfig(updates) {

    if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
        throw new Error("Configuration updates must be an object.");
    }

    const allowedSettings = [
        ...BOOLEAN_SETTINGS,
        ...Object.keys(NUMBER_SETTINGS)
    ];

    const updateKeys = Object.keys(updates);

    if (updateKeys.length === 0) {
        throw new Error("At least one configuration setting is required.");
    }

    for (const key of updateKeys) {
        if (!allowedSettings.includes(key)) {
            throw new Error(`Unsupported configuration setting: ${key}`);
        }

        const value = updates[key];

        if (BOOLEAN_SETTINGS.includes(key)) {
            if (typeof value !== "boolean") {
                throw new Error(`${key} must be boolean.`);
            }

            continue;
        }

        const { min, max } = NUMBER_SETTINGS[key];

        if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
            throw new Error(`${key} must be an integer between ${min} and ${max}`);
        }
    }

    Object.assign(config, updates);

    return getRuntimeConfig();

}

module.exports = { getRuntimeConfig, updateRuntimeConfig }