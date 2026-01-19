const { getPool } = require('./db');

async function checkTriggers() {
    try {
        const pool = await getPool();
        const res = await pool.request().query(`
            SELECT 
                t.name AS TriggerName,
                OBJECT_NAME(t.parent_id) AS TableName,
                m.definition AS TriggerDefinition
            FROM sys.triggers t
            INNER JOIN sys.sql_modules m ON t.object_id = m.object_id
        `);

        console.log("Found Triggers:", res.recordset.length);
        res.recordset.forEach(trig => {
            console.log(`\n--- Trigger: ${trig.TriggerName} on ${trig.TableName} ---`);
            console.log(trig.TriggerDefinition);
        });

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
checkTriggers();
