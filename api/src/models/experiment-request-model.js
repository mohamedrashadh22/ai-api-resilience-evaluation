function mapExperimentRequestRow(row) {
    return {
        id: row.id,
        experimentId: row.experiment_id,
        requestNumber: row.request_number,
        statusCode: row.status_code,
        success: row.success,
        durationMs: Number(row.duration_ms),
        attempts: row.attempts,
        circuitState: row.circuit_state,
        circuitStateBefore: row.circuit_state_before,
        circuitStateAfter: row.circuit_state_after,
        createdAt: row.created_at

    }
}

module.exports = { mapExperimentRequestRow }