const { pool } = require("../config/database");

const { mapExperimentRow } = require("../models/experiment-model");
const { mapExperimentRequestRow } = require("../models/experiment-request-model");

// Save an experiment and all its individual requests.
async function saveExperiment(experiment) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const experimentQuery = `
            INSERT INTO experiments (id, prompt, mode, delay_ms, request_count, started_at, completed_at, configuration, metrics)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `;

        const experimentValues = [
            experiment.id,
            experiment.prompt,
            experiment.scenario,
            experiment.delayMs,
            experiment.requestCount,
            experiment.startedAt,
            experiment.completedAt,
            JSON.stringify(experiment.configuration),
            JSON.stringify(experiment.metrics)
        ];

        const experimentResult = await client.query(experimentQuery, experimentValues);

        const requestQuery = `
            INSERT INTO experiment_requests (experiment_id, request_number, status_code, success, duration_ms, attempts, circuit_state, circuit_state_before, circuit_state_after)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `;

        for (const request of experiment.requests) {
            await client.query(requestQuery, [
                experiment.id,
                request.requestNumber,
                request.statusCode,
                request.success,
                request.durationMs,
                request.attempts,
                request.circuitState || null,
                request.circuitStateBefore || null,
                request.circuitStateAfter || null
            ]);
        }

        await client.query("COMMIT");

        return mapExperimentRow(experimentResult.rows[0], experiment.requests);
    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error("Transaction rollback failed: ", rollbackError.message);
        }
        throw error;
    } finally {
        client.release();
    }
}

// Retrieve all experiments and their individual requests.
async function getExperiments() {
    const experimentResult = await pool.query(`SELECT * FROM experiments ORDER BY created_at DESC`);

    if (experimentResult.rows.length === 0) {
        return [];
    }

    const experimentIds = experimentResult.rows.map((experiment) => experiment.id);

    const requestResult = await pool.query(
        `
            SELECT * FROM experiment_requests
            WHERE experiment_id = ANY($1::uuid[])
            ORDER BY request_number ASC    
        `,
        [experimentIds]
    );

    const requestByExperiment = new Map();

    for (const row of requestResult.rows) {
        const request = mapExperimentRequestRow(row);

        if (!requestByExperiment.has(request.experimentId)) {
            requestByExperiment.set(request.experimentId, []);
        }

        requestByExperiment.get(request.experimentId).push(request);
    }

    return experimentResult.rows.map((row) =>
        mapExperimentRow(
            row,
            requestByExperiment.get(row.id) || []
        )
    );
}

// Retrieve one experiment by its ID.
async function getExperimentById(id) {
    const experimentResult = await pool.query(
        `SELECT * FROM experiments WHERE id = $1`,
        [id]
    );

    if (experimentResult.rows.length === 0) {
        return null;
    }

    const requestResult = await pool.query(
        `
            SELECT * FROM experiment_requests
            WHERE experiment_id = $1
            ORDER BY request_number ASC
        `,
        [id]
    );

    const requests = requestResult.rows.map(mapExperimentRequestRow);

    return mapExperimentRow(experimentResult.rows[0], requests);
}

module.exports = { saveExperiment, getExperiments, getExperimentById }