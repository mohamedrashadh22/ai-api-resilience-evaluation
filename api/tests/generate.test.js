const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../src/app");

test("Generation endpoint should reject a null request body", async () => {

    const response = await request(app)
        .post("/api/generate")
        .send(null);

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);

});


test("Generation endpoint should reject an array request body", async () => {

    const response = await request(app)
        .post("/api/generate")
        .send([]);

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);

});



test("Generation endpoint should reject primitive request bodies", async () => {

    const invalidBodies = ['"hello"', "123", "true"];

    for (const body of invalidBodies) {
        const response = await request(app)
            .post("/api/generate")
            .set("Content-Type", "application/json")
            .send(body);

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    }

});


test("Generation endpoint should reject missing or invalid prompts", async () => {

    const invalidRequests = [
        {},
        { prompt: "" },
        { prompt: "   " },
        { prompt: 123 },
        { prompt: true },
        { prompt: null },
        { prompt: [] },
        { prompt: {} }
    ];

    for (const body of invalidRequests) {
        const response = await request(app)
            .post("/api/generate")
            .send(body);

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    }

});