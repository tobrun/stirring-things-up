# Stirring Things Up

Static Astro recipe journal. Use Node 24, then run `npm ci` and `npm run dev`.
Run `npm run build` and `npm run preview` to check the static output in dist.

## Publish a recipe

Add an entry to src/recipes.ts and a matching public/<slug>.webp image.
Add the matching slug to the recipes in each of `src/locales/{es,fr,nl,de}.json`.
Each translation needs the same number of ingredients and steps as the English recipe.
The first entry is featured on the homepage. The remaining entries appear
in order below it. Use a lowercase, hyphenated slug and a landscape photo.
Search includes ingredients and categories. Bookmarks use browser local storage.

## Deploy

Vercel automatically deploys pushes to `main` to
[the production site](https://stirring-things-up.vercel.app/).
Use `vercel` from a linked directory for a manual preview.
