import sharp from "sharp";
import { recipes } from "../../recipes";
import { crops } from "../../images";

export function getStaticPaths() {
  return recipes.flatMap(({ slug }) =>
    Object.entries(crops).map(([ratio, height]) => ({
      params: { name: slug + "-" + ratio },
      props: { slug, height },
    })),
  );
}

export async function GET({ props }: { props: { slug: string; height: number } }) {
  const image = await sharp(`public/${props.slug}.webp`)
    .resize(1200, props.height)
    .webp({ quality: 87 })
    .toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp" },
  });
}
