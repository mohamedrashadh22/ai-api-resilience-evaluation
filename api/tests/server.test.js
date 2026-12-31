const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");

const {
    createShutdownHandler,
    registerShutdownHandlers
} = require("../src/server");

function createMockServer(events = []) {
    return {
        close(callback) {
            events.push("server.close");

            setImmediate(() => {
                events.push("server.closed");
                callback();
            });
        },

        closeAllConnections() {
            events.push("server.closeAllConnections");
        }
    };
}

function createMockPool(events = []) {
    return {
        async end() {
            events.push("pool.end");
        }
    };
}

const silentLogger = {
    log() {},
    error() {}
};

test("graceful shutdown should close the HTTP server before the database pool", async () => {
    const events = [];

    const server = createMockServer(events);
    const pool = createMockPool(events);

    const shutdown = createShutdownHandler({
        server,
        pool,
        logger: silentLogger
    });

    await shutdown("SIGTERM");

    assert.deepEqual(events, [
        "server.close",
        "server.closed",
        "pool.end"
    ]);
});

test("graceful shutdown should execute only once when called repeatedly", async () => {
    const events = [];

    const server = createMockServer(events);
    const pool = createMockPool(events);

    const shutdown = createShutdownHandler({
        server,
        pool,
        logger: silentLogger
    });

    const firstShutdown = shutdown("SIGTERM");
    const secondShutdown = shutdown("SIGINT");

    assert.strictEqual(firstShutdown, secondShutdown);

    await firstShutdown;

    assert.equal(
        events.filter((event) => event === "server.close").length,
        1
    );

    assert.equal(
        events.filter((event) => event === "pool.end").length,
        1
    );
});

test("shutdown timeout should force-close remaining HTTP connections", async () => {
    const events = [];

    let closeCallback;

    const server = {
        close(callback) {
            events.push("server.close");
            closeCallback = callback;
        },

        closeAllConnections() {
            events.push("server.closeAllConnections");
            closeCallback();
        }
    };

    const pool = createMockPool(events);

    const shutdown = createShutdownHandler({
        server,
        pool,
        logger: silentLogger,
        timeoutMs: 10
    });

    await shutdown("SIGTERM");

    assert.deepEqual(events, [
        "server.close",
        "server.closeAllConnections",
        "pool.end"
    ]);
});

test("SIGTERM should trigger graceful shutdown", async () => {
    const events = [];

    const server = createMockServer(events);
    const pool = createMockPool(events);
    const processObject = new EventEmitter();

    const shutdown = registerShutdownHandlers({
        server,
        pool,
        processObject,
        logger: silentLogger
    });

    processObject.emit("SIGTERM");

    await shutdown("SIGTERM");

    assert.deepEqual(events, [
        "server.close",
        "server.closed",
        "pool.end"
    ]);
});

test("SIGINT should trigger graceful shutdown", async () => {
    const events = [];

    const server = createMockServer(events);
    const pool = createMockPool(events);
    const processObject = new EventEmitter();

    const shutdown = registerShutdownHandlers({
        server,
        pool,
        processObject,
        logger: silentLogger
    });

    processObject.emit("SIGINT");

    await shutdown("SIGINT");

    assert.deepEqual(events, [
        "server.close",
        "server.closed",
        "pool.end"
    ]);
});