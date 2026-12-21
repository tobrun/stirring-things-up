import { recipes } from "./recipes";

type Recipe = (typeof recipes)[number];

// Production builds and translated pages always use the reviewed catalog.
const files = import.meta.env.DEV
  ? import.meta.glob<Recipe>("./drafts/*.json", {
      eager: true,
      import: "default",
    })
  : {};
const photos = import.meta.env.DEV
  ? import.meta.glob<string>("./drafts/*.webp", {
      eager: true,
      query: "?url",
      import: "default",
    })
  : {};

const drafts = new Map(
  Object.entries(files).map(([file, draft]) => {
    if (
      file !== `./drafts/${draft.slug}.json` ||
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(draft.slug)
    ) {
      throw new Error(`Draft slug must match the filename: ${file}`);
    }
    return [draft.slug, draft] as const;
  }),
);

export function catalog(lang: string) {
  if (lang !== "en" || !drafts.size) return recipes;
  return [...drafts.values(), ...recipes.filter((r) => !drafts.has(r.slug))];
}

export function presentation(slug: string, lang: string) {
  const draft = lang === "en" && drafts.has(slug);
  const image = "/" + slug + ".webp";
  return {
    draft,
    photo: draft
      ? (photos[`./drafts/${slug}.webp`] ??
        (recipes.some((r) => r.slug === slug) ? image : "/whisk.svg"))
      : image,
  };
}
