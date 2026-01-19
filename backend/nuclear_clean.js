const { getPool } = require('./db');

async function nuclearOption() {
    try {
        const pool = await getPool();

        // 1. Check count
        const checkRes = await pool.request().query("SELECT TokenId, TokenNumber, PatientId, Status FROM dbo.Tokens WHERE PatientId LIKE 'TB-%'");
        console.log("Found Persistent Legacy Tokens:");
        console.table(checkRes.recordset);

        if (checkRes.recordset.length > 0) {
            console.log("\nDeleting ALL of them...");
            const delRes = await pool.request().query("DELETE FROM dbo.Tokens WHERE PatientId LIKE 'TB-%'");
            console.log(`Deleted ${delRes.rowsAffected[0]} tokens.`);
        } else {
            console.log("No TB- tokens found... wait, are they null?");
        }

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
nuclearOption();
