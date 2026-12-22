const express = require("express");
const router = express.Router();

const experimentController = require("../controllers/experiment-controller");

router.post("/run", experimentController.runExperiment);
router.get("/", experimentController.getExperiments);
router.get("/:id", experimentController.getExperimentById);

module.exports = router;