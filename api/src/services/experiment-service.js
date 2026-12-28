const { randomUUID } = require("node:crypto");

const generationService = require("./generation-service");
const experimentRepository = require("../repositories/experiment-repository");
const circuitBreaker = require("../resilience/circuit-breaker");
const { getRuntimeConfig } = require("../config/runtime-config");
const experimentState = require("./experiment-state");

// Wait for the circuit reset timeout
function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runExperiment({ prompt, mode = "normal", delayMs = 0, requestCount = 10 }) {
    // Validate experiment input
    if (typeof prompt !== "string" || !prompt.trim()) {
        throw new Error("A valid experiment prompt is required.");
    }

    // Include recovery scenario
    if (!["normal", "error", "delay", "transient", "recovery"].includes(mode)) {
        throw new Error("Invalid experiment simulation mode.");
    }

    if (!Number.isInteger(requestCount) || requestCount < 1 || requestCount > 50) {
        throw new Error("Request count must between 1 and 50.");
    }

    if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > 10000) {
        throw new Error("Delay must be between 0 and 10000 milliseconds.");
    }

    const configuration = { ...getRuntimeConfig() };

    // Validate recovery scenario
    if (mode === "recovery") {
        if (!configuration.ENABLE_CIRCUIT_BREAKER) {
            throw new Error("Enable the circuit breaker before running a recovery experiment.");
        }

        if (configuration.ENABLE_RETRIES) {
            throw new Error("Disable automatic retries before running a recovery experiment.");
        }

        if (!Number.isInteger(configuration.CIRCUIT_FAILURE_THRESHOLD) || configuration.CIRCUIT_FAILURE_THRESHOLD < 1) {
            throw new Error("A valid circuit failure threshold is required.");
        }

        if (!Number.isInteger(configuration.CIRCUIT_RESET_TIMEOUT_MS) || configuration.CIRCUIT_RESET_TIMEOUT_MS < 1) {
            throw new Error("A valid circuit reset timeout is required.");
        }
    }

    if (!experimentState.tryStartExperiment()) {
        throw new Error("Another experiment is already running.");
    }

    try {

        const experimentId = randomUUID();
        const startedAt = new Date();
        const experimentStartTime = Date.now();

        const requestResults = [];

        let successfulRequests = 0;
        let failedRequests = 0;
        let totalAttempts = 0;

        // Start each experiment with a clean circuit-breaker state
        circuitBreaker.resetCircuitBreaker();

        // Execute and record an individual request
        async function executeAndRecord(requestMode, requestNumber) {
            const stateBefore = circuitBreaker.getCircuitBreakerStatus().state;

            const result = await generationService.executeGeneration({
                prompt: prompt.trim(),
                mode: requestMode,
                delayMs
            });

            const success =
                result.statusCode >= 200 && result.statusCode < 300;

            if (success) {
                successfulRequests++;
            } else {
                failedRequests++;
            }

            totalAttempts += result.attempts;

            const stateAfter = circuitBreaker.getCircuitBreakerStatus().state;

            requestResults.push({
                requestNumber,
                statusCode: result.statusCode,
                success,
                durationMs: result.durationMs,
                attempts: result.attempts,
                circuitState: stateAfter,
                circuitStateBefore: stateBefore,
                circuitStateAfter: stateAfter
            });
        }

        // Circuit-breaker recovery experiment
        if (mode === "recovery") {

            const failureThreshold =
                configuration.CIRCUIT_FAILURE_THRESHOLD;

            // Phase 1: Generate failures to open the circuit
            for (let i = 1; i <= failureThreshold; i++) {
                await executeAndRecord("error", i);
            }

            // Phase 2: Verify that OPEN rejects a request
            await executeAndRecord(
                "error",
                failureThreshold + 1
            );

            // Phase 3: Wait for the reset timeout
            await wait(configuration.CIRCUIT_RESET_TIMEOUT_MS);

            // Phase 4: Confirm the circuit transitions to HALF_OPEN
            const recoveryState = circuitBreaker.getCircuitBreakerStatus().state;

            if (recoveryState !== "HALF_OPEN") {
                throw new Error(`Expected HALF_OPEN state, but received ${recoveryState}`);
            }

            // Phase 5: Send a successful recovery probe
            await executeAndRecord(
                "normal",
                failureThreshold + 2,
                "HALF_OPEN"
            );

        } else {

            // Existing experiment scenarios
            for (let i = 1; i <= requestCount; i++) {
                await executeAndRecord(mode, i);
            }

        }

        const circuitStateHistory = circuitBreaker.getCircuitStateHistory();

        // Actual number of executed requests
        const effectiveRequestCount = requestResults.length;

        // Calculate experiment metrics
        const responseTimes = requestResults.map(
            (result) => result.durationMs
        );

        const totalDurationMs =
            Date.now() - experimentStartTime;

        const averageResponseTime = responseTimes.reduce(
            (total, duration) => total + duration,
            0
        ) / responseTimes.length;

        const experimentResult = {
            id: experimentId,
            status: "completed",
            scenario: mode,
            prompt: prompt.trim(),
            delayMs,
            requestCount: effectiveRequestCount,
            startedAt: startedAt.toISOString(),
            completedAt: new Date().toISOString(),

            configuration,

            metrics: {
                totalDurationMs,
                totalRequests: effectiveRequestCount,
                successfulRequests,
                failedRequests,

                successRate: Number(
                    (
                        successfulRequests /
                        effectiveRequestCount * 100
                    ).toFixed(2)
                ),

                failureRate: Number(
                    (
                        failedRequests /
                        effectiveRequestCount * 100
                    ).toFixed(2)
                ),

                averageResponseTimeMs: Number(
                    averageResponseTime.toFixed(2)
                ),

                minimumResponseTimeMs: Math.min(...responseTimes),
                maximumResponseTimeMs: Math.max(...responseTimes),

                totalAttempts,

                averageAttemptsPerRequest: Number(
                    (
                        totalAttempts / effectiveRequestCount
                    ).toFixed(2)
                ),
            },

            requests: requestResults,
        };

        // Store completed experiment in PostgreSQL
        const savedExperiment = await experimentRepository.saveExperiment(experimentResult);

        return savedExperiment;

    } finally {

        try {
            circuitBreaker.resetCircuitBreaker();
        } finally {
            experimentState.finishExperiment(false);
        }
    }
}

async function getExperiments() {
    return await experimentRepository.getExperiments();
}

async function getExperimentById(id) {
    return await experimentRepository.getExperimentById(id);
}

module.exports = {
    runExperiment,
    getExperiments,
    getExperimentById
};