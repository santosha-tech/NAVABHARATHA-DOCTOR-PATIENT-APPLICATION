const { getPool } = require('./db');

async function listTokens() {
    try {
        console.log("Listing Tokens...");
        const pool = await getPool();
        const res = await pool.request().query("SELECT TokenId, TokenNumber, PatientId, Status FROM dbo.Tokens");
        console.table(res.recordset);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
listTokens();
