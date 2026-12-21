import comments from "../server/comments.mjs";
// Vercel's Node builder emits src/recipes.ts as src/recipes.js.
import { recipes } from "../src/recipes.js";

export default function handler(req, res) {
  return comments(req, res, recipes);
}
