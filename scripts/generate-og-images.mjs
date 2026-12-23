#!/usr/bin/env node
// Build a reading-size WebP of every story image
// (public/reading/stories/<path>.webp, extension appended), plus two images from
// each story's cover: a small WebP for story lists
// (public/thumbs/<slug>.webp) and a 1200x630 social card
// (public/og/stories/<slug>.jpg).
// Covers are mostly portrait, and link previews crop to ~1.91:1, so the
// whole cover is centred over a blurred, darkened copy of itself instead.

import { mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const storiesDir = join(root, "content/stories");
const outDir = join(root, "public/og/stories");
const thumbsDir = join(root, "public/thumbs");
const readingDir = join(root, "public/reading/stories");
const WIDTH = 1200;
const HEIGHT = 630;
const PADDING = 30;
// 2x the largest slot, the 120x184 bookshelf cover. Bump if a slot grows.
const THUMB = { width: 256, height: 384, fit: "outside", withoutEnlargement: true };

// 2x the 680px reading column.
const READING = { width: 1360, withoutEnlargement: true };

const isFresh = (target, source) => {
  try {
    return statSync(target).mtimeMs >= statSync(source).mtimeMs;
  } catch {
    return false; // Target missing: generate it.
  }
};

mkdirSync(outDir, { recursive: true });
mkdirSync(thumbsDir, { recursive: true });

const imagesDir = join(root, "public/stories");
for (const image of readdirSync(imagesDir, { recursive: true }).filter((f) => /\.(png|jpe?g)$/i.test(f))) {
  const source = join(imagesDir, image);
  const target = join(readingDir, `${image}.webp`);
  if (isFresh(target, source)) continue;
  mkdirSync(dirname(target), { recursive: true });
  await sharp(source).resize(READING).webp({ quality: 75 }).toFile(target);
  console.log(`reading: ${image}`);
}

for (const file of readdirSync(storiesDir).filter((f) => f.endsWith(".md"))) {
  const slug = file.replace(/\.md$/, "");
  const frontmatter = readFileSync(join(storiesDir, file), "utf8").split(/^---$/m)[1] ?? "";
  const cover = frontmatter.match(/^cover:\s*(\S+)/m)?.[1];
  if (!cover) continue;

  const source = join(root, "public", cover);

  const thumb = join(thumbsDir, `${slug}.webp`);
  if (!isFresh(thumb, source)) {
    await sharp(source).resize(THUMB).webp({ quality: 75 }).toFile(thumb);
    console.log(`thumb: ${slug}`);
  }

  const target = join(outDir, `${slug}.jpg`);
  if (isFresh(target, source)) continue;

  const background = await sharp(source)
    .resize(WIDTH, HEIGHT, { fit: "cover" })
    .blur(40)
    .modulate({ brightness: 0.55 })
    .toBuffer();
  const foreground = await sharp(source)
    .resize(WIDTH - PADDING * 2, HEIGHT - PADDING * 2, { fit: "inside" })
    .toBuffer();

  await sharp(background)
    .composite([{ input: foreground, gravity: "centre" }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(target);
  console.log(`og: ${slug}`);
}
