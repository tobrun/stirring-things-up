import { consentVersion } from "../src/privacy-version.mjs";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import postgres from "postgres";
import comments from "../server/comments.mjs";

// Exercise the real handler and policies against local Supabase only.
const local = parseEnv(readFileSync(".env.ratings.local", "utf8"));
assert.match(local.DATABASE_URL, /^postgresql:\/\/recipe_rater:[a-f0-9]+@127\.0\.0\.1:56322\/postgres$/);
process.env.DATABASE_URL = local.DATABASE_URL;
process.env.RATING_SECRET = randomUUID();
delete process.env.VERCEL;
const network = createHmac("sha256", process.env.RATING_SECRET).update("comment:127.0.0.1").digest("hex");
const db = postgres("postgresql://postgres:postgres@127.0.0.1:56322/postgres");
const slug = randomUUID();
const server = createServer((req, res) => comments(req, res, [{slug}]));
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const url = `http://127.0.0.1:${server.address().port}/api/comments?slug=${slug}`;
const token = randomUUID();
const post = body => fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-Consent-Version": consentVersion, "X-Comment-Id": token },
  body: JSON.stringify({ author: "", body, lang: "en", approved: true }),
});
try {
  assert.equal((await post(" ")).status, 400);
  assert.equal((await post("x".repeat(2001))).status, 400);
  assert.equal((await post("Test")).status, 202);
  assert.equal((await post("Too many")).status, 429);
  assert.deepEqual(await (await fetch(url)).json(), { comments: [], next: null });
  await db`UPDATE ratings.recipe_comments SET approved=true WHERE slug=${slug}`;
  await db`INSERT INTO ratings.recipe_comments (slug, lang, body, approved)
    SELECT ${slug}, 'es', n::text, true FROM generate_series(1,10) n`;
  const page = await (await fetch(url)).json();
  assert.equal(page.comments.length, 10);
  const last = await (await fetch(url + "&before=" + page.next)).json();
  assert.equal(last.comments.length, 1);
  assert.equal(last.comments[0].body, "Test");
  assert.equal(last.next, null);
  const remove = id => fetch(url, { method: "DELETE", headers: { "X-Comment-Id": id } });
  await remove(randomUUID());
  assert.equal((await db`SELECT id FROM ratings.recipe_comments WHERE slug=${slug}`).length, 11);
  await remove(token);
  assert.equal((await db`SELECT id FROM ratings.recipe_comments WHERE slug=${slug}`).length, 10);
  console.log("Comment validation, rate limiting, moderation and pagination passed.");
} finally {
  server.close();
  await db`DELETE FROM ratings.recipe_comments WHERE slug=${slug}`;
  await db`DELETE FROM ratings.rating_limits WHERE network=${network}`;
  await db.end();
}
