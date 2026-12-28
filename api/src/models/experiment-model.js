function mapExperimentRow(row, requests = []) {
    return {
        id: row.id,
        prompt: row.prompt,
        scenario: row.mode,
        delayMs: row.delay_ms,
        requestCount: row.request_count,
        startedAt: row.started_at,
        completedAt: row.completed_at,
        totalDurationMs: row.metrics.totalDurationMs,
        configuration: row.configuration,
        metrics: row.metrics,
        circuitStateHistory: row.metrics.circuitStateHistory || [],
        requests
    }
}

module.exports = { mapExperimentRow }