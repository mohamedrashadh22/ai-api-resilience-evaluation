const experimentService = require("../services/experiment-service");

async function runExperiment(req, res) {

    try {

        const result = await experimentService.runExperiment(req.body);

        return res.status(200).json({
            success: true,
            message: "Experiment completed successfully.",
            experiment: result
        });
        
    } catch (error) {

        const validationErrors = [
            "A valid experiment prompt is required.",
            "Invalid experiment simulation mode.",
            "Request count must between 1 and 50.",
            "Delay must be between 0 and 10000 milliseconds.",
            "Enable the circuit breaker before running a recovery experiment.",
            "Disable automatic retries before running a recovery experiment.",
            "A valid circuit failure threshold is required.",
            "A valid circuit reset timeout is required."
        ];

        let statusCode = 500;

        if (error.message === "Another experiment is already running.") {
            statusCode = 409;
        } else if (validationErrors.includes(error.message)) {
            statusCode = 400;
        }

        console.error("Experiment execution failed: ", error.message);

        return res.status(statusCode).json({
            success: false,
            error: statusCode === 500 ? "Unable to complete experiment." : error.message
        });
        
    }

}

async function getExperiments(req, res) {

    try {

        const experiments = await experimentService.getExperiments();

        return res.status(200).json({
            success: true,
            count: experiments.length,
            experiments
        });
        
    } catch (error) {
        console.error("Failed to retrieve experiments: ", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to retrieve experiment history."
        });
    }

}

async function getExperimentById(req, res) {
    
    try {

        const experiment = await experimentService.getExperimentById(req.params.id);

        if (!experiment) {
            return res.status(404).json({
                success: false,
                error: "Experiment not found."
            });
        }

        return res.status(200).json({
            success: true,
            experiment
        });
        
    } catch (error) {
        console.error("Failed to retrieve experiment: ", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to retrieve experiment."
        });
    }

}

module.exports = { runExperiment, getExperiments, getExperimentById }