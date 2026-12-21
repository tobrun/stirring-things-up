-- Keep votes and rate limits out of the Supabase Data API.
CREATE SCHEMA ratings;
REVOKE ALL ON SCHEMA ratings FROM PUBLIC, anon, authenticated;

-- Supply the login password separately, never in the migration history.
CREATE ROLE recipe_rater LOGIN NOINHERIT;
GRANT USAGE ON SCHEMA ratings TO recipe_rater;

CREATE TABLE ratings.recipe_votes (
  slug text NOT NULL,
  voter text NOT NULL,
  stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
  PRIMARY KEY (slug, voter)
);

CREATE TABLE ratings.rating_limits (
  network text PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL
);
CREATE INDEX rating_limits_expiry ON ratings.rating_limits (expires_at);

ALTER TABLE ratings.recipe_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings.rating_limits ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE (stars) ON ratings.recipe_votes TO recipe_rater;
GRANT SELECT, INSERT, UPDATE (attempts), DELETE ON ratings.rating_limits TO recipe_rater;
CREATE POLICY ratings_server ON ratings.recipe_votes TO recipe_rater USING (true) WITH CHECK (true);
CREATE POLICY limits_server ON ratings.rating_limits TO recipe_rater USING (true) WITH CHECK (true);
