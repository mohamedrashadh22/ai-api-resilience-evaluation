
let experimentRunning = false;

function isExperimentRunning() {
    return experimentRunning;
}

function tryStartExperiment() {
    if (experimentRunning) {
        return false;
    }

    experimentRunning = true;

    return true;
}

function finishExperiment(value) {
    experimentRunning = value;
}

module.exports = {
    isExperimentRunning,
    tryStartExperiment,
    finishExperiment
};
