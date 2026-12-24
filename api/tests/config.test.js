require("./helpers/test-setup");

const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { getRuntimeConfig, updateRuntimeConfig } = require("../src/config/runtime-config");

const app = require("../src/app");

test("Runtime configuration API should retrieve, update and validate settings", async () => {
    const originalConfig = getRuntimeConfig();

    try {

        // Retrieve current config
        let response = await request(app).get("/api/config");

        assert.equal(response.statusCode, 200);
        assert.equal(response.body.success, true);
        assert.deepEqual(response.body.config, originalConfig);

        // Update config
        response = await request(app)
            .put("/api/config")
            .send({
                ENABLE_TIMEOUT: false,
                ENABLE_RETRIES: true,
                MAX_MODEL_RETRIES: 3
            });

        assert.equal(response.statusCode, 200);
        assert.equal(response.body.success, true);
        assert.equal(response.body.config.ENABLE_TIMEOUT, false);
        assert.equal(response.body.config.ENABLE_RETRIES, true);
        assert.equal(response.body.config.MAX_MODEL_RETRIES, 3);

        // Reject an invalid bool value
        response = await request(app)
            .put("/api/config")
            .send({
                ENABLE_TIMEOUT: "yes"
            });

        assert.equal(response.statusCode, 400);
        assert.equal(response.body.success, false);

        // Reject an invalid numeric value
        response = await request(app)
            .put("/api/config")
            .send({
                MAX_MODEL_RETRIES: -5
            });

        assert.equal(response.statusCode, 400);
        assert.equal(response.body.success, false);

        // Reject unsupported config settings
        response = await request(app)
            .put("/api/config")
            .send({
                MODEL_SERVICE_URL: "http://example.com"
            });

            assert.equal(response.statusCode, 400);
            assert.equal(response.body.success, false);

        // Confirm invalid updates did not modify the valid config
        response = await request(app).get("/api/config");

        assert.equal(response.body.config.ENABLE_TIMEOUT, false);
        assert.equal(response.body.config.ENABLE_RETRIES, true);
        assert.equal(response.body.config.MAX_MODEL_RETRIES, 3);
        
    } finally {
        updateRuntimeConfig(originalConfig);
    }
});