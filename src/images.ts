export const crops = { "1x1": 1200, "4x3": 900, "16x9": 675 };
export const imagePath = (slug: string, ratio: string) =>
  `/food/${slug}-${ratio}.webp`;
