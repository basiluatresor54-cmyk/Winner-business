
/* ---------- Relancer le livreur : une commande pas livrée passe à aujourd'hui, remonte en haut de sa liste, notification + « Vu » ---------- */
(function(){
  if(typeof saleSheet !== 'function' || typeof A === 'undefined') return;
  try{ if(typeof ACT_PERM !== 'undefined') ACT_PERM.rlliv = 'livraisons'; }catch(_){ }
  const OPEN = m => !!(m && m.type === 'vente' && m.liv && (m.status === 'attente' || m.status === 'encours'));
  const isLiv = () => typeof ONLINE !== 'undefined' && ONLINE && ONLINE.role === 'livreur';
  const hm = iso => { try{ const d = new Date(iso); if(isNaN(d)) return ''; return String(d.getHours()).padStart(2, '0') + ' h ' + String(d.getMinutes()).padStart(2, '0'); }catch(_){ return ''; } };
  const dayOf = iso => { try{ const d = new Date(iso); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }catch(_){ return ''; } };
  const when = iso => { const d = dayOf(iso); return (d === today() ? "aujourd'hui" : d === addDays(today(), -1) ? 'hier' : 'le ' + dAbs(d)) + ' à ' + hm(iso); };
  const lines = m => { try{ const L = orderLines(m); return L && L.length ? L : [m]; }catch(_){ return [m]; } };
  const prods = m => lines(m).map(x => pname(x.pid) + ' × ' + x.qty).join(', ');
  const tries = m => num(m.postponed) + 1;
  const dayOfDel = m => m.ddate || m.date || '';
  const late = m => OPEN(m) && dayOfDel(m) && dayOfDel(m) < today();
  const me = () => { try{ return (ONLINE.user && ONLINE.user.user_metadata && ONLINE.user.user_metadata.name) || ONLINE.shop.my_name || ''; }catch(_){ return ''; } };
  const livMsgTxt = (m, note) => { const L = liv(m.liv);
    return `🔔 *Relance* — ${L ? L.name + ', m' : 'M'}erci de livrer *aujourd'hui* cette commande :\n📦 ${prods(m)}\n👤 ${m.client || 'Client'}${m.phone ? ' · 📞 ' + m.phone : ''}${m.addr ? '\n📍 ' + m.addr : ''}${note ? '\n📝 ' + note : ''}${m.postponed ? '\n🔁 ' + tries(m) + 'ᵉ tentative' : ''}\n\nMerci de toucher « Vu » dans l'application.`; };
  window.rlStateTxt = m => { if(!m || !m.rl) return ''; return `Relancé ${when(m.rl.at)}${m.rl.n > 1 ? ' (' + m.rl.n + ' fois)' : ''} · ` + (m.rlSeen ? `vu ${when(m.rlSeen)}` : 'pas encore vu'); };

  // Patron / gérant / vendeur : fenêtre « Relancer le livreur »
  A.rlliv = (v, el) => { const m = S.moves.find(x => x.id === (v || (el && el.dataset.id))); if(!OPEN(m)) return; const L = liv(m.liv);
    const why = m.postponed ? `<p class="note" style="margin-bottom:10px">Déjà reportée ${m.postponed} fois${m.postponeReason ? ' · raison : <b>' + esc(m.postponeReason) + '</b>' : ''}</p>`
      : late(m) ? `<p class="note" style="margin-bottom:10px;color:var(--bad,#dc2626)">Prévue ${esc(dAbs(dayOfDel(m)))} : le livreur n'a donné aucune raison.</p>` : '';
    sheet('Relancer le livreur', `<div class="card" style="margin-bottom:12px"><b>${esc(prods(m))}</b><div class="note">${esc(m.client || 'Client')}${m.phone ? ' · ' + esc(m.phone) : ''} · livreur : <b>${esc(L ? L.name : '—')}</b></div>${m.rl ? `<div class="note" style="margin-top:4px">${esc(rlStateTxt(m))}</div>` : ''}</div>
      ${why}
      ${field('Note pour le livreur (facultatif)', `<input id="rlNote" maxlength="160" placeholder="Ex : la cliente est disponible après 14 h">`)}
      <button class="btn primary block" id="rlGo">Relancer ${esc(L ? L.name : 'le livreur')} : livrer aujourd'hui</button>
      <p class="note" style="margin-top:8px">La livraison passe à aujourd'hui, remonte en haut de sa liste et il reçoit une notification. Vous verrez quand il l'a vue.</p>`);
    $('#rlGo').onclick = () => { const note = $('#rlNote').value.trim().slice(0, 160), at = new Date().toISOString(), n = ((m.rl && m.rl.n) || 0) + 1;
      lines(m).filter(OPEN).forEach(x => { x.ddate = today(); x.rl = {at, note, by:me(), n}; delete x.rlSeen; });
      save(); try{ syncNow(); }catch(_){ }
      notifyShop('livreur', "🔔 Relance du patron : à livrer aujourd'hui", `${prods(m)}${m.client ? ' — ' + m.client : ''}${note ? '\n📝 ' + note : ''}`, {livreur_id:m.liv, tag:'rl-' + m.id + '-' + n});
      render();
      sheet('Relance envoyée', `<p style="margin-bottom:12px"><b>${esc(L ? L.name : 'Le livreur')}</b> a reçu une notification. La commande est en haut de sa liste, pour aujourd'hui.</p>
        ${L ? `<a class="btn wa block" href="${waLink(L.phone, livMsgTxt(m, note))}" target="_blank" rel="noopener">${ico('wa')} Envoyer aussi par WhatsApp à ${esc(L.name)}</a>` : ''}
        <p class="note" style="margin-top:8px">Conseillé si son téléphone ne reçoit pas les notifications.</p>`); };
  };

  A.rlgo = v => { const c = document.getElementById('mv-' + v); if(c){ c.scrollIntoView({behavior:'smooth', block:'center'}); c.animate && c.animate([{boxShadow:'0 0 0 4px #f59e0b'}, {boxShadow:'0 0 0 0 transparent'}], {duration:1200}); } };
  // Livreur : « Vu »
  A.rlseen = async v => { const m = S.moves.find(x => x.id === v); if(!m || !m.rl) return; const at = new Date().toISOString();
    lines(m).filter(x => x.rl).forEach(x => { x.rlSeen = at; });
    try{ rawSave(); }catch(_){ save(); } render();
    const note = {t:`👀 ${lname(m.liv)} a vu la relance`, b:`${prods(m)}${m.client ? ' — ' + m.client : ''}`, tag:'rlseen-' + m.id};
    const r = await livRpc('livreur_seen_relance', {p_shop:ONLINE.shop.id, p_move:m.id}, note);
    if(r && r.ok && !r.queued){ notifyShop('owners', note.t, note.b, {tag:note.tag}); toast('Merci ! Le patron voit que vous avez vu la relance'); }
  };

  const css = document.createElement('style');
  css.textContent = `.rlBan{background:#fff7e6;border:1px solid #f59e0b;border-radius:12px;padding:10px 12px;margin:0 0 10px;color:#7c2d12}
    .rlBan b{color:#9a3412}.rlBan .btn{margin-top:8px}.card.rlHot{border:2px solid #f59e0b !important}
    .rlTag{display:inline-block;font-size:11px;font-weight:700;border-radius:99px;padding:1px 8px;margin-left:6px;background:#fff7e6;color:#9a3412;border:1px solid #fcd34d}
    .rlTag.seen{background:#ecfdf5;color:#065f46;border-color:#6ee7b7}
    [data-theme=dark] .rlBan{background:#3a2a10;color:#fde68a}[data-theme=dark] .rlBan b{color:#fcd34d}`;
  document.head.appendChild(css);

  // Fiche d'une vente : état de la relance + bouton
  const ss0 = saleSheet;
  saleSheet = function(id){ const out = ss0.apply(this, arguments);
    try{ const m = S.moves.find(x => x.id === id); if(!OPEN(m) || isLiv()) return out;
      const sec = [...document.querySelectorAll('#shb .sec')].find(x => /Envoyer les reçus/.test(x.textContent)); if(!sec) return out;
      const info = [m.rl ? rlStateTxt(m) : '', m.postponed ? `Reportée ${m.postponed} fois${m.postponeReason ? ' · ' + m.postponeReason : ''}` : late(m) ? `Prévue ${dAbs(dayOfDel(m))} · pas livrée, aucune raison donnée` : ''].filter(Boolean);
      sec.insertAdjacentHTML('beforebegin', `<div class="card" id="rlCard" style="margin-bottom:12px">${info.map(t => `<div class="note">${esc(t)}</div>`).join('')}<button class="btn block" style="margin-top:${info.length ? 8 : 0}px" data-a="rlliv:${m.id}">Relancer le livreur</button></div>`);
    }catch(_){ }
    return out; };

  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments);
    try{
      if(view === 'moi' && isLiv()){
        document.querySelectorAll('#main .card[id^="mv-"]').forEach(c => { if(c.querySelector('.rlBan')) return; const m = S.moves.find(x => x.id === c.id.slice(3)); if(!OPEN(m) || !m.rl) return;
          if(!m.rlSeen){ c.classList.add('rlHot');
            c.insertAdjacentHTML('afterbegin', `<div class="rlBan"><b>Relance du patron : à livrer aujourd'hui</b>${m.postponed ? ` · ${tries(m)}ᵉ tentative` : ''}${m.rl.note ? `<div style="margin-top:4px">Note : ${esc(m.rl.note)}</div>` : ''}<button class="btn primary block" data-a="rlseen:${m.id}">Vu</button></div>`);
            const first = c.parentNode && [...c.parentNode.children].find(x => x.matches && x.matches('.card[id^="mv-"]')); if(first && first !== c) c.parentNode.insertBefore(c, first);
          } else c.insertAdjacentHTML('afterbegin', `<div class="rlBan" style="opacity:.85;padding:6px 10px"><b>Relance du patron</b> (vue)${m.rl.note ? ' · ' + esc(m.rl.note) : ''}</div>`); });
        const hot = S.moves.filter(m => OPEN(m) && m.rl && !m.rlSeen && m.liv === (ONLINE.shop && ONLINE.shop.livreur_id) && (!m.ord || m.ord === m.id || !S.moves.some(x => x.id === m.ord)));
        if(hot.length && !document.querySelector('#rlTop')){ const M = $('#main'), anchor = M.querySelector(':scope > .card, :scope > .sec, :scope > div, :scope > button');
          const html = `<div class="card rlHot" id="rlTop" style="margin-bottom:12px"><b>Relance du patron : ${hot.length} livraison(s) à faire aujourd'hui</b><div class="list" style="margin-top:8px">${hot.map(m => `<div class="it" style="align-items:center;gap:8px"><div class="m" style="min-width:0"><div class="t" style="white-space:normal">${esc(m.client || 'Client')} · ${esc(prods(m))}</div>${m.rl.note ? `<div class="d" style="white-space:normal">Note : ${esc(m.rl.note)}</div>` : ''}</div><button class="btn primary" style="flex:0 0 auto" data-a="rlgo:${m.id}">Voir</button></div>`).join('')}</div></div>`;
          if(anchor) anchor.insertAdjacentHTML('beforebegin', html); else M.insertAdjacentHTML('afterbegin', html); }
      }
      if(!isLiv() && (view === 'ventes' || view === 'home' || view === 'livreurs')){
        document.querySelectorAll('#main [data-a^="sale:"]').forEach(b => { if(b.querySelector('.rlTag')) return; const m = S.moves.find(x => x.id === b.dataset.a.slice(5)); if(!OPEN(m) || !m.rl) return;
          const t = b.querySelector('.t') || b; t.insertAdjacentHTML('beforeend', `<span class="rlTag ${m.rlSeen ? 'seen' : ''}">${m.rlSeen ? 'Relancé · vu' : 'Relancé'}</span>`); });
      }
      if(view === 'home' && !isLiv() && !document.querySelector('#rlHome')){
        const seen = new Set(), L = S.moves.filter(m => late(m) && (!m.ord || (seen.has(m.ord) ? false : seen.add(m.ord)))).sort((a, b) => dayOfDel(a) < dayOfDel(b) ? -1 : 1);
        if(L.length){ const M = $('#main'), row = m => { const lv = liv(m.liv);
            return `<div class="it" style="align-items:center;gap:8px"><div class="m" style="min-width:0"><div class="t" style="white-space:normal">${esc(prods(m))}${m.rl ? `<span class="rlTag ${m.rlSeen ? 'seen' : ''}">${m.rlSeen ? 'Relancé · vu' : 'Relancé'}</span>` : ''}</div><div class="d" style="white-space:normal">${esc(m.client || 'Client')} · ${esc(lv ? lv.name : '—')} · prévue ${esc(dAbs(dayOfDel(m)))}<br><span style="color:${m.postponed ? 'inherit' : 'var(--bad,#dc2626)'}">${esc(m.postponed ? 'Raison : ' + (m.postponeReason || '—') : 'Aucune raison donnée')}</span></div></div><button class="btn" style="flex:0 0 auto" data-a="rlliv:${m.id}">Relancer</button></div>`; };
          const html = `<div class="card" id="rlHome" style="margin-bottom:12px;border:2px solid #f59e0b"><b>${L.length} livraison(s) en retard, pas encore faite(s)</b><div class="list" style="margin-top:8px">${L.slice(0, 8).map(row).join('')}</div>${L.length > 8 ? `<p class="note" style="margin-top:6px">… et ${L.length - 8} autre(s), dans Ventes.</p>` : ''}</div>`;
          const anchor = M.querySelector(':scope > .card, :scope > .sec, :scope > div');
          if(anchor) anchor.insertAdjacentHTML('beforebegin', html); else M.insertAdjacentHTML('afterbegin', html); }
      }
    }catch(e){ console.error(e); }
    return out; };
})();
