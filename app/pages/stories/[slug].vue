<template>
  <div
    class="view-transition"
    :class="isBookMode ? 'book-focus-page' : 'pb-20'"
  >
    <ReadingProgressBar v-if="!isBookMode" />

    <!-- Story header -->
    <header v-if="!isBookMode" class="max-w-[680px] mx-auto px-4 pt-12 md:pt-20">
      <!-- Top rule -->
      <hr class="ink-rule mb-8" />

      <!-- Title block -->
      <div class="text-center">
        <h1
          class="font-serif text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1]"
          style="color: var(--ink-text);"
        >
          {{ story?.title }}
        </h1>
        <p
          v-if="story?.description"
          class="mt-4 text-lg md:text-xl italic"
          style="color: var(--ink-muted);"
        >
          {{ story.description }}
        </p>

        <!-- Meta -->
        <div
          class="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm font-meta"
          style="color: var(--ink-muted);"
        >
          <span>By <strong style="color: var(--ink-text);">{{ storyAuthor }}</strong></span>
          <span v-if="publishDate">&bull; {{ publishDate }}</span>
          <span v-if="readingTimeDisplay">&bull; {{ readingTimeDisplay }}</span>
        </div>
      </div>

      <!-- Bottom rule -->
      <hr class="ink-rule mt-8" />
    </header>

    <!-- Cover image -->
    <div v-if="coverImage && !isBookMode" class="max-w-3xl mx-auto px-4 mt-10">
      <div class="flex justify-center">
        <img
          :src="readingImage(coverImage)"
          :alt="story?.title ?? 'Story cover'"
          class="max-w-full max-h-[80vh] w-auto h-auto"
          loading="eager"
          fetchpriority="high"
          style="filter: sepia(0.05) contrast(1.02);"
        />
      </div>
    </div>

    <!-- Story content -->
    <div
      :class="isBookMode ? 'book-focus-content' : 'max-w-[680px] mx-auto px-4 pt-10 md:pt-14'"
    >
      <StoryReader
        v-if="story"
        :story="story"
        :font-level="fontLevel"
      />
    </div>

    <!-- Reading toolbar -->
    <ReadingToolbar
      v-if="story && !isBookMode"
      :share-title="story.title ?? ''"
      :share-url="shareUrl"
    />

    <!-- Recommendations -->
    <div v-if="story && !isBookMode" class="max-w-[680px] mx-auto px-4">
      <StoryRecommendations
        :current-slug="(story.meta?.slug ?? story.slug ?? route.params.slug) as string"
        :stories="allSummaries"
      />
    </div>

    <!-- Not found -->
    <div v-if="!story" class="max-w-[680px] mx-auto px-4 py-16 text-center" style="color: var(--ink-muted);">
      Story not found
    </div>
  </div>
</template>

<script setup lang="ts">
import StoryReader from "~/components/reading/StoryReader.vue";
import { useReadingFontSize } from "~/composables/useReadingFontSize";

const route = useRoute();
const config = useRuntimeConfig();

const { level: fontLevel } = useReadingFontSize();
const { mode } = useReadingMode();
const isBookMode = computed(() => mode.value === "book");

const shareUrl = computed(() => {
  const base = config.public.baseURL ?? "";
  const path = route.fullPath.startsWith("/") ? route.fullPath : `/${route.fullPath}`;
  return base ? `${base.replace(/\/$/, "")}${path}` : (typeof window !== "undefined" ? window.location.href : path);
});

const { data: story, error: storyError } = await useAsyncData(
  `story-${route.params.slug}`,
  () =>
    queryCollection("stories")
      .path(route.path as string)
      .first()
);

// A failed query is not a missing story, so only an empty result is a 404.
if (!story.value && !storyError.value) {
  throw createError({ statusCode: 404, statusMessage: "Story not found", fatal: true });
}

const { data: allSummaries } = await useAsyncData("summary-all", () =>
  queryCollection("summary").all()
);

