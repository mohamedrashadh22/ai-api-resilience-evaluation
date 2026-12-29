require("./helpers/test-setup");

const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../src/app");
const experimentService = require("../src/services/experiment-service");
const generationService = require("../src/services/generation-service");
const experimentRepository = require("../src/repositories/experiment-repository");
const circuitBreaker = require("../src/resilience/circuit-breaker");
const runtimeConfig = require("../src/config/runtime-config");

test("POST /api/experiments/run should reject an empty prompt", async () => {

    const response = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "",
            mode: "normal",
            requestCount: 3,
            delayMs: 0
        });

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error, "A valid experiment prompt is required.");

});

test("POST /api/experiments/run should reject an invalid simulation mode", async () => {

    const response = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Test prompt",
            mode: "invalid",
            requestCount: 3,
            delayMs: 0
        });

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error, "Invalid experiment simulation mode.");

});

test("POST /api/experiments/run should reject an invalid request count", async () => {

    const response = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Test prompt",
            mode: "normal",
            requestCount: 0,
            delayMs: 0
        });

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error, "Request count must between 1 and 50.");

});

test("POST /api/experiments/run should reject an invalid delay", async () => {

    const response = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Test prompt",
            mode: "normal",
            requestCount: 3,
            delayMs: 10001
        });

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error, "Delay must be between 0 and 10000 milliseconds.");

});

test("GET /api/experiments should return experiment history", async (t) => {

    const sampleExperiments = [
        {
            id: "experiment-test-1",
            scenario: "normal",
            status: "completed"
        }
    ];

    t.mock.method(experimentService, "getExperiments", async () => sampleExperiments);

    const response = await request(app)
        .get("/api/experiments/");

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.count, 1);
    assert.deepEqual(response.body.experiments, sampleExperiments);

});

test("GET /api/experiments/:id should return 404 when experiment does not exist", async (t) => {

    t.mock.method(experimentService, "getExperimentById", async () => null);

    const response = await request(app)
        .get("/api/experiments/non-exist-id");

    assert.equal(response.statusCode, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error, "Experiment not found.");

});

test("POST /api/experiments/run should execute and save a successful experiment", async (t) => {

    t.mock.method(
        generationService,
        "executeGeneration",
        async () => ({
            statusCode: 200,
            body: {
                success: true
            },
            durationMs: 10,
            attempts: 1
        })
    );

    t.mock.method(experimentRepository, "saveExperiment", async (experiment) => experiment);

    const response = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Test experiment",
            mode: "normal",
            requestCount: 2,
            delayMs: 0
        });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.message, "Experiment completed successfully.");

    const experiment = response.body.experiment;

    assert.equal(experiment.status, "completed");
    assert.equal(experiment.scenario, "normal");
    assert.equal(experiment.prompt, "Test experiment");

    assert.equal(experiment.metrics.totalRequests, 2);
    assert.equal(experiment.metrics.successfulRequests, 2);
    assert.equal(experiment.metrics.failedRequests, 0);
    assert.equal(experiment.metrics.successRate, 100);
    assert.equal(experiment.metrics.failureRate, 0);

    assert.equal(experiment.requests.length, 2);
    assert.equal(experiment.metrics.totalAttempts, 2);

});


test("POST /api/experiments/run should reject concurrent experiments", async (t) => {

    let signalStarted;
    let releaseFirstExperiment;

    const firstExperimentStarted = new Promise((resolve) => {
        signalStarted = resolve;
    });

    const waitForRelease = new Promise((resolve) => {
        releaseFirstExperiment = resolve;
    });

    t.mock.method(
        generationService,
        "executeGeneration",
        async () => {
            signalStarted();

            await waitForRelease;

            return {
                statusCode: 200,
                body: {
                    success: true
                },
                durationMs: 10,
                attempts: 1
            };
        }
    );

    t.mock.method(
        experimentRepository,
        "saveExperiment",
        async (experiment) => experiment
    );

    const firstResponsePromise = request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "First experiment",
            mode: "normal",
            requestCount: 1,
            delayMs: 0
        })
        .then((response) => response);

    try {

        await firstExperimentStarted;

        const secondResponse = await request(app)
            .post("/api/experiments/run")
            .send({
                prompt: "Second experiment",
                mode: "normal",
                requestCount: 1,
                delayMs: 0
            });

        assert.equal(secondResponse.statusCode, 409);
        assert.equal(secondResponse.body.success, false);
        assert.equal(
            secondResponse.body.error,
            "Another experiment is already running."
        );

    } finally {
        releaseFirstExperiment();
    }

    const firstResponse = await firstResponsePromise;

    assert.equal(firstResponse.statusCode, 200);
    assert.equal(firstResponse.body.success, true);

});

