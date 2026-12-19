'use strict';

const home = new URL(self.registration.scope);
const index = new URL('index.html', home);
const offline = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#070b14"><title>دروس الشيخ</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070b14;color:#f7e9bd;font:1rem system-ui;padding:1.2rem;box-sizing:border-box}main{text-align:center;max-width:26rem}a{color:#f4cf67}</style><main><h1>لا يوجد اتصال بالإنترنت</h1><p>اتصل بالإنترنت لفتح التطبيق والوصول إلى الدروس.</p><a href="./">إعادة المحاولة</a></main></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== home.origin || (url.pathname !== home.pathname && url.pathname !== index.pathname)) return;
  event.respondWith(fetch(request).catch(() => new Response(offline, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  })));
});
