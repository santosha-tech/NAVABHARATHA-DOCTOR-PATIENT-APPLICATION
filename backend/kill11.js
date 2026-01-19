const fs = require('fs');
const path = require('path');
const { getPool } = require(fs.realpathSync(path.join(__dirname, 'db.js')));
async function kill11() {
    const pool = await getPool();
    await pool.request().query("DELETE FROM dbo.Tokens WHERE TokenId = 11");
    console.log("Deleted Token 11");
    process.exit(0);
}
kill11();
