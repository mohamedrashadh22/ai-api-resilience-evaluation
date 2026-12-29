require('dotenv').config();

require('dotenv').config({
    path: ".env.local",
    override: true
});

const { pool, testDatabaseConnection } = require("./database");

async function runTest() {
    try {
        await testDatabaseConnection();
    } catch (error) {
        console.error("Database connection failed: ", error.message);
    } finally {
        await pool.end();
    }
}

runTest();