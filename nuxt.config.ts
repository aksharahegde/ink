// https://nuxt.com/docs/api/configuration/nuxt-config
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const currentDir = dirname(fileURLToPath(import.meta.url));

const storyRoutes = readdirSync(join(currentDir, "content/stories/summary"))
  .filter((file) => file.endsWith(".md"))
  .map((file) => `/stories/${file.replace(/\.md$/, "")}`);

const llmRoutes = [
  "/llms.txt",
  "/llms-full.txt",
  "/index.md",
  "/about.md",
  "/stories.md",
  ...storyRoutes.map((route) => `${route}.md`),
];

const storySitemapUrls = storyRoutes.map((loc) => ({
  loc,
  changefreq: "monthly" as const,
  priority: 0.8,
}));

const siteUrl = process.env.BASE_URL || "https://ink.akshara.dev";

// Not immutable: these filenames stay the same when an image is replaced.
// Fresh for a day, then served from cache while the browser checks for updates.
const webpCacheControl = "public, max-age=86400, stale-while-revalidate=2592000";

export default defineNuxtConfig({
  compatibilityDate: "2024-11-01",
  devtools: { enabled: true },
  nitro: {
    preset: "cloudflare_pages",
    // /_nuxt/* holds scripts kept from builds before the move to /_ink/.
    // Serve WebP images as static files. Nitro lists assets one by one and Pages caps
    // the list at 100 rules, so without the wildcard most would hit the Worker.
    cloudflare: {
      pages: { routes: { exclude: ["/thumbs/*", "/reading/*", "/_nuxt/*"] } },
      // Nuxt Content queries this at runtime for pages that aren't prerendered. It has to
      // be set here: the wrangler.json Nitro generates replaces the dashboard's bindings.
      wrangler: {
        d1_databases: [
          {
            binding: "DB",
            database_name: "hegdeheartbeats",
            database_id: "3fc6f2a6-dfd7-4020-bab5-4396c051bce0",
          },
        ],
      },
    },
    experimental: {
      websocket: true,
    },
  },
  css: [
    join(currentDir, "app/assets/css/main.css"),
    join(currentDir, "app/assets/css/transitions.css"),
    join(currentDir, "app/assets/css/reading.css"),
  ],
  modules: [
    "@nuxtjs/seo",
    "@nuxt/ui",
    "@nuxt/content",
    "@nuxt/fonts",
    "@nuxthub/core",
    "@nuxt/image",
    "./modules/llm-content",
  ],
  fonts: {
    families: [
      { name: "Playfair Display", provider: "google", global: true },
      { name: "Libre Baskerville", provider: "google", global: true },
      { name: "Inter", provider: "google" },
      {
        // Not Noto Serif Kannada: it swallows the space after a word-final
        // virama (ಫಾರೆಸ್ಟ್ ರೆಸ್ಟ್ renders as one word). Listed first in the CSS
        // stacks; the kannada subset's unicode-range leaves Latin to the next
        // font. No metric fallbacks: those local() aliases cover every
        // codepoint and would shadow the Latin fonts and the web font itself.
        name: "Tiro Kannada",
        provider: "google",
        global: true,
        subsets: ["kannada"],
        weights: [400],
        styles: ["normal"],
        fallbacks: [],
      },
    ],
    defaults: {
      weights: [400, 500, 600, 700],
      styles: ["normal", "italic"],
      subsets: ["latin"],
    },
  },
  content: {
    build: {
      markdown: {
        // Stories have no highlighted code. Leaving it on adds a <style> that
        // nuxt-seo-utils minifies in prerendered HTML, breaking hydration.
        highlight: false,
      },
    },
  },
  hub: {
    database: true,
  },
  routeRules: {
    "/": { prerender: true },
    "/about": { prerender: true },
    "/stories": { prerender: true },
    "/ws/**": { prerender: false },
    "/thumbs/**": { headers: { "cache-control": webpCacheControl } },
    "/reading/**": { headers: { "cache-control": webpCacheControl } },
    "/llms.txt": { prerender: true },
    "/llms-full.txt": { prerender: true },
    "/index.md": { prerender: true },
    "/about.md": { prerender: true },
    "/stories.md": { prerender: true },
    "/stories/**/*.md": { prerender: true },
  },
  app: {
    // Some browsers cached the home page's HTML under the old /_nuxt/ script
    // URLs for a year (see /404.html below). A new folder bypasses those copies.
    buildAssetsDir: "/_ink/",
    head: {
      htmlAttrs: {
        lang: "en",
      },
      link: [{ rel: "icon", href: "/icon.png" }],
    },
    pageTransition: {
      name: 'view-transition',
      mode: 'out-in', 
      onBeforeLeave: () => {
        if (!document.startViewTransition) return
        document.startViewTransition(() => {
          const elements = document.querySelectorAll('.view-transition')
          elements.forEach(el => {
            if (el instanceof HTMLElement) {
              el.style.opacity = '0'
              el.style.transform = 'translateY(20px)'
            }
          })
        })
      },
      onEnter(el: HTMLElement, done: () => void) {
        if (!document.startViewTransition) {
          el.style.opacity = '1'
          el.style.transform = 'translateY(0)'
          done()
          return
        }
        document.startViewTransition(() => {
          el.style.opacity = '1'
          el.style.transform = 'translateY(0)'
          done()
        })
      },
      onLeave(el: HTMLElement, done: () => void) {
        if (!document.startViewTransition) {
          el.style.opacity = '0'
          el.style.transform = 'translateY(-20px)'
          done()
          return
        }
        document.startViewTransition(() => {
          el.style.opacity = '0'
          el.style.transform = 'translateY(-20px)'
          done()
        })
      },
    },
  },
  colorMode: {
    preference: "light",
  },
  site: {
    url: siteUrl,
    name: process.env.SITE_NAME || "Ink",
    description: `A collection of short stories from the heart by ${process.env.OWNER_NAME || "Akshara Hegde"}`,
    defaultLocale: "en",
  },
  sitemap: {
    urls: storySitemapUrls,
  },
  hooks: {
    "nitro:config"(nitroConfig) {
      nitroConfig.prerender = nitroConfig.prerender || {};
      const existing = nitroConfig.prerender.routes || [];
      // Without a 404.html, Pages answers missing files with the home page and a
      // 200. For scripts that HTML is then cached for a year as if it were the JS.
      nitroConfig.prerender.routes = [...new Set([...existing, "/404.html", ...storyRoutes, ...llmRoutes])];
    },
  },
  robots: {
    disallow: ["/api/", "/__og-image__"],
  },
  ogImage: {
    enabled: false,
  },
  linkChecker: {
    enabled: false,
  },
  schemaOrg: {
    identity: {
      type: "Organization",
      name: process.env.SITE_NAME || "Ink",
      url: siteUrl,
      logo: `${siteUrl}/icon.png`,
    },
  },
  runtimeConfig: {
    public: {
      baseURL: siteUrl,
      siteName: process.env.SITE_NAME || "Ink",
      ownerName: process.env.OWNER_NAME || "Akshara Hegde",
      twitter: process.env.TWITTER || "akshara_dev",
    },
  },
});
