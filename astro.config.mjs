import { existsSync } from "node:fs";
import { defineConfig } from "astro/config";

// Vercel serves /api in production. Run the same handler for local checks.
function recipeMiddleware(server) {
  if (existsSync(".env.ratings.local")) process.loadEnvFile(".env.ratings.local");
  for (const name of ["ratings", "comments"]) {
    server.middlewares.use("/api/" + name, async (req, res) => {
      const { default: handler } = await import(`./server/${name}.mjs`);
      const { recipes } = await import("./src/recipes.ts");
      await handler(req, res, recipes);
    });
  }
}

export default defineConfig({
  site: "https://stirringthingsup.com",
  devToolbar: { enabled: false },
  vite: {
    plugins: [{
      name: "local-recipes",
      configureServer: recipeMiddleware,
    }],
  },
});
