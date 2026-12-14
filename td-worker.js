// Hanya halaman utama mendapat fallback. Jangan cache sesi admin, token atau data API.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||req.mode!=='navigate'||url.origin!==self.location.origin||!['/','/index.html'].includes(url.pathname))return;
 event.respondWith(fetch(req).catch(()=>new Response(`<!doctype html><html lang="id"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TrishaaDaily</title><body style="background:#fff8fb;color:#332034;font:16px system-ui;text-align:center;padding:20vh 8vw"><h1>TrishaaDaily</h1><p>Koneksi terputus. Sambungkan internet untuk melihat jadwal terbaru.</p><a style="color:#a92a69" href="/">Coba lagi</a></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
