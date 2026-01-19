const fs = require('fs');
const path = require('path');
const { getPool } = require(fs.realpathSync(path.join(__dirname, 'db.js')));

async function checkGhosts() {
    try {
        const pool = await getPool();
        const res = await pool.request().query("SELECT * FROM dbo.Tokens WHERE PatientId LIKE 'TB-%'");
        console.log(`Found ${res.recordset.length} ghost tokens.`);
        console.table(res.recordset);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
checkGhosts();
