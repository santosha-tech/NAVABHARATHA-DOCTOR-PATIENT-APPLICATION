# FUTURE FIXES - WHEN CONNECTING TO AZURE

## DATABASE RETRY FIX FOR AZURE CONNECTION

**File to Edit:** `backend/db.js`

**When to Apply:** When you connect to Azure database

---

### STEP 1: Add these lines after line 20 (after "const config = {...}")

```javascript
let poolPromise;
const MAX_RETRIES = 3;
let retryCount = 0;
let lastConnectionTime = null;
```

---

### STEP 2: Replace the getPool() function with this

Find this function in db.js and replace it completely:

```javascript
async function getPool() {
    if (poolPromise) {
        try {
            const pool = await poolPromise;
            if (pool && pool.connected) {
                return pool;
            }
        } catch (e) {
            console.log("Connection lost, attempting reconnect...");
            poolPromise = null;
        }
    }

    poolPromise = sql.connect(config)
        .then(pool => {
            console.log('✅ Database Connected Successfully');
            lastConnectionTime = new Date();
            retryCount = 0;
            return pool;
        })
        .catch(async (err) => {
            console.error('❌ Database Connection Failed:', err.message);
            poolPromise = null;
            retryCount++;
            
            if (retryCount < MAX_RETRIES) {
                console.log(`⏳ Retry attempt ${retryCount}/${MAX_RETRIES} in 5 seconds...`);
                await new Promise(resolve => setTimeout(resolve, 5000));
                return getPool();
            } else {
                console.error('❌ Max retries exceeded. Check Azure connection.');
                retryCount = 0;
                throw err;
            }
        });

    return poolPromise;
}
```

---

## WHAT THIS DOES

✅ Retries connection 3 times if Azure fails
✅ Waits 5 seconds between each retry attempt
✅ Checks if connection is still alive
✅ Shows clear console logs for debugging
✅ Prevents app crash on temporary Azure failures

---

## TESTING AFTER FIX

1. Start the app with Azure DB running → Should see "✅ Database Connected Successfully"
2. Stop Azure DB while app is running → Should see retry messages
3. Start Azure DB again → Should auto-reconnect

---

## DATE CREATED
February 5, 2026

## STATUS
Not yet applied - waiting for Azure database setup
