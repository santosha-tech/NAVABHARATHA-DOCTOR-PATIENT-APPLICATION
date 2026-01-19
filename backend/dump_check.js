const { getPool } = require('./db');

async function dumpTokens() {
    try {
        const pool = await getPool();
        const res = await pool.request().query("SELECT * FROM dbo.Tokens");
        console.log(`Total Tokens: ${res.recordset.length}`);
        console.table(res.recordset);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
dumpTokens();
