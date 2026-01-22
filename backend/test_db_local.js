const sql = require('mssql');

const servers = ['localhost', '127.0.0.1', 'localhost\\SQLEXPRESS', '.\\SQLEXPRESS'];
const configBase = {
    user: 'Navabharatha',
    password: 'Nava@#12345',
    database: 'navabharatha',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        connectTimeout: 5000
    }
};

async function testConnection(server) {
    console.log(`Testing connection to: ${server}...`);
    const config = { ...configBase, server };
    try {
        await sql.connect(config);
        console.log(`✅ SUCCESS: Connected to ${server}`);
        await sql.close();
        return true;
    } catch (err) {
        console.log(`❌ FAILED: ${server} - ${err.message}`);
        return false;
    }
}

async function run() {
    for (const server of servers) {
        if (await testConnection(server)) {
            process.exit(0);
        }
    }
    console.log("All local connection attempts failed.");
    process.exit(1);
}

run();
