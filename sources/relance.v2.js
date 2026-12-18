
/* ---------- Relancer le livreur : une commande pas livrée passe à aujourd'hui, remonte en haut de sa liste, notification + « Vu » ---------- */
(function(){
  if(typeof saleSheet !== 'function' || typeof A === 'undefined') return;
  try{ if(typeof ACT_PERM !== 'undefined'){ ACT_PERM.rlliv = 'livraisons'; ACT_PERM.rlpass = 'livraisons'; } }catch(_){ }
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
  const asgAt = m => (m.ra && m.ra.length) ? m.ra[m.ra.length - 1].at : (m.ts ? new Date(m.ts).toISOString() : '');
  const orderedTxt = m => m.ts ? 'Commandée ' + when(new Date(m.ts).toISOString()) : '';
  const ctTxt = m => m.ct ? `Cliente contactée ${when(m.ct)}${m.ctHow ? ' (' + (m.ctHow === 'appel' ? 'appel' : 'WhatsApp') + ')' : ''}` : 'Cliente pas encore contactée';
  const ctAlert = m => { if(!OPEN(m) || m.ct || (dayOfDel(m) && dayOfDel(m) > today())) return false; const now = Date.now(), d = new Date(); d.setHours(8, 0, 0, 0);
    if(now < d.getTime()) return false; const a = Date.parse(asgAt(m)) || 0; return now - Math.max(a, d.getTime()) > 3600e3; };
  const raTxt = r => `Passée de ${lname(r.from)} à ${lname(r.to)} ${when(r.at)}${r.why ? ' — ' + r.why : ''}`;
  window.ctAlertOf = ctAlert;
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

  // Passer la commande à un autre livreur (téléphone éteint, absent…)
  const RA_WHY = ['Téléphone éteint / injoignable', 'Livreur absent ou malade', 'Client pressé', 'Autre'];
  const compNeeds = x => { try{ return window.lines(x.pid, x.qty); }catch(_){ return [[x.pid, x.qty]]; } };
  const availFor = (lid, x) => { const st = stockAt(), L = st[lid] || {}; let n = Infinity; for(const [c, q] of compNeeds({pid:x.pid, qty:1})) n = Math.min(n, Math.floor(((L[c] || 0) + 1e-9) / q)); return isFinite(n) ? Math.max(0, n) : 0; };
  const pendingFor = (lid, pid) => S.moves.filter(y => OPEN(y) && y.liv === lid && y.pid === pid).reduce((t, y) => t + num(y.qty), 0);
  A.rlpass = (v, el) => { const m = S.moves.find(x => x.id === (v || (el && el.dataset.id))); if(!OPEN(m)) return; const old = liv(m.liv), LN = lines(m).filter(OPEN);
    const others = S.livreurs.filter(l => l.id !== m.liv && !l.off && !l.archived).sort((a, b) => ((b.city === (old && old.city)) - (a.city === (old && old.city))) || String(a.name).localeCompare(b.name));
    if(!others.length){ toast("Ajoutez d'abord un autre livreur"); return; }
    const stockTxt = l => LN.map(x => { const a = availFor(l.id, x) - pendingFor(l.id, x.pid); return a >= x.qty ? `a ${Math.max(a, 0)} ${esc(pname(x.pid))}` : `<span style="color:var(--bad,#dc2626)">${a > 0 ? 'seulement ' + a : 'pas de'} ${esc(pname(x.pid))}</span>`; }).join(' · ');
    sheet('Passer à un autre livreur', `<div class="card" style="margin-bottom:12px"><b>${esc(prods(m))}</b><div class="note">${esc(m.client || 'Client')}${m.phone ? ' · ' + esc(m.phone) : ''} · livreur actuel : <b>${esc(old ? old.name : '—')}</b></div></div>
      <div class="f"><span>Nouveau livreur</span><div class="list" id="raList">${others.map(l => `<label class="it" style="gap:10px;align-items:flex-start"><input type="radio" name="raTo" value="${l.id}" style="width:20px;height:20px;min-height:0;margin-top:2px"><div class="m" style="min-width:0"><div class="t">${esc(l.name)} <span class="note">${esc(l.city || '')}</span></div><div class="d" style="white-space:normal">${stockTxt(l)}</div></div></label>`).join('')}</div></div>
      <div class="f"><span>Pourquoi ?</span><div class="chips" id="raChips" style="flex-wrap:wrap">${RA_WHY.map(r => `<button type="button" class="chip" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div></div>
      ${field('Raison', `<input id="raWhy" maxlength="120" placeholder="Ex : téléphone éteint depuis ce matin">`)}
      <label class="f" id="raSendBox" style="display:none;gap:8px;align-items:center"><input type="checkbox" id="raSend" checked style="width:auto"> <span>Lui envoyer aussi le produit qui manque, depuis mon stock</span></label>
      <button class="btn primary block" id="raGo">Confier la commande</button>
      <p class="note" style="margin-top:8px">La commande passe à aujourd'hui chez le nouveau livreur, avec une notification. L'ancien livreur reçoit un message poli qui explique pourquoi.</p>`);
    let to = '';
    const miss = lid => LN.map(x => ({x, n:x.qty - Math.max(0, availFor(lid, x) - pendingFor(lid, x.pid))})).filter(o => o.n > 0);
    $('#raList').onchange = e => { to = e.target.value; $('#raSendBox').style.display = miss(to).length ? 'flex' : 'none'; };
    $('#raChips').onclick = e => { const b = e.target.closest('[data-r]'); if(!b) return; $('#raWhy').value = b.dataset.r === 'Autre' ? '' : b.dataset.r; [...$('#raChips').children].forEach(x => x.classList.toggle('on', x === b)); if(b.dataset.r === 'Autre') $('#raWhy').focus(); };
    $('#raGo').onclick = () => { if(!to){ toast('Choisissez le nouveau livreur'); return; } const why = $('#raWhy').value.trim().slice(0, 120); if(!why){ toast('Indiquez la raison'); $('#raWhy').focus(); return; }
      const NL = liv(to), at = new Date().toISOString(), now = Date.now(), from = m.liv, ms = miss(to), send = ms.length && $('#raSend').checked;
      const env = send ? ms.map((o, i) => ({id:uid(), type:'envoi', pid:o.x.pid, qty:o.n, liv:to, date:today(), ts:now + i, note:'Pour la commande de ' + (m.client || 'un client') + ' (reprise de ' + lname(from) + ')'})) : [];
      if(env.length){ const err = checkStock(S.moves.concat(env), env.map(e => e.pid)); if(err){ toast(err); return; } }
      LN.forEach(x => { const P = prod(x.pid); x.liv = to; x.ddate = today(); x.status = 'attente';
        try{ x.commU = commUFor(P, NL, toUSD(x.price, x.cur, x.rate)); }catch(_){ }
        x.ra = (x.ra || []).concat([{from, to, at, why, by:me()}]); ['ct', 'ctLast', 'ctHow', 'rl', 'rlSeen'].forEach(k => delete x[k]); });
      const aid = uid(), txt = `Bonjour ${lname(from)}, la commande de ${m.client || 'un client'} (${prods(m)}) a été confiée à ${NL ? NL.name : 'un autre livreur'}, car ${why === RA_WHY[0] ? 'votre téléphone était éteint ou injoignable' : /injoignable|éteint/i.test(why) ? "vous n'étiez pas joignable (" + why.toLowerCase() + ')' : why.charAt(0).toLowerCase() + why.slice(1)}. Le client avait besoin de son produit. Merci de rester joignable pendant vos heures de travail.`;
      S.moves.push({id:uid(), aid, ts:now + 50, type:'annonce', liv:from, text:txt, date:today(), by:me(), ra:1, drop:LN.map(x => x.id)});
      env.forEach(e => S.moves.push(e));
      save(); try{ syncNow(); }catch(_){ }
      notifyShop('livreur', `🛵 Nouvelle livraison (reprise de ${lname(from)})`, `${prods(m)}${m.client ? ' — ' + m.client : ''}\n📅 Aujourd'hui${m.addr ? '\n📍 ' + m.addr : ''}`, {livreur_id:to, tag:'new-' + m.id + '-' + now});
      notifyShop('livreur', 'Commande confiée à un autre livreur', txt.slice(0, 200), {livreur_id:from, tag:'ra-' + m.id + '-' + now});
      render();
      const cMsg = `Bonjour ${m.client || ''}, votre commande (${prods(m)}) sera livrée aujourd'hui par ${NL ? NL.name : 'notre livreur'}${NL && NL.phone ? ', ' + NL.phone : ''}. Merci pour votre patience !${S.settings.shop ? ' — ' + S.settings.shop : ''}`;
      sheet('Commande confiée', `<p style="margin-bottom:12px">La commande est maintenant chez <b>${esc(NL ? NL.name : '')}</b>, pour aujourd'hui.${env.length ? ' Le produit qui manquait lui est envoyé depuis votre stock.' : ''}</p>
        <div class="stack">${NL ? `<a class="btn wa block" href="${waLink(NL.phone, `🛵 *Nouvelle livraison (reprise de ${lname(from)})* — ${NL.name}, merci de livrer *aujourd'hui* cette commande :\n📦 ${prods(m)}\n👤 ${m.client || 'Client'}${m.phone ? ' · 📞 ' + m.phone : ''}${m.addr ? '\n📍 ' + m.addr : ''}${env.length ? '\n📦 Le produit qui manquait vous est envoyé depuis le stock.' : ''}\n\nAppelez le client depuis l'application, s'il vous plaît.`)}" target="_blank" rel="noopener">${ico('wa')} Prévenir ${esc(NL.name)} sur WhatsApp</a>` : ''}
        ${m.phone ? `<a class="btn wa block" href="${waLink(m.phone, cMsg)}" target="_blank" rel="noopener">${ico('wa')} Rassurer le client sur WhatsApp</a>` : ''}
        <a class="btn block" href="${waLink(old && old.phone, txt)}" target="_blank" rel="noopener">${ico('wa')} Écrire aussi à ${esc(lname(from))}</a></div>`); };
  };

  // Livreur : l'heure du premier contact avec le client (appel ou WhatsApp depuis l'application)
  document.addEventListener('click', e => { try{ if(!isLiv()) return; const a = e.target.closest('a[href^="tel:"], a[href*="wa.me"], a[href*="whatsapp"]'); if(!a) return;
    const c = a.closest('.card[id^="mv-"]'); if(!c) return; const m = S.moves.find(x => x.id === c.id.slice(3)); if(!OPEN(m)) return;
    const how = /^tel:/.test(a.getAttribute('href')) ? 'appel' : 'whatsapp', at = new Date().toISOString();
    lines(m).filter(OPEN).forEach(x => { if(!x.ct) x.ct = at; x.ctLast = at; x.ctHow = how; }); try{ rawSave(); }catch(_){ }
    livRpc('livreur_contacted', {p_shop:ONLINE.shop.id, p_move:m.id, p_how:how}, null);
  }catch(_){ } }, true);

  A.raok = v => { let dis = {}; try{ dis = JSON.parse(localStorage.getItem('stock_ra_ok') || '{}'); }catch(_){ } String(v).split(',').forEach(id => dis[id] = 1); try{ localStorage.setItem('stock_ra_ok', JSON.stringify(dis)); }catch(_){ } render(); };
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
    .rlTag.seen{background:#ecfdf5;color:#065f46;border-color:#6ee7b7}.rlTag.bad{background:#fef2f2;color:#b91c1c;border-color:#fca5a5}.rlTags .rlTag:first-child{margin-left:0}
    [data-theme=dark] .rlBan{background:#3a2a10;color:#fde68a}[data-theme=dark] .rlBan b{color:#fcd34d}`;
  document.head.appendChild(css);

  // Fiche d'une vente : état de la relance + bouton
  const ss0 = saleSheet;
  saleSheet = function(id){ const out = ss0.apply(this, arguments);
    try{ const m = S.moves.find(x => x.id === id); if(!OPEN(m) || isLiv()) return out;
      const sec = [...document.querySelectorAll('#shb .sec')].find(x => /Envoyer les reçus/.test(x.textContent)); if(!sec) return out;
      const info = [orderedTxt(m) + ' · ' + lname(m.liv), ctTxt(m), m.rl ? rlStateTxt(m) : '', m.postponed ? `Reportée ${m.postponed} fois${m.postponeReason ? ' · ' + m.postponeReason : ''}` : late(m) ? `Prévue ${dAbs(dayOfDel(m))} · pas livrée, aucune raison donnée` : ''].concat((m.ra || []).map(raTxt)).filter(Boolean);
      const red = ctAlert(m) || late(m);
      sec.insertAdjacentHTML('beforebegin', `<div class="card" id="rlCard" style="margin-bottom:12px;${red ? 'border:2px solid var(--bad,#dc2626)' : ''}">${info.map((t, i) => `<div class="note" style="${i === 1 && !m.ct && red ? 'color:var(--bad,#dc2626);font-weight:700' : ''}">${esc(t)}</div>`).join('')}<div class="row2" style="margin-top:8px;gap:8px"><button class="btn" data-a="rlliv:${m.id}">Relancer le livreur</button><button class="btn" data-a="rlpass:${m.id}">Autre livreur</button></div></div>`);
    }catch(_){ }
    return out; };

  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments);
    try{
      if(view === 'moi' && isLiv()){
        const myL = ONLINE.shop && ONLINE.shop.livreur_id, ann = S.moves.filter(a => a.type === 'annonce' && a.ra && a.liv === myL && a.date >= addDays(today(), -2));
        const gone = new Set(); ann.forEach(a => (a.drop || []).forEach(id => gone.add(id)));
        if(gone.size && S.moves.some(x => gone.has(x.id) && x.liv === myL && x.type === 'vente')){ S.moves = S.moves.filter(x => !(gone.has(x.id) && x.liv === myL && x.type === 'vente')); try{ rawSave(); }catch(_){ } setTimeout(render, 0); return out; }
        let dis = {}; try{ dis = JSON.parse(localStorage.getItem('stock_ra_ok') || '{}'); }catch(_){ }
        const show = ann.filter(a => !dis[a.id]);
        if(show.length && !document.querySelector('#raTop')){ const M = $('#main'), anchor = M.querySelector(':scope > .card, :scope > .sec, :scope > div, :scope > button');
          const html = `<div class="card" id="raTop" style="margin-bottom:12px;border:2px solid var(--bad,#dc2626)"><b>Commande confiée à un autre livreur</b>${show.map(a => `<p class="note" style="margin:6px 0 0;white-space:pre-line">${esc(a.text)}</p>`).join('')}<button class="btn block" style="margin-top:8px" data-a="raok:${show.map(a => a.id).join(',')}">J'ai compris</button></div>`;
          if(anchor) anchor.insertAdjacentHTML('beforebegin', html); else M.insertAdjacentHTML('afterbegin', html); }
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
        document.querySelectorAll('#main [data-a^="sale:"]').forEach(b => { if(b.querySelector('.rlTag')) return; const m = S.moves.find(x => x.id === b.dataset.a.slice(5)); if(!OPEN(m)) return;
          const tags = []; if(m.ct) tags.push(`<span class="rlTag seen">Contactée ${hm(m.ct)}</span>`); else if(ctAlert(m)) tags.push(`<span class="rlTag bad">Pas contactée</span>`);
          if(m.rl) tags.push(`<span class="rlTag ${m.rlSeen ? 'seen' : ''}">${m.rlSeen ? 'Relancé · vu' : 'Relancé'}</span>`); if(m.ra && m.ra.length) tags.push(`<span class="rlTag">Reprise</span>`);
          if(!tags.length) return; const d = b.querySelector('.m') || b; d.insertAdjacentHTML('beforeend', `<div class="rlTags" style="margin-top:3px">${tags.join('')}</div>`); });
      }
      if(view === 'home' && !isLiv() && !document.querySelector('#rlHome')){
        const seen = new Set(), L = S.moves.filter(m => (late(m) || ctAlert(m)) && (!m.ord || (seen.has(m.ord) ? false : seen.add(m.ord)))).sort((a, b) => (late(b) - late(a)) || (dayOfDel(a) < dayOfDel(b) ? -1 : 1));
        if(L.length){ const M = $('#main'), row = m => { const lv = liv(m.liv);
            const why = late(m) ? (m.postponed ? 'Reportée · raison : ' + (m.postponeReason || '—') : `Prévue ${dAbs(dayOfDel(m))} · aucune raison donnée`) : '';
            return `<div class="it" style="flex-direction:column;align-items:stretch;gap:6px"><div class="m" style="min-width:0"><div class="t" style="white-space:normal">${esc(m.client || 'Client')} · ${esc(prods(m))}${m.rl ? `<span class="rlTag ${m.rlSeen ? 'seen' : ''}">${m.rlSeen ? 'Relancé · vu' : 'Relancé'}</span>` : ''}</div><div class="d" style="white-space:normal">${esc(orderedTxt(m))} · ${esc(lv ? lv.name : '—')}<br><span style="color:${m.ct ? 'inherit' : 'var(--bad,#dc2626)'}">${esc(ctTxt(m))}</span>${why ? `<br><span style="color:${m.postponed ? 'inherit' : 'var(--bad,#dc2626)'}">${esc(why)}</span>` : ''}</div></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-a="rlliv:${m.id}">Relancer</button><button class="btn" data-a="rlpass:${m.id}">Autre livreur</button></div></div>`; };
          const html = `<div class="card" id="rlHome" style="margin-bottom:12px;border:2px solid #f59e0b"><b>${L.length} livraison(s) à surveiller</b><div class="note">En retard, ou cliente pas encore contactée par le livreur.</div><div class="list" style="margin-top:8px">${L.slice(0, 8).map(row).join('')}</div>${L.length > 8 ? `<p class="note" style="margin-top:6px">… et ${L.length - 8} autre(s), dans Ventes.</p>` : ''}</div>`;
          const anchor = M.querySelector(':scope > .card, :scope > .sec, :scope > div');
          if(anchor) anchor.insertAdjacentHTML('beforebegin', html); else M.insertAdjacentHTML('afterbegin', html); }
      }
    }catch(e){ console.error(e); }
    return out; };

  // Rapport : sérieux de chaque livreur sur la semaine choisie
  if(typeof vRapport === 'function'){ const VR2 = vRapport;
    vRapport = function(){ let h = VR2.apply(this, arguments); try{ const [a, b] = weekRange(rapWeek), inR = d => d && d >= a && d <= b;
      const rows = S.livreurs.map(l => { const V = S.moves.filter(m => m.type === 'vente' && m.liv === l.id && m.status !== 'annule' && inR(m.date) && (!m.ord || m.ord === m.id || !S.moves.some(x => x.id === m.ord)));
        const done = V.filter(m => m.status === 'livre'), ok = done.filter(m => !num(m.postponed) && !m.rl), rep = V.filter(m => num(m.postponed) > 0).length, rl = V.filter(m => m.rl).length;
        const taken = S.moves.filter(m => m.type === 'vente' && (m.ra || []).some(r => r.from === l.id && inR(dayOf(r.at))) && (!m.ord || m.ord === m.id || !S.moves.some(x => x.id === m.ord))).length;
        const dl = V.filter(m => m.ct && m.ts).map(m => (Date.parse(m.ct) - Math.max(m.ts, (d => { d.setHours(8, 0, 0, 0); return d.getTime(); })(new Date(m.ts)))) / 60000).filter(x => x >= 0);
        const avg = dl.length ? Math.round(dl.reduce((t, x) => t + x, 0) / dl.length) : null;
        return {l, n:V.length, done:done.length, ok:ok.length, rep, rl, taken, avg}; }).filter(r => r.n || r.taken);
      if(rows.length){ const card = `<div class="card" id="serieux" style="margin:12px 0"><b>Sérieux des livreurs</b><div class="note" style="margin-bottom:6px">Sur la période choisie</div>${rows.map(r => `<div style="padding:8px 0;border-top:1px solid var(--line)"><b>${esc(r.l.name)}</b> <span class="note">${esc(r.l.city || '')}</span>
          <div class="dl"><span>Livrées</span><span class="num">${r.done} / ${r.n}</span></div><div class="dl"><span>Livrées sans retard</span><span class="num">${r.ok}</span></div>
          <div class="dl"><span>Reportées</span><span class="num">${r.rep}</span></div><div class="dl"><span>Relancées</span><span class="num">${r.rl}</span></div>
          <div class="dl"><span>Commandes retirées</span><span class="num" style="${r.taken ? 'color:var(--bad,#dc2626)' : ''}">${r.taken}</span></div>
          ${r.avg !== null ? `<div class="dl"><span>Contacte le client en</span><span class="num">${r.avg < 60 ? r.avg + ' min' : Math.floor(r.avg / 60) + ' h ' + String(r.avg % 60).padStart(2, '0')}</span></div>` : ''}</div>`).join('')}</div>`;
        h += card; } }catch(e){ console.error(e); } return h; }; }
})();
