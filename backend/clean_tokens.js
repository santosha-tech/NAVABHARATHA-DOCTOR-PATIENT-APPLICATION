const { getPool } = require('./db');

async function cleanLegacyTokens() {
    try {
        console.log("Cleaning legacy tokens...");
        const pool = await getPool();
        const res = await pool.request().query("DELETE FROM dbo.Tokens WHERE PatientId LIKE 'TB-%'");
        console.log(`Deleted ${res.rowsAffected[0]} legacy tokens.`);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
cleanLegacyTokens();
