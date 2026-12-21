# Publish Stirring Things Up

The site builds without a database. Ratings and comments stay hidden until the API can read PostgreSQL. Recipes, collections, images and the sitemap are generated independently.

## 1. Supabase production setup

- [x] Created the [Frankfurt project](https://supabase.com/dashboard/project/juflayzrxijpgvukgpyj) on the Free plan and linked this checkout. For a new checkout run `supabase link --project-ref juflayzrxijpgvukgpyj`.
- [x] Applied the [ratings migration](supabase/migrations/20261220213000_recipe_ratings.sql). Anonymous and authenticated Data API roles cannot access the ratings schema. Keep it private.
- [x] Tested the restricted `recipe_rater` login through the [transaction pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) on port 6543. The server verifies TLS using [Supabase’s public root certificate](server/supabase-ca.crt). Include that file in deployments.
- [x] Configured `DATABASE_URL` and `RATING_SECRET` as sensitive Production secrets in Vercel. Deploy the site to activate them. The administrator password stays out of Vercel.
- [ ] Transfer the credentials from the owner-only file `~/.config/stirring-things-up/supabase.env` into your password manager and remove the plaintext copy once backed up. Keep these out of the repo and development environment.
- [x] Preview credentials are unset. Run voting checks locally. Preview will hide the controls unless connected to a separate test database.
## Privacy checks before launch

- [x] Added the [privacy notice](src/views/Privacy.astro) in all five languages and linked it from footers and contribution forms. The [database migration](supabase/migrations/20261221102000_privacy.sql) is active on Supabase. It adds consent records, withdrawal functions and scheduled expiry.
- [ ] Verify that Stirring Things Up - Non Profit is the full legal controller name. Confirm whether Belgian registration details, a postal address, a representative or a data protection officer contact apply. Test delivery and replies for info@stirringthingsup.com. Confirm who monitors requests.
- [ ] Review the [five notices](src/privacy) with a Belgian privacy adviser. Document the legitimate interest assessments for hosting, security and user-requested features. Check that browser storage for explicitly requested bookmarks qualifies for the [Belgian strictly necessary exception](https://www.autoriteprotectiondonnees.be/cookies-et-autres-traceurs). Reassess before adding analytics, ads or third-party embeds.
- [ ] Verify the actual processing agreements, subprocessors, countries, international transfer safeguards and retention periods for [Vercel](https://vercel.com/legal/dpa), [Supabase](https://supabase.com/legal/customer-resources/data-processing-addendum) and mail hosting. Update notices to match actual logging, backups, email handling and transfers. Exclude request bodies and removal headers from log exports.
- [ ] Confirm the chosen retention periods serve the site's purposes. Daily cleanup removes unapproved comments after 30 days, published comments 730 days from submission and ratings 730 days after the last vote. Rate limits expire in 10 minutes and the cleanup runs every 10 minutes. Check both stirring-expire jobs in Supabase Cron after launch. Browser removal keys expire after 730 days and are cleaned on a return to the recipe.
- [ ] Keep dated copies of consent wording. Change [the consent version](src/privacy-version.mjs) when purposes or consent wording change, and assess existing contributions before any new use. Test that declining never prevents reading recipes. Submit and withdraw both kinds of contribution on a test database, including a pending and an approved comment.
- [ ] Document a request and incident procedure under the [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng). Record request dates, verify proportionately, respond normally within one month and explain any lawful extension within that month. Avoid requesting secret keys. Document breaches and assess supervisory notification within 72 hours and prompt communication to people at high risk. Limit dashboard access and enable MFA.

## Comment moderation

- [x] Applied the [comments migration](supabase/migrations/20261221095000_recipe_comments.sql) to the same Free project. No additional Vercel secrets are needed.
- [ ] Before publishing, review the privacy notice for comments. The database stores an optional public name, the comment, page language, recipe slug, time and approval status. Submissions are limited to three attempts per network per 10 minutes. A hashed removal key and consent version accompany each submission.
- [ ] After launch, check the [Supabase Table Editor](https://supabase.com/dashboard/project/juflayzrxijpgvukgpyj/editor) regularly. Choose schema `ratings`, table `recipe_comments`, then filter for `approved = false`. There are no email alerts.
- [ ] To publish a comment, set `approved` to true and save. It appears on the next page load in **all five languages**, in the language the visitor wrote. Names are unverified. Set approval back to false to hide a comment, or delete spam. Avoid publishing contact details.
- [ ] After deploying, check [the comment feed](https://stirringthingsup.com/api/comments?slug=apple-and-oat-waffles) and the form below the recipe. A new feed should have an empty comments list.

## 2. Verify a preview

- [ ] Use Node 24. Run `npm ci`, `npm run build` and `node scripts/check-search.mjs`. Review the generated square, landscape and wide crops in `dist/food/`.
- [ ] Include the API, server, SQL, package lock, scripts, catalog, translations and Astro changes in the deployment. Keep local drafts, secrets and .DS_Store out. Deploy a Vercel preview after configuring its environment.
- [ ] Locally or on an isolated preview, open the waffle recipe. Check the first-vote prompt, select a star and confirm under the title, switch to French, then change the score after the instructions. Both controls should agree and the count should stay at one. Use a private window to check a second voter's average.
- [ ] Check `/api/ratings?slug=apple-and-oat-waffles` on that same server. Expect JSON with count and average. A direct browser visit has no voter ID, so `mine` is null. For a 503 check the function logs, both environment variables and SQL setup. For a 404 check that Vercel built the function from the project root.

For local voting tests, start Docker and run `npm run ratings:local` with the Supabase CLI installed. This starts local PostgreSQL on port 56322 and rotates the local credentials. Restart `npm run dev` afterwards. Keep production credentials out of the shell. `npm run preview` only serves static files.

## 3. Go live

- [ ] Confirm Vercel uses Node 24 and the Astro preset. Keep `https://stirringthingsup.com` as the primary origin, matching `astro.config.mjs`. Check that www and the production vercel.app alias redirect to the primary origin where possible. Different origins have separate browser storage.
- [ ] After preview approval, merge or push to `main`. Redeploy if you changed any environment variables after the build.
- [ ] Open the [live recipe](https://stirringthingsup.com/recipes/apple-and-oat-waffles/), [rating summary](https://stirringthingsup.com/api/ratings?slug=apple-and-oat-waffles), [robots.txt](https://stirringthingsup.com/robots.txt) and [sitemap](https://stirringthingsup.com/sitemap.xml) while signed out. Make sure they are public. Keep sample votes out of production.

## 4. Set up Google Search

- [ ] Verify the `stirringthingsup.com` domain in [Google Search Console](https://search.google.com/search-console/) using its DNS TXT record if not already verified. Submit `https://stirringthingsup.com/sitemap.xml` under Sitemaps.
- [ ] Run the [Rich Results Test](https://search.google.com/test/rich-results) in URL mode on a live recipe, a translated recipe and the [recipe index](https://stirringthingsup.com/recipes/). Check the rendered markup and resolve errors. Optional fields can be absent.
- [ ] After a genuine vote, repeat the URL test. The rendered Recipe should contain `aggregateRating` matching the visible average and count. Ratings are added by JavaScript after the API responds, so they won't appear in View Source. Unrated pages intentionally omit them.
- [ ] Use URL Inspection to request indexing of the main recipe index and a few representative recipes. Monitor indexing and recipe enhancements as Google recrawls. Eligibility doesn't guarantee stars or placement.

## For future recipes

- [ ] Follow the [recipe workflow](.agents/skills/recipe-workflow/SKILL.md). Keep published slugs stable because all languages share votes by slug. If you include structured `nutrients`, check the numbers against the visible nutrition note and serving size. Rebuild and rerun the search check. New published recipes get their own metadata, images, sitemap entries and voting controls automatically.
