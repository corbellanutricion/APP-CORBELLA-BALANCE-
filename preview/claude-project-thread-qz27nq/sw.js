// Service Worker de Corbella Balance.
// Hace dos cosas: (1) maneja las notificaciones push, y (2) guarda una copia de la app
// en el propio teléfono para que ABRA rápido y funcione aunque no haya señal.
//
// Estrategia: "primero lo guardado" -- SIEMPRE abre al instante con la copia que ya
// tiene guardada (sin esperar nada de la red), y de paso, en segundo plano, baja la
// versión más reciente para la PRÓXIMA vez que se abra. Esto significa que, justo
// después de subir un cambio nuevo, la primera apertura de cada persona puede mostrar
// la versión de "hace un momento" en vez de la última al segundo -- pero a cambio,
// abrir la app siempre es instantáneo, sin importar qué tan grande crezca el archivo
// ni qué tan buena o mala sea la señal en ese momento.
// IMPORTANTE: cada vez que se suba un arreglo que deba llegar a TODOS los celulares, hay que subir
// este número (v6 -> v7...). Los navegadores solo "se enteran" de que hay versión nueva cuando este
// archivo cambia; si no cambia, la gente sigue con la copia guardada hasta reabrir la app dos veces.
const CACHE_NAME = 'corbella-balance-pv-claude-project-thread-qz27nq';
// Los módulos de admin (bundle/dist/panel_admin_*.js) quedan fuera a propósito: la
// mayoría de las aperturas son de pacientes que nunca los usan (ver isPatientHint en
// index.html) -- se guardan solos la primera vez que un coach realmente los carga.
const PRECACHE_URLS = [
  './', './index.html', './supabase.js', './manifest.json',
  './corbella-icon-192.png', './corbella-icon-512.png',
  './bundle/vendor/react.production.min.js', './bundle/vendor/react-dom.production.min.js',
  './bundle/dist/store_legacy.js', './bundle/dist/ui_compartida.js',
  './bundle/dist/app_cliente.js', './bundle/dist/login_enrutamiento.js',
  './bundle/fonts/dm-sans-latin-ext.woff2', './bundle/fonts/dm-sans-latin.woff2',
];

// Sin alguno de estos la app no abre. Iconos y letras pueden faltar sin problema.
const OPTIONAL = /manifest\.json$|\.png$|\.woff2$/;

// Baja un archivo COMPLETO antes de devolverlo: fetch() avisa "ok" en cuanto llega el
// encabezado, y con mala señal el resto se puede cortar a la mitad.
// { cache: 'no-cache' } siempre le pregunta al servidor si cambió (GitHub Pages manda
// max-age=600), pero si no cambió no lo vuelve a bajar: ahorra datos del paciente.
async function download(url) {
  const resp = await fetch(new Request(url, { cache: 'no-cache' }));
  if (!resp.ok) throw new Error(url + ' ' + resp.status);
  const type = resp.headers.get('Content-Type');
  return new Response(await resp.blob(), type ? { headers: { 'Content-Type': type } } : {});
}

// Guarda la app TODA o NADA: mezclar archivos de dos versiones, o quedarse con la mitad,
// hacía que después no abriera.
async function saveComplete() {
  const files = await Promise.all(PRECACHE_URLS.map(url =>
    download(url).catch(err => { if (OPTIONAL.test(url)) return null; throw err; })
  ));
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(files.map((f, i) => f && cache.put(PRECACHE_URLS[i], f)));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    if (self.registration.active) {
      // Ya hay una versión funcionando en este celular: si la nueva no baja completa, la
      // instalación falla, se conserva la anterior y el navegador lo intenta otra vez después.
      await saveComplete();
    } else {
      // Primera vez: no hay nada que perder, se guarda lo que se alcance a bajar.
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(PRECACHE_URLS.map(async url => cache.put(url, await download(url))));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return; // los guardados (POST a Supabase) siguen su curso normal, no se tocan aquí
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // llamadas a Supabase van directo a la red, tal cual

  // Al abrir la app, de paso se revisa en segundo plano si hay archivos más nuevos para la
  // PRÓXIMA vez. Si alguno no llega, no se cambia ninguno.
  if (req.mode === 'navigate') event.waitUntil(saveComplete().catch(() => {}));

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: true });
    // Si ya hay copia guardada, respondemos con ella AL INSTANTE, sin esperar a la red.
    if (cached) return cached;

    // No hay copia (primera vez, fotos, panel de coach): se pide a la red y se guarda.
    try {
      const resp = await fetch(req, { cache: 'reload' });
      if (resp.ok) {
        const copy = resp.clone(); // antes de entregarla: después ya no se puede copiar
        event.waitUntil(cache.put(req, copy).catch(() => {}));
      }
      return resp;
    } catch (e) {}
    if (req.mode === 'navigate') {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }
    return new Response(
      'Sin conexión y sin copia guardada todavía. Intenta de nuevo con mejor señal.',
      { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  })());
});


self.addEventListener('push', event => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'Corbella Balance', body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'Corbella Balance';
  const options = {
    body: data.body || '',
    icon: data.icon || '/icon-192.png',
    badge: data.badge || '/icon-192.png',
    data: { url: data.url || '/' },
    tag: data.tag || undefined, // mismo tag = agrupa/reemplaza notificaciones repetidas (ej. varios mensajes seguidos)
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Al hacer clic en la notificación: si ya hay una pestaña abierta de la app, la enfoca;
// si no, abre una nueva en la URL indicada (ej. directo al chat o al plan actualizado).
self.addEventListener('notificationclick', event => {
  event.notification.close();
  // La URL que manda el backend es "app-relativa" (ej. '/' = home de la app),
  // pero la app vive en un subpath (GitHub Pages). Una ruta que empieza con "/"
  // se resuelve contra el ORIGEN, no contra el subpath -> por eso hacía 404
  // ("no hay sitio de GitHub Pages aquí"). Se le quita el "/" inicial para
  // que se resuelva relativa al scope real del service worker.
  const rawUrl = (event.notification.data && event.notification.data.url) || '/';
  // Un aviso siempre abre la app: si trae una dirección de otro lado, o mal escrita, se abre el inicio.
  const inicio = self.registration.scope;
  let targetUrl = inicio;
  try { targetUrl = new URL(rawUrl.replace(/^\/+/, ''), inicio).href; } catch (e) {}
  if (!targetUrl.startsWith(inicio)) targetUrl = inicio;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
