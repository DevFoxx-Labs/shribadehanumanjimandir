/*
 * The portal's service worker. Two jobs, each switched on by the devotee:
 *  1. Aarti reminders (Plan H3–H4): show a push notice; a click opens a same-origin page only.
 *  2. Offline path texts (Plan I PWA): only after "save for offline" creates the rd-offline-v1
 *     cache. Until then every request goes straight to the network, untouched.
 * What may be cached: the path library and path texts (public, no personal data), the offline
 * page and Next's fingerprinted static files. Never account, basket, money, admin, API or live
 * pages, never anything but GET, never another origin. Listed in the Cookie Policy.
 */
const OFFLINE = "rd-offline-v1";
const OFFLINE_PAGE = "/offline";
const PATH_PAGE = /^\/(en\/)?path(\/[a-z0-9-]+)?\/?$/;
const STATIC = /^\/_next\/static\//;
const NEVER = /^\/(en\/)?(khata|tokri|admin|api|daan|prasad|seva|live|ram-naam)(\/|$)/;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      // Drop any cache this worker doesn't own (older versions).
      for (const name of await caches.keys()) if (name !== OFFLINE) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);

/* ---------- Offline path texts ---------- */

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || NEVER.test(url.pathname)) return;
  const nav = req.mode === "navigate";
  const isStatic = STATIC.test(url.pathname);
  if (!nav && !isStatic) return;
  event.respondWith(answer(req, url, nav, isStatic));
});

async function answer(req, url, nav, isStatic) {
  if (!(await caches.has(OFFLINE))) return fetch(req);
  const cache = await caches.open(OFFLINE);
  if (isStatic) {
    const hit = await cache.match(url.pathname);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.type === "basic") cache.put(url.pathname, res.clone());
    return res;
  }
  const isPath = PATH_PAGE.test(url.pathname);
  try {
    // Network first: a devotee online always gets the current text.
    const res = await fetch(req);
    if (isPath && res.ok && res.type === "basic") cache.put(url.pathname, res.clone());
    return res;
  } catch {
    if (nav) {
      const saved = isPath ? await cache.match(url.pathname) : undefined;
      return saved ?? (await cache.match(OFFLINE_PAGE)) ?? Response.error();
    }
    return Response.error();
  }
}

/** Saves the given path pages + the offline page, and the static files they reference. */
async function save(paths) {
  const list = (Array.isArray(paths) ? paths : []).filter((p) => typeof p === "string" && (PATH_PAGE.test(p) || p === OFFLINE_PAGE)).slice(0, 60);
  const cache = await caches.open(OFFLINE);
  const assets = new Set();
  let saved = 0;
  for (const p of list) {
    try {
      const res = await fetch(p, { credentials: "omit", cache: "no-cache" });
      if (!res.ok || res.type !== "basic") continue;
      const html = await res.clone().text();
      for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\<>]+/g)) assets.add(m[0]);
      await cache.put(p, res);
      saved++;
    } catch {
      /* offline or failed: the rest still saves */
    }
  }
  // Fonts are referenced from the CSS, not the HTML.
  for (const css of [...assets].filter((a) => a.endsWith(".css"))) {
    try {
      const res = await fetch(css);
      const text = await res.clone().text();
      for (const m of text.matchAll(/\/_next\/static\/media\/[^"'\s)\\]+/g)) assets.add(m[0]);
      if (res.ok) await cache.put(css, res);
    } catch {
      /* skip */
    }
  }
  for (const a of [...assets].slice(0, 400)) {
    try {
      if (await cache.match(a)) continue;
      const res = await fetch(a);
      if (res.ok && res.type === "basic") await cache.put(a, res);
    } catch {
      /* skip */
    }
  }
  return { saved, total: list.length };
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (event.origin && event.origin !== self.location.origin) return;
  if (data.type === "offline-save") {
    event.waitUntil(save(data.paths).then((r) => event.source && event.source.postMessage({ type: "offline-saved", ...r })));
  } else if (data.type === "offline-clear") {
    event.waitUntil(caches.delete(OFFLINE).then(() => event.source && event.source.postMessage({ type: "offline-cleared" })));
  }
});

/* ---------- Aarti reminders (push) ---------- */

function sameOrigin(raw) {
  try {
    const u = new URL(raw, self.location.origin);
    return u.origin === self.location.origin ? u.href : self.location.origin + "/";
  } catch {
    return self.location.origin + "/";
  }
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" ? data.title.slice(0, 120) : "";
  if (!title) return;
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body.slice(0, 300) : "",
      tag: typeof data.tag === "string" ? data.tag.slice(0, 100) : undefined,
      icon: "/pwa-icon-192.png",
      lang: data.lang === "en" ? "en" : "hi",
      data: { url: sameOrigin(typeof data.url === "string" ? data.url : "/") },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = sameOrigin(event.notification.data && event.notification.data.url);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if (c.url === url && "focus" in c) return c.focus();
      return self.clients.openWindow(url);
    }),
  );
});
