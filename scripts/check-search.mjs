import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { recipes } from "../src/recipes.ts";

const sitemap = await readFile("dist/sitemap.xml", "utf8");
const urls = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]));
assert.equal(urls.size, (4 + recipes.length) * 5);
for (const url of urls) {
  const { pathname } = new URL(url);
  const html = await readFile("dist" + pathname + "index.html", "utf8");
  assert.ok(html.includes(`rel="canonical" href="${url}"`), url);
  assert.equal((html.match(/rel="alternate" hreflang=/g) || []).length, 6);
  assert.ok(html.includes('/privacy/"'), url);
  if (pathname.endsWith("/privacy/")) {
    assert.ok(html.includes("mailto:info@stirringthingsup.com"));
    continue;
  }
  if (pathname.endsWith("/about/")) continue;
  const data = JSON.parse(html.match(/<script[^>]+type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)[1]);
  assert.equal(data.url, url);
  assert.ok(html.includes(`<html lang="${data.inLanguage}"`));
  if (data["@type"] === "ItemList") {
    const expected = pathname.endsWith("/recipes/") ? recipes.length : Math.min(4, recipes.length);
    assert.equal(data.itemListElement.length, expected);
    data.itemListElement.forEach((item, index) => {
      assert.equal(item.position, index + 1);
      assert.ok(urls.has(item.url));
    });
    continue;
  }
  assert.equal(data["@type"], "Recipe");
  const source = recipes.find(r => pathname.endsWith("/recipes/" + r.slug + "/"));
  assert.equal(data.recipeIngredient.length, source.ingredients.length);
  assert.equal(data.recipeInstructions.length, source.steps.length);
  assert.equal(data.aggregateRating, undefined);
  assert.equal(data.image.length, 3);
  for (const [index, image] of data.image.entries()) {
    const { width, height } = await sharp("dist" + new URL(image).pathname).metadata();
    assert.equal(width, 1200);
    assert.equal(height, [1200, 900, 675][index]);
  }
}
console.log(`Verified search metadata for ${urls.size} sitemap pages.`);
