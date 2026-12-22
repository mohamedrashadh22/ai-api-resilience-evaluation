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

        const statusCode = error.message === "Another experiment is already running." ? 409 : 400;

        console.error("Experiment execution failed: ", error.message);

        return res.status(statusCode).json({
            success: false,
            error: statusCode === 409 ? error.message : "Unable to complete experiment."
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