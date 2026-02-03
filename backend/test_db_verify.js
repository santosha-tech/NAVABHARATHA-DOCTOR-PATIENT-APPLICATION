const sql = require('mssql');

require('dotenv').config();

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate: true
    }
};

async function testConnection() {
    console.log(`Connecting to ${config.server}...`);
    try {
        await sql.connect(config);
        console.log("✅ SUCCESS: Connected to Azure SQL!");
        await sql.close();
        process.exit(0);
    } catch (err) {
        console.error("❌ FAILED:", err.message);
        if (err.code === 'ENOTFOUND') {
            console.error(">>> ERROR: The server address could not be found. Check the spelling of 'navabharatha.database.windows.net'.");
        }
        process.exit(1);
    }
}

testConnection();
