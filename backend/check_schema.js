const fs = require('fs');
const path = require('path');
const { getPool } = require(fs.realpathSync(path.join(__dirname, 'db.js')));

async function checkSchema() {
    try {
        const pool = await getPool();
        const res = await pool.request().query(`
            SELECT TABLE_NAME, COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE COLUMN_NAME LIKE '%PushToken%'
            ORDER BY TABLE_NAME
        `);
        console.table(res.recordset);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
checkSchema();
