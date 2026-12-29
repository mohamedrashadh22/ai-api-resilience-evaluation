const { Pool } = require("pg");

const pool = new Pool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || "ai_api_resilience_db",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD
});

pool.on("error", (error) => {
    console.error("Unexpected PostgresSQL connection error: ", error.message);
});

async function testDatabaseConnection() {

    const client = await pool.connect();

    try {

        const result = await client.query("SELECT NOW() AS current_time");

        console.log("PostgresSQL connected successfully.");
        console.log("Database time: ", result.rows[0].current_time);
        
    } finally {
        client.release();
    }

}

module.exports = { pool, testDatabaseConnection }