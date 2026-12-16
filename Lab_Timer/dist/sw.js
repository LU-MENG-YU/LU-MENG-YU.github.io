const CACHE='lab-timer-v1.1.1:'+new URL(self.registration.scope).pathname;
const FILES=[
  "./",
  "./index.html",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon.svg",
  "./assets/sounds/female-1.mp3",
  "./assets/sounds/female-10.mp3",
  "./assets/sounds/female-2.mp3",
  "./assets/sounds/female-3.mp3",
  "./assets/sounds/female-4.mp3",
  "./assets/sounds/female-5.mp3",
  "./assets/sounds/female-6.mp3",
  "./assets/sounds/female-7.mp3",
  "./assets/sounds/female-8.mp3",
  "./assets/sounds/female-9.mp3",
  "./assets/sounds/female-beep.mp3",
  "./assets/sounds/female-complete.mp3",
  "./assets/sounds/female-next.mp3",
  "./assets/sounds/female-ready.mp3",
  "./assets/sounds/female-rest.mp3",
  "./assets/sounds/female-start.mp3",
  "./assets/sounds/female-stop.mp3",
  "./assets/sounds/female-wait.mp3",
  "./assets/sounds/male-1.mp3",
  "./assets/sounds/male-10.mp3",
  "./assets/sounds/male-2.mp3",
  "./assets/sounds/male-3.mp3",
  "./assets/sounds/male-4.mp3",
  "./assets/sounds/male-5.mp3",
  "./assets/sounds/male-6.mp3",
  "./assets/sounds/male-7.mp3",
  "./assets/sounds/male-8.mp3",
  "./assets/sounds/male-9.mp3",
  "./assets/sounds/male-beep.mp3",
  "./assets/sounds/male-complete.mp3",
  "./assets/sounds/male-next.mp3",
  "./assets/sounds/male-ready.mp3",
  "./assets/sounds/male-rest.mp3",
  "./assets/sounds/male-start.mp3",
  "./assets/sounds/male-stop.mp3",
  "./assets/sounds/male-wait.mp3",
  "./manifest.webmanifest",
  "./src/app.js",
  "./src/audio.js",
  "./src/core.js",
  "./src/sound-manifest.js",
  "./src/storage.js",
  "./style.css"
];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(CACHE).then(async cache=>{
  const cached=await cache.match(e.request);
  if(cached)return cached;
  try{return await fetch(e.request)}catch{return e.request.mode==='navigate'?(await cache.match('./index.html')||Response.error()):Response.error()}
 }));
});
