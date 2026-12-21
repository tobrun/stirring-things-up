import type { APIRoute } from "astro";
import { locales, prefix } from "../i18n";
import { recipes } from "../recipes";

export const GET: APIRoute = ({ site }) => {
  const paths = ["/", "/recipes/", "/about/", "/privacy/", ...recipes.map(r => "/recipes/" + r.slug + "/")];
  const urls = locales.flatMap(lang => paths.map(path =>
    `<url><loc>${new URL(prefix(lang) + path, site)}</loc></url>`
  ));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`, { headers: { "Content-Type": "application/xml" } });
};
