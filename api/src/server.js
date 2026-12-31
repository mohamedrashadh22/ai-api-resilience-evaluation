const path = require("node:path");
const dotenv = require("dotenv");

const projectRoot = path.resolve(__dirname, "../../");

if (process.env.NODE_ENV !== "production") {
    dotenv.config({
        path: path.join(projectRoot, ".env")
    });

    dotenv.config({
        path: path.join(projectRoot, ".env.local"),
        override: true
    });
}

const app = require("./app");
const { pool } = require("./config/database");

const PORT = process.env.PORT || 3000;
const SHUTDOWN_TIMEOUT_MS = 25000;

function createShutdownHandler({
    server,
    pool,
    logger = console,
    timeoutMs = SHUTDOWN_TIMEOUT_MS
}) {
    let shutdownPromise;

    return function shutdown(signal) {
        if (shutdownPromise) {
            logger.log?.("Shutdown already in progress.");
            return shutdownPromise;
        }

        shutdownPromise = (async () => {
            logger.log?.(`Received ${signal}. Starting graceful shutdown...`);

            const forceShutdownTimer = setTimeout(() => {
                logger.error?.(
                    "Graceful shutdown timeout reached. Closing remaining HTTP connections."
                );

                server.closeAllConnections?.();
            }, timeoutMs);

            try {
                await new Promise((resolve, reject) => {
                    server.close((error) => {
                        if (error) {
                            reject(error);
                            return;
                        }

                        resolve();
                    });
                });

                logger.log?.("HTTP server closed successfully.");
            } catch (error) {
                logger.error?.("Error closing HTTP server:", error.message);
                process.exitCode = 1;
            } finally {
                clearTimeout(forceShutdownTimer);
            }

            try {
                await pool.end();
                logger.log?.("PostgreSQL connection pool closed successfully.");
            } catch (error) {
                logger.error?.(
                    "Error closing PostgreSQL connection pool:",
                    error.message
                );

                process.exitCode = 1;
            }

            logger.log?.("Graceful shutdown completed.");
        })();

        return shutdownPromise;
    };
}

function registerShutdownHandlers({
    server,
    pool,
    processObject = process,
    logger = console,
    timeoutMs = SHUTDOWN_TIMEOUT_MS
}) {
    const shutdown = createShutdownHandler({
        server,
        pool,
        logger,
        timeoutMs
    });

    const handleSigterm = () => {
        void shutdown("SIGTERM");
    };

    const handleSigint = () => {
        void shutdown("SIGINT");
    };

    processObject.once("SIGTERM", handleSigterm);
    processObject.once("SIGINT", handleSigint);

    return shutdown;
}

function startServer() {
    const server = app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on ${PORT}`);
    });

    registerShutdownHandlers({
        server,
        pool
    });

    return server;
}

if (require.main === module) {
    startServer();
}

module.exports = {
    createShutdownHandler,
    registerShutdownHandlers,
    startServer
};