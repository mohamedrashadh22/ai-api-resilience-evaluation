
require("./helpers/test-setup");

const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../src/app");
const { pool } = require("../src/config/database");

test("GET / should return the API root information", async () => {
    const response = await request(app).get("/");

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.version, "1.0.0");
});

test("GET /health should return a healthy status", async () => {
    const response = await request(app).get("/health");

    assert.equal(response.statusCode, 200);

    assert.deepEqual(response.body, {
        success: true,
        message: "healthy",
        service: "ai-api-resilience-evaluation"
    });
});

test("GET /health/live should confirm that the API is alive", async () => {
    const response = await request(app).get("/health/live");

    assert.equal(response.statusCode, 200);

    assert.deepEqual(response.body, {
        success: true,
        status: "alive",
        service: "ai-api-resilience-evaluation"
    });
});

test("GET /health/ready should return ready when the database is available", async (t) => {
    t.mock.method(pool, "query", async () => ({
        rows: [{ "?column?": 1 }]
    }));

    const response = await request(app).get("/health/ready");

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.status, "ready");
    assert.equal(response.body.dependencies.database, "connection");
});

test("GET /health/ready should return 503 when the database is unavailable", async (t) => {
    t.mock.method(pool, "query", async () => {
        throw new Error("Database connection failed");
    });

    t.mock.method(console, "error", () => {});

    const response = await request(app).get("/health/ready");

    assert.equal(response.statusCode, 503);
    assert.equal(response.body.success, false);
    assert.equal(response.body.status, "not_ready");
    assert.equal(response.body.dependencies.database, "unavailable");
});

test("GET /health/ready should recover when the database becomes available again", async (t) => {
    let databaseAvailable = false;

    t.mock.method(pool, "query", async () => {
        if (!databaseAvailable) {
            throw new Error("Database connection failed");
        }

        return {
            rows: [{ "?column?": 1 }]
        };
    });

    t.mock.method(console, "error", () => {});

    // First request: database unavailable.
    const failedResponse = await request(app).get("/health/ready");

    assert.equal(failedResponse.statusCode, 503);
    assert.equal(failedResponse.body.status, "not_ready");

    // Simulate database recovery.
    databaseAvailable = true;

    // Second request: database available again.
    const recoveredResponse = await request(app).get("/health/ready");

    assert.equal(recoveredResponse.statusCode, 200);
    assert.equal(recoveredResponse.body.success, true);
    assert.equal(recoveredResponse.body.status, "ready");
    assert.equal(recoveredResponse.body.dependencies.database, "connection");
});