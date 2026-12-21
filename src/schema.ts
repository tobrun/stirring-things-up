import type { localize } from "./i18n";
import { crops, imagePath } from "./images";

type Catalog = ReturnType<typeof localize>;

export function structuredData({ lang, base, page, recipes }: Catalog, url: URL) {
  const published = recipes.filter(r => !r.draft);
  const common = { "@context": "https://schema.org", url: url.href, inLanguage: lang };
  if (page === "/" || page === "/recipes/") {
    const items = page === "/" ? recipes.slice(0, 4) : recipes;
    return {
      ...common,
      "@type": "ItemList",
      itemListElement: items.filter(r => !r.draft).map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: new URL(base + "/recipes/" + r.slug + "/", url).href,
      })),
    };
  }
  const r = published.find(r => page === "/recipes/" + r.slug + "/");
  if (!r) return;
  return {
    ...common,
    "@type": "Recipe",
    name: r.title,
    description: r.intro,
    author: { "@type": "Organization", name: "Stirring Things Up" },
    image: Object.keys(crops).map(ratio => new URL(imagePath(r.slug, ratio), url).href),
    totalTime: `PT${r.minutes}M`,
    recipeCategory: r.category,
    recipeYield: r.yield ?? String(r.serves),
    recipeIngredient: r.ingredients,
    recipeInstructions: r.steps.map(text => ({ "@type": "HowToStep", text })),
    nutrition: r.nutrients && {
      "@type": "NutritionInformation",
      ...r.nutrients,
      description: r.nutrition,
    },
  };
}
