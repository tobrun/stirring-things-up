import { recipeRequest } from "./request.mjs";

export default function comments(req, res, recipes) {
  return recipeRequest(req, res, recipes, "comments", handle);
}

async function readJson(req) {
  // Vercel may have parsed the body already. Astro passes a Node stream.
  if (req.body !== undefined) {
    return typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16384) throw new Error("Too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}

async function handle({ req, sql, write, slug, params, send, receipt, withdraw, consentVersion }) {
  if (withdraw) return send(200);
  if (!write) {
    const before = Number(params.get("before") ?? 2147483647);
    if (!Number.isInteger(before) || before < 1 || before > 2147483647) return send(400);
    const rows = await sql`
      SELECT id, author, body, lang, created_at FROM ratings.recipe_comments
      WHERE slug = ${slug} AND approved AND id < ${before}
      ORDER BY id DESC LIMIT 11`;
    return send(200, { comments: rows.slice(0, 10), next: rows.length > 10 ? rows[9].id : null });
  }
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") return send(415);
  let input;
  try { input = await readJson(req); } catch { return send(400); }
  if (typeof input?.body !== "string" || typeof input.author !== "string" ||
      !["en","es","fr","nl","de"].includes(input.lang)) return send(400);
  const author = input.author.trim();
  const body = input.body.trim();
  if (!body || body.length > 2000 || author.length > 60 || /[\r\n\0]/.test(author) ||
      body.includes("\0")) return send(400);
  await sql`
    INSERT INTO ratings.recipe_comments (slug, lang, author, body, removal_hash, consent_version)
    VALUES (${slug}, ${input.lang}, ${author || null}, ${body}, ${receipt}, ${consentVersion})`;
  return send(202);
}
