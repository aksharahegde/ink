// WebP copies come from scripts/generate-og-images.mjs. Anything it doesn't
// convert (external URLs, other formats) passes through unchanged.
export const readingImage = (src: string) =>
  /^\/stories\/.+\.(png|jpe?g)$/i.test(src) ? `/reading${src}.webp` : src;
