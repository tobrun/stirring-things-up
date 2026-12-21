import { mkdir, writeFile } from "node:fs/promises";
import { recipes } from "../src/recipes.ts";

const slug = process.argv[2];
if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  console.error("Usage: npm run recipe:draft -- apple-crumble");
  process.exit(1);
}

const draft = recipes.find((r) => r.slug === slug) ?? {
  slug,
  title: slug
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" "),
  category: "",
  minutes: 0,
  serves: 0,
  intro: "",
  story: [],
  ingredients: [],
  steps: [],
};

await mkdir("src/drafts", { recursive: true });
const file = `src/drafts/${slug}.json`;
try {
  await writeFile(file, JSON.stringify(draft, null, 2) + "\n", { flag: "wx" });
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("Kept existing draft.");
}
console.log(`Edit ${file} and preview /recipes/${slug}/ with npm run dev.`);
