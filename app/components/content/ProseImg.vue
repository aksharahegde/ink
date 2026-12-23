<template>
  <img
    loading="lazy"
    :src="readingImage(src)"
    :alt="resolvedAlt"
    class="max-w-full h-auto"
  >
</template>

<script setup lang="ts">
// Keep loading before :src in the template: Vue sets attributes in order, and
// setting src first starts an eager fetch.
const props = defineProps<{
  src: string;
  alt?: string;
}>();

const resolvedAlt = computed(() => {
  const trimmed = props.alt?.trim();
  if (trimmed) return trimmed;

  const filename = props.src.split("/").pop()?.replace(/\.[^.]+$/, "") ?? "";
  const readable = filename.replace(/[-_]+/g, " ").trim();
  return readable || "Story illustration";
});
</script>
