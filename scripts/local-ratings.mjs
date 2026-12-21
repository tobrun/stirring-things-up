import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import postgres from "postgres";

// This helper only connects to the local Supabase CLI database.
execFileSync("supabase", ["db", "start"], { stdio: "inherit" });
execFileSync("supabase", ["migration", "up", "--local"], { stdio: "inherit" });
const address = "127.0.0.1:56322/postgres";
const db = postgres("postgresql://postgres:postgres@" + address, { connect_timeout: 5 });
const secret = () => randomBytes(32).toString("hex");
const password = secret();
try {
  await db.unsafe(`ALTER ROLE recipe_rater PASSWORD '${password}'`);
  await writeFile(".env.ratings.local",
    `DATABASE_URL=postgresql://recipe_rater:${password}@${address}\nRATING_SECRET=${secret()}\n`,
    { mode: 0o600 });
  console.log("Local ratings ready. Restart the Astro dev server to load the new credentials.");
} finally {
  await db.end();
}
