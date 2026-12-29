
const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const request = require("supertest");

const errorHandler = require("../src/middleware/error-handler");

// Create an isolated Express application for middleware tests.
const testApp = express();
testApp.use(express.json({ limit: "10kb" }));

testApp.post("/test-json", (req, res) => {
    res.json({ success: true });
});

// Register test routes before the error handler.
testApp.get("/test-error", (req, res, next) => {
    next(new Error("Database password exposed"));
});

testApp.get("/test-client-error", (req, res, next) => {
    const error = new Error("Invalid request.");
    error.statusCode = 400;

    next(error);
});

testApp.get("/test-default-error", (req, res, next) => {
    next(new Error("Unexpected failure."));
});

// Error handler must come after all test routes.
testApp.use(errorHandler);


test("Unexpected errors should return a generic HTTP 500 response", async () => {

    const response = await request(testApp)
        .get("/test-error");

    assert.equal(response.status, 500);

    assert.deepEqual(response.body, {
        success: false,
        error: "Internal server error"
    });

    assert.equal(
        JSON.stringify(response.body).includes("Database password exposed"),
        false
    );

});


test("Errors with a valid status code should preserve that status", async () => {

    const response = await request(testApp)
        .get("/test-client-error");

    assert.equal(response.status, 400);

    assert.deepEqual(response.body, {
        success: false,
        error: "Invalid request."
    });

});


test("Errors without a status code should default to HTTP 500", async () => {

    const response = await request(testApp)
        .get("/test-default-error");

    assert.equal(response.status, 500);

    assert.deepEqual(response.body, {
        success: false,
        error: "Internal server error"
    });

});


test("Malformed JSON requests should return HTTP 400", async () => {

    const response = await request(testApp)
        .post("/test-json")
        .send('{"prompt":')
        .set("Content-Type", "application/json");

    assert.equal(response.status, 400);

    assert.equal(response.body.success, false);
    assert.equal(response.body.error, "Unexpected end of JSON input");

});

test("Oversized JSON requests should return HTTP 413", async () => {

    const largePayload = JSON.stringify({
        prompt: "a".repeat(11 * 1024)
    });

    const response = await request(testApp)
        .post("/test-json")
        .set("Content-Type", "application/json")
        .send(largePayload);

    assert.equal(response.status, 413);
});