const sql = require('mssql');

const config = {
    user: 'Navabharatha',
    password: 'Nava@#12345',
    server: 'navabharatha.database.windows.net',
    database: 'navabharatha',
    port: 1433,
    options: {
        encrypt: true,
        trustServerCertificate: false // Azure generally has valid certs, but if this fails we can try true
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
