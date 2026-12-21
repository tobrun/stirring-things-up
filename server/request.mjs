import { consentVersion } from "../src/privacy-version.mjs";
import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import postgres from "postgres";

let sql;
export async function recipeRequest(req, res, recipes, kind, handle) {
  function send(status, data = {}) {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "private, no-store",
    });
    res.end(JSON.stringify(data));
  }

  const params = new URL(req.url, "http://localhost").searchParams;
  const slug = params.get("slug");
  if (!recipes.some(r => r.slug === slug)) return send(404);
  const write = req.method === "POST";
  const withdraw = req.method === "DELETE";
  if (!write && !withdraw && req.method !== "GET") return send(405);
  if ((write || withdraw) && req.headers["sec-fetch-site"] === "cross-site") return send(403);
  const token = req.headers["x-" + (kind === "ratings" ? "rating" : "comment") + "-id"];
  if ((write || withdraw || token) && !/^[a-f0-9-]{36}$/.test(token)) return send(400);
  if (write && req.headers["x-consent-version"] !== consentVersion) return send(400);
  const receipt = token ? createHash("sha256").update(slug + ":" + token).digest("hex") : null;
  const { DATABASE_URL, RATING_SECRET, VERCEL } = process.env;
  if (!DATABASE_URL || !RATING_SECRET) return send(503);
  try {
    sql ??= postgres(DATABASE_URL, {
      ...(new URL(DATABASE_URL).hostname.endsWith(".pooler.supabase.com") && {
        ssl: { ca: readFileSync(new URL("./supabase-ca.crt", import.meta.url), "utf8"), rejectUnauthorized: true },
      }),
      max: 2, idle_timeout: 20, connect_timeout: 5, prepare: false,
    });
    if (withdraw) {
      if (kind === "comments") await sql`SELECT ratings.withdraw_comment(${slug}, ${receipt})`;
      else await sql`SELECT ratings.withdraw_vote(${slug}, ${receipt})`;
    }
    if (write) {
      // Only trust the edge header on Vercel. Never store raw IP addresses.
      const ip = VERCEL ? req.headers["x-vercel-forwarded-for"] : req.socket.remoteAddress;
      if (!ip) return send(503);
      const limit = kind === "comments" ? 3 : 20;
      const network = createHmac("sha256", RATING_SECRET).update(kind === "comments" ? "comment:" + ip : ip).digest("hex");
      await sql`DELETE FROM ratings.rating_limits WHERE expires_at <= now()`;
      const allowed = await sql`
        INSERT INTO ratings.rating_limits VALUES (${network}, now() + interval '10 minutes', 1)
        ON CONFLICT (network) DO UPDATE SET attempts = rating_limits.attempts + 1
        WHERE rating_limits.attempts < ${limit}
        RETURNING attempts`;
      if (!allowed.length) return send(429);
    }
    await handle({ req, sql, write, slug, params, send, receipt, withdraw, consentVersion });
  } catch (error) {
    console.error(kind + " unavailable", error.code);
    return send(503);
  }
}
