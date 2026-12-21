---
name: recipe-workflow
description: Draft, revise, or translate recipes for Stirring Things Up. Start new recipes and content revisions in English, preserve manual edits, and translate into Spanish, French, Dutch and German only after English review.
---

# English recipe review

## Draft and iterate

- Check the working tree and `src/drafts/` first. Drafts are local and ignored by Git. Read the current file before every edit. Treat the author's latest changes as the source of truth.
- Run `npm run recipe:draft -- <slug>` with a stable lowercase hyphenated slug. This creates a new English recipe, copies an existing English recipe for revision, or keeps the current draft. Edit `src/drafts/<slug>.json` in place. Follow the structure of `src/recipes.ts`. Use either `serves` or `yield`, and omit unused optional fields.
- Keep the author's voice, story and measurements. Flag estimated quantities or times for review. Put a draft photo at `src/drafts/<slug>.webp` if available. A new draft can use the whisk placeholder until the photo is ready.
- Run `npm run dev` and check `/recipes/<slug>/` in English. Share the local URL and editable file path. The dev preview shows drafts first and hides sharing on draft recipes. Production builds omit them.
- Stop here for manual review. Keep feedback and revisions in the English draft. Do not generate translations, edit published content or push during this phase. Approval of a photo alone does not approve the recipe.

## Translate the reviewed version

- Proceed when the author confirms the current English recipe is ready for translation or explicitly requests translation of that reviewed version. Re-read the on-disk draft and review recent edits. Resolve any outstanding English changes before translating.
- Copy the approved English fields into `src/recipes.ts`. Insert new recipes first or replace an existing entry by slug. Copy the approved image to `public/<slug>.webp`, keeping the existing one for text-only revisions. A public image is needed for the social preview.
- Translate the final text into `src/locales/{es,fr,nl,de}.json` under `recipes[slug]`. Follow the existing locale structure. Translate the title, category, introduction, story, ingredients, steps and any yield, timing, storage and nutrition text. Keep shared metadata such as minutes and serving counts in the English source. Preserve quantities, units, optional ingredients and order. Reuse existing category labels.
- Run `npm run build` and check the English and four translated pages using `npm run preview`. Compare ingredient and step counts, measurements, yields, images and share links. Fix discrepancies before completing the handoff.
- Once verified, move the promoted draft files out of `src/drafts/` to a unique local backup folder so the dev preview shows the multilingual version. Leave unrelated drafts alone. If the author asks for another English revision, start a new draft from the latest source.
- Translation and deployment are separate. Push to `main` only when publication is authorized. Check the Vercel deployment and the five live recipe URLs after publishing.
