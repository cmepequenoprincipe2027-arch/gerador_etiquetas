/* Etiqueta CME — funciona sem internet depois do primeiro acesso.
   O app (index.html) é buscado na internet quando houver (para receber atualizações);
   sem internet, usa a última cópia guardada. Bibliotecas e fontes ficam guardadas. */
const CACHE='etq-cme-v1';
const LIBS=[
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jsbarcode/3.11.6/JsBarcode.all.min.js',
  'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js'
];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async c=>{
    try{await c.add('./')}catch(_){}
    for(const u of LIBS){try{await c.add(new Request(u,{mode:'no-cors'}))}catch(_){}}
  }));
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
const guarda=(req,res)=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp))}return res};
const comPrazo=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('tempo')),ms))]);
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(req.mode==='navigate'||u.origin===location.origin){
    /* app: internet primeiro (até 4 s), senão a cópia guardada */
    e.respondWith(comPrazo(fetch(req),4000).then(r=>guarda(req,r)).catch(async()=>
      (await caches.match(req,{ignoreSearch:true}))||(await caches.match('./'))||(await caches.match('./index.html'))||Response.error()));
    return;
  }
  if(/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)){
    /* bibliotecas e fontes: cópia guardada primeiro */
    e.respondWith(caches.match(req).then(m=>m||fetch(req).then(r=>guarda(req,r))).catch(()=>caches.match(req)));
  }
});
