const sql = require('mssql');
require('dotenv').config();

const dbName = process.env.DB_NAME;
const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    ...(process.env.DB_PORT && { port: parseInt(process.env.DB_PORT) }),
    // Connect to master first
    database: 'master',
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate: true
    }
};

async function checkAndCreateDB() {
    console.log(`Connecting to ${config.server}...`);
    try {
        const pool = await sql.connect(config);
        console.log("Connected to master.");

        const result = await pool.request()
            .query(`SELECT database_id FROM sys.databases WHERE Name = '${dbName}'`);

        if (result.recordset.length === 0) {
            console.log(`Database '${dbName}' does not exist. Creating...`);
            await pool.request().query(`CREATE DATABASE [${dbName}]`);
            console.log(`Database '${dbName}' created successfully.`);
        } else {
            console.log(`Database '${dbName}' already exists.`);
        }

        await pool.close();

        // now test connection to the specific DB
        const appConfig = {
            ...config,
            database: dbName
        };

        console.log(`Connecting to ${dbName}...`);
        const appPool = await sql.connect(appConfig);
        console.log(`✅ Successfully connected to ${dbName}`);
        await appPool.close();

    } catch (err) {
        console.error("❌ Error:", err);
    }
}

checkAndCreateDB();