const storyAuthor = computed(() => {
  const a = (story.value as { author?: string; meta?: { author?: string } })?.author
    ?? (story.value as { meta?: { author?: string } })?.meta?.author;
  return a ?? config.public.ownerName ?? "Akshara Hegde";
});

const coverImage = computed(() => {
  const c = story.value?.cover ?? story.value?.meta?.cover ?? undefined;
  if (!c) return undefined;
  return c.startsWith("/") ? c : `/${c}`;
});

const publishDate = computed(() => {
  const d = (story.value as { date?: string; meta?: { date?: string } })?.date
    ?? (story.value as { meta?: { date?: string } })?.meta?.date;
  if (!d) return undefined;
  const date = new Date(d);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
});

const readingTimeDisplay = computed(() => {
  const rt = story.value?.readingTime ?? story.value?.meta?.readingTime;
  if (rt) return typeof rt === "number" ? `${rt} min read` : rt;
  const body = story.value?.body;
  if (body && typeof body === "object" && "children" in body) {
    const text = extractText((body as { children?: unknown[] }).children);
    const words = text.split(/\s+/).filter(Boolean).length;
    const min = Math.max(1, Math.round(words / 200));
    return `${min} min read`;
  }
  return undefined;
});

function extractText(node: unknown): string {
  if (!node) return "";
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (typeof node === "object" && node !== null && "children" in node) {
    return extractText((node as { children: unknown }).children);
  }
  if (typeof node === "object" && node !== null && "value" in node) {
    return String((node as { value: unknown }).value ?? "");
  }
  return "";
}

const base = (config.public.baseURL ?? "").replace(/\/$/, "");
const ogCoverImageUrl = computed(() => {
  const c = coverImage.value;
  if (!c || !base) return undefined;
  return c.startsWith("http") ? c : `${base}${c.startsWith("/") ? c : `/${c}`}`;
});

const storyPageTitle = computed(() =>
  story.value && storyAuthor.value
    ? `${story.value.title ?? "Story"} - by ${storyAuthor.value}`
    : undefined
);

const storyDescription = computed(
  () => story.value?.seo?.description ?? story.value?.description
);

const publishDateIso = computed(() => {
  const d = (story.value as { date?: string; meta?: { date?: string } })?.date
    ?? (story.value as { meta?: { date?: string } })?.meta?.date;
  return d ?? undefined;
});

const defaultOgImage = base ? `${base}/og.png` : undefined;

// 1200x630 social card built from the cover by scripts/generate-og-images.mjs;
// raw covers are mostly portrait and get cropped badly in link previews.
const storyOgImage = computed(() =>
  coverImage.value && base ? `${base}/og/stories/${route.params.slug}.jpg` : defaultOgImage
);

useSeoMeta({
  title: storyPageTitle,
  description: storyDescription,
  ogType: "article",
  ogTitle: storyPageTitle,
  ogDescription: storyDescription,
  ogUrl: shareUrl,
  ogImage: storyOgImage,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: () => story.value?.title,
  twitterTitle: storyPageTitle,
  twitterDescription: storyDescription,
  twitterImage: storyOgImage,
  twitterImageAlt: () => story.value?.title,
  articleAuthor: () => (storyAuthor.value ? [storyAuthor.value] : undefined),
  articlePublishedTime: publishDateIso,
});

if (story.value && base) {
  useSchemaOrg([
    defineArticle({
      headline: story.value.title,
      description: storyDescription.value,
      author: { name: storyAuthor.value },
      image: ogCoverImageUrl.value,
      datePublished: publishDateIso.value,
    }),
    defineBreadcrumb({
      itemListElement: [
        { name: "Home", item: base },
        { name: "Stories", item: `${base}/stories` },
        { name: story.value.title ?? "Story", item: shareUrl.value },
      ],
    }),
  ]);
}
</script>
