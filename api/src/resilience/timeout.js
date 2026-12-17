
const config = require("../config/env");

function createTimeoutSignal() {
    if (!config.ENABLE_TIMEOUT) {
        return undefined;
    }

    return AbortSignal.timeout(config.MODEL_SERVICE_TIMEOUT_MS);
}

module.exports = {
    createTimeoutSignal
};
