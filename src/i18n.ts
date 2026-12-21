import { catalog, presentation } from "./catalog";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import nl from "./locales/nl.json";
import de from "./locales/de.json";

export const languages = {
  en: "English",
  es: "Español",
  fr: "Français",
  nl: "Nederlands",
  de: "Deutsch",
};
type Locale = keyof typeof languages;
export const locales = Object.keys(languages) as Locale[];
const messages = { en, es, fr, nl, de };
export const prefix = (lang: Locale) => (lang === "en" ? "" : "/" + lang);

export function localize(path: string) {
  const lang =
    locales.find(
      (code) => path === "/" + code || path.startsWith("/" + code + "/"),
    ) ?? "en";
  const base = prefix(lang);
  const page = path.slice(base.length).replace(/\/?$/, "/");
  const recipes = catalog(lang).map((source) => {
    const key = source.slug as keyof typeof es.recipes;
    const translation = lang === "en" ? source : messages[lang].recipes[key];
    if (
      !translation ||
      translation.ingredients.length !== source.ingredients.length ||
      translation.steps.length !== source.steps.length
    ) {
      throw new Error(`Incomplete ${lang} recipe: ${key}`);
    }
    return {
      ...source,
      ...translation,
      ...presentation(source.slug, lang),
      kind: source.category,
    };
  });
  const categories = Array.from(
    new Map(recipes.map((r) => [r.kind, r.category] as const)),
  );
  return { lang, base, page, recipes, categories, t: messages[lang].ui };
}
