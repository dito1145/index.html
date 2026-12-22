// Full offline play. Everything the game needs is cached when this installs.
// Change VERSION with every release: a new version gets a new cache and the old one is removed.
// test/ui.mjs fails if FILES and the folder disagree.
const VERSION = "2026-12-22.5";
const CACHE = "sundered-oath-" + VERSION;

const FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./js/art.js",
  "./js/audio.js",
  "./js/dice.js",
  "./js/engine.js",
  "./js/platform.js",
  "./js/rng.js",
  "./js/store.js",
  "./js/data/abilities.js",
  "./js/data/classes.js",
  "./js/data/enemies.js",
  "./js/data/items.js",
  "./js/data/map.js",
  "./js/data/origins.js",
  "./js/data/species.js",
  "./js/data/world.js",
  "./js/dm/fallback.js",
  "./js/dm/prompts.js",
  "./js/dm/swarm.js",
  "./js/dm/transport.js",
  "./js/engine/combat.js",
  "./js/engine/core.js",
  "./js/engine/data.js",
  "./js/engine/dm.js",
  "./js/engine/hero.js",
  "./js/engine/index.js",
  "./js/engine/story.js",
  "./js/engine/util.js",
  "./js/story/cinder.js",
  "./js/story/drowned.js",
  "./js/story/finale.js",
  "./js/story/hollow.js",
  "./js/story/hub.js",
  "./js/story/index.js",
  "./js/ui/bones.js",
  "./js/ui/combat.js",
  "./js/ui/core.js",
  "./js/ui/create.js",
  "./js/ui/die3d.js",
  "./js/ui/dmlink.js",
  "./js/ui/dom.js",
  "./js/ui/drawer.js",
  "./js/ui/endings.js",
  "./js/ui/feed.js",
  "./js/ui/glyphs.js",
  "./js/ui/hud.js",
  "./js/ui/info.js",
  "./js/ui/level.js",
  "./js/ui/main.js",
  "./js/ui/map.js",
  "./js/ui/roll.js",
  "./js/ui/settings.js",
  "./js/ui/story.js",
  "./js/ui/title.js",
  "./js/ui/voice.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: "reload" skips the HTTP cache, so one version is never a mix of two.
    await cache.addAll(FILES.map((path) => new Request(path, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith("sundered-oath-") && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode === "navigate") return (await cache.match("./index.html")) || Response.error();
      throw error;
    }
  })());
});
