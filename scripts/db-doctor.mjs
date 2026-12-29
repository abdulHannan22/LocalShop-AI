import dotenv from "dotenv";
import pg from "pg";
dotenv.config({ quiet: true });

const primary = process.env.DATABASE_URL?.trim();
const direct = process.env.DIRECT_DATABASE_URL?.trim() || primary;
const hints = {
  ENOTFOUND: "Check the hostname in Neon Connect.",
  EAI_AGAIN: "DNS lookup temporarily failed.",
  ECONNREFUSED: "Check the endpoint and port.",
  ETIMEDOUT: "Check port 5432 access and Neon compute availability.",
  "28P01": "Use fresh credentials for the selected Neon role.",
  "3D000": "Check the database name.",
  "42501": "Check role privileges.",
  "42P01": "Missing schema. Check the target before running npm run db:migrate.",
};
async function check(label, value) {
  let client;
  try {
    if (!value) throw new Error();
    const url = new URL(value);
    if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error();
    if (url.hostname.endsWith(".neon.tech") && !["require","verify-full","verify-ca"].includes(url.searchParams.get("sslmode"))) {
      console.error(label, "Copy the TLS-enabled connection string from Neon Connect.");
      process.exitCode = 1;
      return;
    }
    client = new pg.Client({connectionString:value,connectionTimeoutMillis:15000,query_timeout:15000});
    await client.connect();
    await client.query("SELECT 1");
    console.log(label,"connected");
    await client.query("SELECT merchant_id, key FROM retail_entries LIMIT 0");
    console.log(label,"retail schema ready");
  } catch (e) {
    process.exitCode=1;
    const code = e.code || (/timeout/i.test(e.message) ? "ETIMEDOUT" : "CONFIG");
    console.error(label, hints[code] || "Check URL, TLS settings, and endpoint availability.");
  } finally {
    await client?.end().catch(()=>{});
  }
}
await check("Runtime", primary);
if (direct!==primary) await check("Migration", direct);
