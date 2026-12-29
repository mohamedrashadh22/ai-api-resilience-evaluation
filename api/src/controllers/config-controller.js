const { getRuntimeConfig, updateRuntimeConfig } = require("../config/runtime-config");

function getConfig(req, res) {
    return res.status(200).json({
        success: true,
        config: getRuntimeConfig()
    });
}

function updateConfig(req, res) {
    try {

        const updatedConfig = updateRuntimeConfig(req.body);

        return res.status(200).json({
            success: true,
            message: "Runtime configuration updated successfully",
            config: updatedConfig
        });
        
    } catch (error) {
        return res.status(400).json({
            success: false,
            error: error.message
        });
    }
}

module.exports = { getConfig, updateConfig }