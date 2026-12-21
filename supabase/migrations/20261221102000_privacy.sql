-- Keep consent evidence with each contribution, never in an identity profile.
ALTER TABLE ratings.recipe_votes
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN consent_version text;
ALTER TABLE ratings.recipe_comments
  ADD COLUMN removal_hash text UNIQUE,
  ADD COLUMN consent_version text;

GRANT INSERT (removal_hash, consent_version) ON ratings.recipe_comments TO recipe_rater;
GRANT INSERT (consent_version), UPDATE (consent_version, updated_at) ON ratings.recipe_votes TO recipe_rater;

-- The API can withdraw a pending contribution without reading the moderation queue.
CREATE FUNCTION ratings.withdraw_comment(recipe text, receipt text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$
  DELETE FROM ratings.recipe_comments WHERE slug = recipe AND removal_hash = receipt;
$$;
REVOKE ALL ON FUNCTION ratings.withdraw_comment(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ratings.withdraw_comment(text, text) TO recipe_rater;

CREATE FUNCTION ratings.withdraw_vote(recipe text, receipt text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$
  DELETE FROM ratings.recipe_votes WHERE slug = recipe AND voter = receipt;
$$;
REVOKE ALL ON FUNCTION ratings.withdraw_vote(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ratings.withdraw_vote(text, text) TO recipe_rater;

CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('stirring-expire-limits', '*/10 * * * *',
  'DELETE FROM ratings.rating_limits WHERE expires_at <= now()');
SELECT cron.schedule('stirring-expire-contributions', '15 2 * * *', $$
  DELETE FROM ratings.recipe_comments
  WHERE (NOT approved AND created_at < now() - interval '30 days')
     OR created_at < now() - interval '730 days';
  DELETE FROM ratings.recipe_votes WHERE updated_at < now() - interval '730 days';
$$);
