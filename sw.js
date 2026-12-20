'use strict';
const home=new URL(self.registration.scope),index=new URL('index.html',home);
const cacheName='abuhani-selected-text-v1';
const packs={articles:['articles.json'],usul:['transcripts/usul.json','transcripts/usul-refs.json']};
const allowed=new Set(Object.values(packs).flat());
const absolute=path=>new URL(path,home).href;
const packKey=group=>absolute(`__selected-text__/${group}`);
const shellKey=absolute('index.html');
const fallback=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#070b14"><title>دروس الشيخ</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070b14;color:#f7e9bd;font:1rem system-ui;padding:1.2rem;box-sizing:border-box}main{text-align:center;max-width:26rem}a{color:#f4cf67}</style><main><h1>لا يوجد اتصال بالإنترنت</h1><p>أعد الاتصال، ثم اختر صفحات نصيّة لحفظها على هذا الجهاز والعودة إليها دون اتصال.</p><a href="./">إعادة المحاولة</a></main></html>`;
const offlinePage=()=>new Response(fallback,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function verified(path,mime,max){const u=absolute(path);const res=await fetch(u,{cache:'reload',credentials:'omit',redirect:'error'});
 if(!res.ok||res.url!==u||!res.headers.get('Content-Type')?.includes(mime))throw Error('unexpected response');const bytes=(await res.clone().arrayBuffer()).byteLength;if(bytes<=0||bytes>max)throw Error('download limit');return {res,bytes};}
async function statuses(){if(!(await caches.has(cacheName)))return {};const store=await caches.open(cacheName);const t={};for(const k of Object.keys(packs)){const meta=await store.match(packKey(k));if(meta){const v=await meta.json();if((await Promise.all(packs[k].map(p=>store.match(absolute(p))))).every(Boolean))t[k]=v.bytes;}}return t;}
async function addPack(k){const approved=packs[k];const files=await Promise.all(approved.map(async p=>({p,...await verified(p,'application/json',1800000)})));const shell=await verified('index.html','text/html',400000);const store=await caches.open(cacheName);
 try{for(const f of files)await store.put(absolute(f.p),f.res);await store.put(shellKey,shell.res);await store.put(packKey(k),new Response(JSON.stringify({bytes:files.reduce((n,f)=>n+f.bytes,0)}),{headers:{'Content-Type':'application/json'}}));}
 catch(err){await removePack(k);throw err;}}
async function removePack(k){if(!(await caches.has(cacheName)))return;const store=await caches.open(cacheName);await store.delete(packKey(k));for(const p of packs[k])await store.delete(absolute(p));if(!Object.keys(await statuses()).length)await caches.delete(cacheName);}
let operations=Promise.resolve();
self.addEventListener('message',event=>{const origin=event.source?.url, msg=event.data, port=event.ports[0];if(!port||typeof origin!=='string'||!origin.startsWith(home.href)||!msg||msg.family!=='abuhani-selected-text-v1')return;
 const task=operations.catch(()=>{}).then(async()=>{if(msg.op==='save'&&Object.hasOwn(packs,msg.group))await addPack(msg.group);else if(msg.op==='remove'&&Object.hasOwn(packs,msg.group))await removePack(msg.group);else if(msg.op!=='status')throw Error('unsupported');return statuses();});operations=task;
 event.waitUntil(task.then(v=>port.postMessage({ok:true,packs:v})).catch(()=>port.postMessage({ok:false})));});
self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==home.origin)return;
 if(r.mode==='navigate'&&(u.pathname===home.pathname||u.pathname===index.pathname)){
  event.respondWith((async()=>{try{const result=await fetch(r,{cache:'no-store'});if(result.ok&&result.headers.get('Content-Type')?.includes('text/html')&&Object.keys(await statuses().catch(()=>({}))).length){const clone=result.clone();await caches.open(cacheName).then(c=>c.put(shellKey,clone)).catch(()=>{});}return result;}catch(_){return (await caches.match(shellKey,{cacheName}))||offlinePage();}})());return;}
 if(u.search||!u.pathname.startsWith(home.pathname)||!allowed.has(u.pathname.slice(home.pathname.length)))return;
 event.respondWith(fetch(r,{cache:'no-store'}).catch(async()=> (await caches.match(u.href,{cacheName}))||new Response('',{status:503})));});
