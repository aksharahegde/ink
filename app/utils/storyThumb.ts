type ThumbStory = {
  slug?: string;
  cover?: string;
  meta?: { slug?: string; cover?: string };
};

// Files come from scripts/generate-og-images.mjs, one per story with a cover.
export const storyThumb = (story: ThumbStory) =>
  story.meta?.cover ?? story.cover
    ? `/thumbs/${story.meta?.slug ?? story.slug}.webp`
    : "";
