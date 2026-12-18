import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
# 1. mémoriser quand la date d'une boutique a été changée à la main
rep("""async function admSet(id, st, d){
  const {error} = await sb.rpc('admin_set_shop_status', {p_shop:id, p_status:st, p_paid_until:d || null});
  if(error) return toast(rpcErr(error));""","""async function admSet(id, st, d){
  const {error} = await sb.rpc('admin_set_shop_status', {p_shop:id, p_status:st, p_paid_until:d || null});
  if(error) return toast(rpcErr(error));
  try{ (window.__admSetAt = window.__admSetAt || {})[id] = Date.now(); }catch(_){ }""")
# 2. confirmation avec la nouvelle date + alerte doublon
rep("""    if(!s) return toast('Choisissez la boutique'); if(!(amt > 0)) return toast('Montant invalide');
    if(!await ask(`Enregistrer <b>${usd(amt)}</b> reçus en espèces de « ${esc(s.name)} » pour ${E.m.selectedOptions[0].textContent}${E.pro.checked ? ' Pro' : ''} ?${ext ? ' L\\'abonnement sera prolongé.' : ' L\\'abonnement ne change pas (déjà activé).'}`, 'Enregistrer', false)) return;""",
"""    if(!s) return toast('Choisissez la boutique'); if(!(amt > 0)) return toast('Montant invalide');
    const cur = (ADM.shops || []).find(x => x.id === s.id) || s, nM = +E.m.value, t0 = today();
    let recent = null; try{ const {data:pl} = await sb.rpc('admin_list_sub_payments'); if(pl){ ADMP.list = pl; recent = pl.find(y => y.status === 'confirme' && y.shop_id === s.id && Date.now() - Date.parse(y.created_at) < 30 * 60e3) || null; } }catch(_){ }
    const unl = cur.status === 'actif' && !cur.paid_until, from = cur.paid_until || '', to = unl ? '' : addMonths(from && from > t0 ? from : t0, nM);
    const hand = window.__admSetAt && window.__admSetAt[s.id] && Date.now() - window.__admSetAt[s.id] < 30 * 60e3;
    const warn = [recent ? `<b>Attention :</b> un paiement de ${usd(num(recent.amount))} a déjà été enregistré pour « ${esc(s.name)} » il y a ${Math.max(1, Math.round((Date.now() - Date.parse(recent.created_at)) / 60000))} min (reçu ${esc(recent.code || '')}). Est-ce un doublon ?` : '',
      hand && ext ? `<b>Attention :</b> vous venez déjà de changer la date de cette boutique à la main. Si c'est pour ce paiement, choisissez plutôt « Déjà activé à la main ».` : ''].filter(Boolean);
    const dates = ext ? (unl ? " L'abonnement reste sans limite." : ` L'abonnement passera du <b>${from ? esc(fmtDate(from, true)) : '—'}</b> au <b>${esc(fmtDate(to, true))}</b>.`) : ` L'abonnement ne change pas${from ? ' (fin le ' + esc(fmtDate(from, true)) + ')' : ''}.`;
    if(!await ask(`${warn.map(w => `<span style="display:block;color:var(--bad,#dc2626);margin:0 0 10px">${w}</span>`).join('')}Enregistrer <b>${usd(amt)}</b> reçus en espèces de « ${esc(s.name)} » pour ${E.m.selectedOptions[0].textContent}${E.pro.checked ? ' Pro' : ''} ?${dates}`, warn.length ? 'Enregistrer quand même' : 'Enregistrer', false)) return;""")
open(p,'w',encoding='utf-8').write(s); print('cashguard ok')
