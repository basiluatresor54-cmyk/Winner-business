import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
a="""self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if(req.method !== 'GET' || url.origin !== location.origin) return;           // Supabase et WhatsApp : jamais en cache"""
assert s.count(a)==1
s=s.replace(a,"""/* Photos des produits (stockage en ligne) : gardées sur le téléphone, visibles même sans réseau */
self.addEventListener('fetch', e => {
  const req = e.request; if(req.method !== 'GET' || !/\\/storage\\/v1\\/object\\/public\\/vitrine\\//.test(req.url)) return;
  e.respondWith(caches.open('photos-v1').then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if(r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }))));
});
"""+a)
open(p,'w',encoding='utf-8').write(s); print('sw patched')
