CREATE TABLE ratings.recipe_comments (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL,
  lang text NOT NULL CHECK (lang IN ('en','fr','nl','de','es')),
  author text CHECK (char_length(btrim(author)) BETWEEN 1 AND 60),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  approved boolean NOT NULL DEFAULT false
);

CREATE INDEX approved_recipe_comments ON ratings.recipe_comments (slug, id DESC) WHERE approved;
ALTER TABLE ratings.recipe_comments ENABLE ROW LEVEL SECURITY;

-- Only the owner can moderate. The site cannot read pending submissions.
GRANT SELECT, INSERT (slug, lang, author, body) ON ratings.recipe_comments TO recipe_rater;
CREATE POLICY read_approved ON ratings.recipe_comments
  FOR SELECT TO recipe_rater USING (approved);
CREATE POLICY submit_pending ON ratings.recipe_comments
  FOR INSERT TO recipe_rater WITH CHECK (NOT approved);
