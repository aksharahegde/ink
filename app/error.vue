<template>
  <UApp>
    <div
      class="min-h-screen flex flex-col"
      style="background-color: var(--ink-bg); color: var(--ink-text);"
    >
      <Navbar />
      <main
        class="flex-1 w-full max-w-5xl mx-auto px-4 py-16 grid items-center gap-12 md:grid-cols-[2fr_3fr]"
      >
        <div>
          <h1 class="font-serif font-bold">
            <span class="block text-8xl lining-nums leading-none">{{ error.statusCode }}.</span>
            <span class="block mt-2 text-5xl font-medium">{{ isNotFound ? "Oops..." : "Oh no..." }}</span>
          </h1>
          <p class="mt-5 font-meta leading-relaxed" style="color: var(--ink-muted);">
            <template v-if="isNotFound">
              This story is missing.<br>
              The page you’re looking for couldn’t be found.
            </template>
            <template v-else>
              Our stories are tangled.<br>
              Something went wrong while loading this page. Please try again.
            </template>
          </p>
          <NuxtLink
            v-if="isNotFound"
            to="/stories"
            class="mt-5 min-h-12 inline-flex items-center gap-3 font-meta font-medium transition-opacity hover:opacity-70"
          >
            <span aria-hidden="true">←</span>
            <span class="border-b-2 border-current pb-1">Explore stories</span>
          </NuxtLink>
          <!-- An empty href reloads the current page, even if scripts failed to load. -->
          <a
            v-else
            href=""
            class="mt-5 min-h-12 inline-flex items-center gap-3 font-meta font-medium transition-opacity hover:opacity-70"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
            </svg>
            <span class="border-b-2 border-current pb-1">Try again</span>
          </a>
        </div>
        <div class="illustration" :class="{ 'illustration-500': !isNotFound }" aria-hidden="true" />
      </main>
      <Footer />
    </div>
  </UApp>
</template>

<script setup lang="ts">
import type { NuxtError } from "#app";

const props = defineProps<{ error: NuxtError }>();
const isNotFound = computed(() => props.error.statusCode === 404);

useHead({
  title: () => (isNotFound.value ? "Page not found" : "Something went wrong"),
  htmlAttrs: { lang: "en" },
  bodyAttrs: { class: "antialiased" },
});
</script>

<style scoped>
/* A mask, not an <img>, so the line art follows the text colour in dark mode. */
.illustration {
  aspect-ratio: 1768 / 992;
  background-color: currentColor;
  mask: url("/404.svg") center / contain no-repeat;
}

.illustration-500 {
  aspect-ratio: 1828 / 1072;
  mask-image: url("/500.svg");
}
</style>
