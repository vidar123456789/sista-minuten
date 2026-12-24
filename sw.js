// Sparar hela spelet på telefonen så att det startar snabbt och fungerar utan internet.
const CACHE='sista-minuten-4d3db3b427';
const FILES=["./","arena.js","stadium.js","man.js","heads.js","players.js","shirts.js","real.js","team.js","match.js","pack.js","league.js","bench.js","market.js","grounds.js","wardrobe.js","savecode.js","online.js","arenapics.js","menu.js","app.js","manifest.webmanifest","ikon-192.png","ikon-512.png","ikon-mask-512.png"];
const THREE_URL='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const FONT_URL='https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@600;800&display=swap';

async function keep(cache,url){const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw new Error(url+' '+r.status);await cache.put(url,r.clone());return r}

self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await Promise.all([...FILES,THREE_URL].map(u=>keep(c,u)));
  // typsnittet är bara utseende: saknas det fungerar spelet ändå
  try{const css=await(await keep(c,FONT_URL)).text();await Promise.all([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>keep(c,m[1])))}catch{}
  await self.skipWaiting()})()));

self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('sista-minuten-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim()})()));

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),hit=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreVary:true,ignoreSearch:e.request.mode==='navigate'});
    return hit||fetch(e.request)})())});
