
/* ---------- Photos rangées à part (stockage en ligne) : données plus légères, application plus rapide ---------- */
(function(){
  if(typeof save !== 'function') return;
  const BK = 'vitrine';
  const isData = v => typeof v === 'string' && v.startsWith('data:image');
  const can = () => typeof ONLINE !== 'undefined' && ONLINE && ONLINE.shop && ONLINE.shop.id && ['proprietaire', 'gerant'].includes(ONLINE.role) && navigator.onLine !== false && typeof sb !== 'undefined';
  const up = async (dataUrl, name) => { const b = await (await fetch(dataUrl)).blob(); if(!b || b.size > 800e3) throw new Error('image');
    const p = ONLINE.shop.id + '/m/' + name + '-' + Date.now().toString(36) + '.' + (/png/.test(b.type) ? 'png' : /webp/.test(b.type) ? 'webp' : 'jpg');
    const {error} = await sb.storage.from(BK).upload(p, b, {contentType:b.type || 'image/jpeg', upsert:false, cacheControl:'31536000'}); if(error) throw error;
    return sb.storage.from(BK).getPublicUrl(p).data.publicUrl; };
  let busy = false, failAt = 0;
  async function moveOut(){ if(busy || !can() || Date.now() - failAt < 5 * 60e3) return;
    const jobs = []; S.products.forEach(p => { if(isData(p.photo)) jobs.push(['p', p]); }); ['cover', 'logo'].forEach(k => { if(isData(S.settings[k])) jobs.push(['s', k]); });
    if(!jobs.length) return; busy = true; let changed = false;
    try{ for(const [t, x] of jobs){ const d = t === 'p' ? x.photo : S.settings[x], url = await up(d, t === 'p' ? 'p-' + String(x.id).replace(/[^\w-]/g, '') : x);
        if(t === 'p'){ if(x.photo === d){ x.photo = url; changed = true; } } else if(S.settings[x] === d){ S.settings[x] = url; changed = true; } } }
    catch(e){ failAt = Date.now(); console.warn('photos', e); }
    finally{ busy = false; if(changed){ sv0(); try{ render(); }catch(_){ } } } }
  window.__photosMoveOut = moveOut;
  const sv0 = save;
  save = function(){ const o = sv0.apply(this, arguments); setTimeout(moveOut, 1500); return o; };
  setTimeout(moveOut, 6000); window.addEventListener('online', () => setTimeout(moveOut, 3000));
  // Les photos en ligne doivent pouvoir être dessinées dans les reçus et catalogues en image
  if(typeof loadImg === 'function') loadImg = function(src){ return new Promise(res => { if(!src) return res(null); const i = new Image(); if(/^https?:/i.test(src)) i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); };
})();
