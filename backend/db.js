// db.js
const sql = require("mssql");

if (process.env.NODE_ENV !== 'production') {
    require('dotenv').config({ quiet: true });
}

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    port: 1433,
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true', // Local SQL Server usually requires this false
        trustServerCertificate: true,
        connectTimeout: 30000,
    },
};

let poolPromise;

async function getPool() {
    if (poolPromise) {
        return poolPromise;
    }

    poolPromise = sql.connect(config)
        .then(pool => {

            return pool;
        })
        .catch(err => {
            console.error('❌ Database Connection Failed:', err);
            poolPromise = null; // Reset promise so we can try again
            throw err;
        });

    return poolPromise;
}

module.exports = { sql, getPool };
