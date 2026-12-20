import sharp from "sharp";
import { recipes } from "../../recipes";

export function getStaticPaths() {
  return recipes.map(({ slug }) => ({ params: { slug } }));
}

export async function GET({ params }: { params: { slug: string } }) {
  const image = await sharp(`public/${params.slug}.webp`)
    .resize(1200, 630)
    .jpeg({ quality: 87 })
    .toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/jpeg" },
  });
}