test("POST /api/generate should reject normal requests while an experiment is running", async (t) => {

    let signalStarted;
    let releaseExperiment;

    const experimentStarted = new Promise((resolve) => {
        signalStarted = resolve;
    });

    const waitForRelease = new Promise((resolve) => {
        releaseExperiment = resolve;
    });

    t.mock.method(
        generationService,
        "executeGeneration",
        async () => {

            signalStarted();

            await waitForRelease;

            return {
                statusCode: 200,
                body: {
                    success: true
                },
                durationMs: 10,
                attempts: 1
            };
        }
    );

    t.mock.method(
        experimentRepository,
        "saveExperiment",
        async (experiment) => experiment
    );

    const firstResponsePromise = request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Isolation test",
            mode: "normal",
            requestCount: 1,
            delayMs: 0
        })
        .then((response) => response);

    try {

        // Wait until the experiment starts executing.
        await experimentStarted;

        // Attempt a normal generation request during the experiment.
        const normalResponse = await request(app)
            .post("/api/generate")
            .send({
                prompt: "Normal generation request",
                mode: "normal",
                delayMs: 0
            });

        assert.equal(normalResponse.statusCode, 409);
        assert.equal(normalResponse.body.success, false);

        assert.equal(
            normalResponse.body.error,
            "Normal generation request are temporarily unavailable while an experiment is running."
        );

    } finally {
        // Allow the experiment to finish.
        releaseExperiment();
    }

    const experimentResponse = await firstResponsePromise;

    assert.equal(experimentResponse.statusCode, 200);
    assert.equal(experimentResponse.body.success, true);

    // Verify normal generation works again after the experiment.
    const normalResponseAfterExperiment = await request(app)
        .post("/api/generate")
        .send({
            prompt: "Normal request after experiment",
            mode: "normal",
            delayMs: 0
        });

    assert.equal(normalResponseAfterExperiment.statusCode, 200);
    assert.equal(normalResponseAfterExperiment.body.success, true);

});

test("GET /api/experiments/:id should return an existing experiment", async (t) => {

    const sampleExperiment = {
        id: "experiment-test-123",
        scenario: "normal",
        status: "completed",
        prompt: "Test experiment"
    };

    t.mock.method(experimentService, "getExperimentById", async () => sampleExperiment);

    const response = await request(app)
        .get("/api/experiments/experiment-test-123");

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.deepEqual(response.body.experiment, sampleExperiment);

});

test("GET /api/experiments should return 500 when experiment history retrieval fails", async (t) => {

    t.mock.method(
        experimentService,
        "getExperiments",
        async () => {
            throw new Error("Simulated database failure.");
        }
    );

    const response = await request(app)
        .get("/api/experiments/");

    assert.equal(response.statusCode, 500);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error, "Unable to retrieve experiment history.");

});

test("POST /api/experiments/run should release the experiment lock when saving fails", async (t) => {

    let saveAttempts = 0;

    t.mock.method(
        generationService,
        "executeGeneration",
        async () => ({
            statusCode: 200,
            body: {
                success: true
            },
            durationMs: 10,
            delayMs: 1
        })
    );

    t.mock.method(
        experimentRepository,
        "saveExperiment",
        async (experiment) => {
            saveAttempts++;

            if (saveAttempts === 1) {
                throw new Error("Simulated database failure.");
            }

            return experiment;
        }
    );

    const failedResponse = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Experiment with simulated database failure",
            mode: "normal",
            requestCount: 1,
            delayMs: 0
        });

    assert.equal(failedResponse.statusCode, 500);
    assert.equal(failedResponse.body.success, false);
    assert.equal(failedResponse.body.error, "Unable to complete experiment.");

    const successfulResponse = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Experiment after database failure",
            mode: "normal",
            requestCount: 1,
            delayMs: 0
        });

    assert.equal(successfulResponse.statusCode, 200);
    assert.equal(successfulResponse.body.success, true);
    assert.equal(saveAttempts, 2);

});

