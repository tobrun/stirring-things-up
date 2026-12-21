import { recipeRequest } from "./request.mjs";

export default function ratings(req, res, recipes) {
  return recipeRequest(req, res, recipes, "ratings", handle);
}

async function handle({ req, sql, write, slug, send, receipt: voter, consentVersion }) {
  const stars = req.headers["x-rating-stars"];
  if (write && !/^[1-5]$/.test(stars)) return send(400);

  if (write) {
    await sql`
      INSERT INTO ratings.recipe_votes (slug, voter, stars, consent_version)
      VALUES (${slug}, ${voter}, ${stars}, ${consentVersion})
      ON CONFLICT (slug, voter) DO UPDATE SET stars = excluded.stars,
        updated_at = now(), consent_version = excluded.consent_version`;
  }
  const [summary] = await sql`
    SELECT count(*)::int AS count, round(avg(stars), 1)::float AS average,
           max(stars) FILTER (WHERE voter = ${voter}) AS mine
    FROM ratings.recipe_votes WHERE slug = ${slug}`;
  return send(200, summary);
}
