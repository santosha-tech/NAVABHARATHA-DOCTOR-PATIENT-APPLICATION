const { getPool } = require('./db');

async function forceDelete() {
    try {
        const pool = await getPool();
        // Delete by TokenId (7) AND any others with TB-
        console.log("Force deleting Token 7...");
        await pool.request().query("DELETE FROM dbo.Tokens WHERE TokenId = 7");
        const res = await pool.request().query("DELETE FROM dbo.Tokens WHERE PatientId LIKE 'TB-%'");
        console.log(`Cleanup count: ${res.rowsAffected[0]}`);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
forceDelete();
