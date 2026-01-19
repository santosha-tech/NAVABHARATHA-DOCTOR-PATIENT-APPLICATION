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
        trustServerCertificate: true,
        connectTimeout: 10000
    }
};

async function testConnection() {
    console.log("------------------------------------------");
    console.log("Testing Database Connection for NAVABHARATH CLINIC");
    console.log("------------------------------------------");
    console.log(`Server:   ${config.server}`);
    console.log(`Database: ${config.database}`);
    console.log(`User:     ${config.user}`);
    console.log(`Encrypt:  ${config.options.encrypt}`);
    console.log("------------------------------------------");

    try {
        console.log("Attempting to connect...");
        const pool = await sql.connect(config);
        console.log("✅ SUCCESS! Connected to the database.");

        // Check if tables exist
        const result = await pool.request().query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_TYPE = 'BASE TABLE'
        `);

        console.log("\nExisting Tables:");
        if (result.recordset.length > 0) {
            result.recordset.forEach(row => console.log(` - ${row.TABLE_NAME}`));
        } else {
            console.log(" - No tables found (Database might be empty)");
        }

        await pool.close();
    } catch (err) {
        console.error("\n❌ CONNECTION FAILED");
        console.error("Error Message:", err.message);
        console.error("------------------------------------------");
        console.error("Troubleshooting Tips:");
        console.error("1. Check if SQL Server is running.");
        console.error("2. Verify DB_USER and DB_PASSWORD in .env.");
        console.error("   - If using Windows Auth, you might need a different config.");
        console.error(`3. Verify DB_SERVER is correct (currently: ${config.server}).`);
        console.error("   - Try 'localhost' or '.\\SQLEXPRESS' or 'YOUR_COMPUTER_NAME\\SQLEXPRESS'.");
        console.error("4. Check if TCP/IP is enabled in SQL Server Configuration Manager.");
    }
}

testConnection();