test("POST /api/experiments/run should release the lock when initialization fails", async (t) => {

    let resetAttempts = 0;

    t.mock.method(
        circuitBreaker,
        "resetCircuitBreaker",
        () => {
            resetAttempts++;

            if (resetAttempts === 1) {
                throw new Error("Simulated circuit breaker initialization failure.");
            }
        }
    );

    t.mock.method(
        generationService,
        "executeGeneration",
        async () => ({
            statusCode: 200,
            body: {
                success: true
            },
            durationMs: 10,
            attempts: 1
        })
    );

    t.mock.method(experimentRepository, "saveExperiment", async (experiment) => experiment);

    const failedResponse = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Experiment with initialization failure",
            mode: "normal",
            requestCount: 1,
            delayMs: 0
        });

    assert.equal(failedResponse.statusCode, 500);
    assert.equal(failedResponse.body.success, false);

    const normalResponse = await request(app)
        .post("/api/generate")
        .send({
            prompt: "Normal request after initialisation failure",
            mode: "normal",
            delayMs: 0
        });

    assert.equal(normalResponse.statusCode, 200);
    assert.equal(normalResponse.body.success, true);

    // A second experiment should succeed if the lock was released.
    const successfulResponse = await request(app)
        .post("/api/experiments/run")
        .send({
            prompt: "Experiment after initialization failure",
            mode: "normal",
            requestCount: 1,
            delayMs: 0
        });

    assert.equal(successfulResponse.statusCode, 200);
    assert.equal(successfulResponse.body.success, true);

});


test("Invalid recovery configuration should not leave the experiment lock active", async (t) => {

    const originalConfig = runtimeConfig.getRuntimeConfig();

    runtimeConfig.updateRuntimeConfig({
        ENABLE_RETRIES: true
    });

    t.mock.method(
        generationService,
        "executeGeneration",
        async () => ({
            statusCode: 200,
            body: { success: true },
            durationMs: 10,
            attempts: 1
        })
    );

    t.mock.method(
        experimentRepository,
        "saveExperiment",
        async (experiment) => experiment
    );

    try {

        await assert.rejects(
            experimentService.runExperiment({
                prompt: "Invalid recovery configuration",
                mode: "recovery",
                requestCount: 1,
                delayMs: 0
            }),
            /Disable automatic retries/
        );

        // A normal experiment should still be able to acquire the lock.
        const result = await experimentService.runExperiment({
            prompt: "Experiment after invalid recovery configuration",
            mode: "normal",
            requestCount: 1,
            delayMs: 0
        });

        assert.equal(result.status, "completed");

    } finally {

        runtimeConfig.updateRuntimeConfig({
            ENABLE_RETRIES: originalConfig.ENABLE_RETRIES
        });

    }

});


test("Experiment lock should be released even when circuit-breaker cleanup fails", async (t) => {

    let resetAttempts = 0;

    t.mock.method(
        circuitBreaker,
        "resetCircuitBreaker",
        () => {
            resetAttempts++;

            // The first call initializes the experiment.
            // The second call performs cleanup and intentionally fails.
            if (resetAttempts === 2) {
                throw new Error("Simulated circuit-breaker cleanup failure.");
            }
        }
    );

    t.mock.method(
        generationService,
        "executeGeneration",
        async () => ({
            statusCode: 200,
            body: { success: true },
            durationMs: 10,
            attempts: 1
        })
    );

    t.mock.method(
        experimentRepository,
        "saveExperiment",
        async (experiment) => experiment
    );

    await assert.rejects(
        experimentService.runExperiment({
            prompt: "Experiment with cleanup failure",
            mode: "normal",
            requestCount: 1,
            delayMs: 0
        }),
        /Simulated circuit-breaker cleanup failure/
    );

    // The lock must have been released despite cleanup failing.
    const result = await experimentService.runExperiment({
        prompt: "Experiment after cleanup failure",
        mode: "normal",
        requestCount: 1,
        delayMs: 0
    });

    assert.equal(result.status, "completed");

});