# Stirring Things Up

Static Astro recipe journal. Use Node 24, then run `npm ci` and `npm run dev`.
Run `npm run build` and `npm run preview` to check the static output in dist.

## Draft a recipe in English

Ask Codex to draft a recipe or invoke `$recipe-workflow`. To start manually, run
`npm run recipe:draft -- apple-crumble` and `npm run dev`.

Edit `src/drafts/apple-crumble.json` and preview
[the English draft](http://localhost:4321/recipes/apple-crumble/).
Optionally add `src/drafts/apple-crumble.webp`. Using an existing recipe slug
starts from its published English version. Repeating the command keeps your edits.

Drafts stay on this computer. Git ignores them and production builds exclude them.
Back them up separately if needed.

When the English version is ready, tell Codex “Translate the approved apple-crumble
draft.” The [recipe workflow](.agents/skills/recipe-workflow/SKILL.md) covers the
Spanish, French, Dutch and German versions and preview checks. You can review
them before asking Codex to publish.

## Deploy

Vercel automatically deploys pushes to `main` to
[the production site](https://stirring-things-up.vercel.app/).
Use `vercel` from a linked directory for a manual preview.

## Local ratings and comments

With Docker running and the Supabase CLI installed, run `npm run ratings:local`
before starting Astro. This creates a local Supabase Postgres database on port
56322 and writes fresh development credentials to ignored `.env.ratings.local`.
Restart Astro if you rotate them. Run `supabase stop` to stop this project's
database. See [TODO_PUBLISH.md](TODO_PUBLISH.md) for hosting and checks.

Run `node scripts/check-comments.mjs` after local setup to test moderation,
validation, rate limiting and pagination. See [comment moderation](TODO_PUBLISH.md#comment-moderation)
for the Supabase approval workflow.
