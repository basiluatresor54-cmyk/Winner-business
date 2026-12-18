
/* ---------- Accueil : une seule liste « À faire aujourd'hui », triée par urgence ---------- */
(function(){
  if(typeof render !== 'function' || typeof A === 'undefined') return;
  const OPEN = m => !!(m && m.type === 'vente' && (m.status === 'attente' || m.status === 'encours'));
  const dDel = m => m.ddate || m.date || '';
  const two = n => String(n).padStart(2, '0'), hm = t => { const d = new Date(t); return isNaN(d) ? '' : two(d.getHours()) + ' h ' + two(d.getMinutes()); };
  const prodsOf = m => { try{ const L = orderLines(m); return (L && L.length ? L : [m]).map(x => pname(x.pid) + ' × ' + x.qty).join(', '); }catch(_){ return pname(m.pid); } };
  const noEmo = t => String(t).replace(/^[\s\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]+/u, '');
  const okKey = () => 'stock_todo_ok_' + today();
  const okGet = () => { try{ return JSON.parse(localStorage.getItem(okKey()) || '{}'); }catch(_){ return {}; } };
  const hash = s => { let h = 0; for(const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return 'h' + (h >>> 0).toString(36); };
  let ALERTS = [], more = false;

  // Les alertes existantes (argent chez un livreur, stock bas, crédits, rappels…) rejoignent la liste
  if(typeof alertsCard === 'function'){ const ac0 = alertsCard;
    alertsCard = function(){ const h = ac0.apply(this, arguments); ALERTS = []; try{ const re = /data-a="([^"]*)">([\s\S]*?) ›<\/button>/g; let m; while((m = re.exec(h))) ALERTS.push([m[1], m[2]]); }catch(_){ }
      return ALERTS.length ? '' : h; }; }

  const items = () => { const out = [], t = today(), seen = new Set(), ok = okGet(), cm = S.settings.cmsg || {};
    let all = null; const cl = () => all || (all = new Map((typeof clientsList === 'function' ? clientsList() : []).map(c => [c.key, c])));
    // 1. clients pas satisfaits
    Object.entries(cm).forEach(([k, L]) => { if(!L.some(x => x.r === 'ko' && !x.rr)) return; const c = cl().get(k);
      out.push({p:0, c:'r', t:`Client pas satisfait : ${c ? c.name || c.phone : k}`, d:'Réglez le problème vite, avant qu\'il parle mal de vous.', a:[[`client:${k}`, 'Ouvrir'], [`koresolve:${encodeURIComponent(k)}`, 'Réglé']]}); });
    // 2. livraisons en retard, puis clientes pas encore contactées
    S.moves.forEach(m => { if(!OPEN(m) || !m.liv) return; const late = dDel(m) && dDel(m) < t, ct = typeof window.ctAlertOf === 'function' && window.ctAlertOf(m); if(!late && !ct) return;
      const k = m.ord || m.id; if(seen.has(k)) return; seen.add(k); const L = liv(m.liv);
      const why = late ? (num(m.postponed) ? 'reportée · ' + (m.postponeReason || '') : 'aucune raison donnée') : (m.ts ? 'commandée à ' + hm(m.ts) : '');
      out.push({p:late ? 1 : 2, c:late ? 'o' : 'r', t:`${late ? 'Livraison en retard' : 'Pas encore contactée'} : ${m.client || 'Client'}`, d:`${prodsOf(m)} · ${L ? L.name : '—'}${late ? ' · prévue ' + dAbs(dDel(m)) : ''} · ${why}${m.ct ? '' : ' · cliente pas encore contactée'}${m.rl ? (m.rlSeen ? ' · Relancé, vu' : ' · Relancé') : ''}`,
        a:[[`rlliv:${m.id}`, 'Relancer'], [`rlpass:${m.id}`, 'Autre livreur']]}); });
    // 3. rendez-vous de clients qui n'ont pas encore commandé
    S.moves.forEach(p => { if(p.type !== 'prospect' || p.done || !p.rdv || p.rdv > t) return; const c = cl().get(phoneNorm(p.phone) || (typeof norm0 === 'function' ? norm0(p.client) : '')); if(c && (c.n || c.nAnn)) return;
      out.push({p:3, c:'b', t:`Rendez-vous : ${p.client || p.phone}`, d:(p.ipid ? 'intéressé(e) : ' + pname(p.ipid) : '') + (p.note ? (p.ipid ? ' · ' : '') + p.note : ''), wa:[p.phone, `Bonjour ${p.client || ''} 👋\n${p.ipid ? 'Vous nous aviez demandé ' + pname(p.ipid) + '. ' : ''}Voulez-vous passer commande aujourd'hui ? 😊`], a:[['crmpros', 'Voir']]}); });
    // 4. autres alertes de l'application (sauf les retards, déjà listés)
    ALERTS.forEach(([a, txt]) => { const tx = noEmo(txt.replace(/<[^>]+>/g, '')); if(/livraison\(s\) en retard/.test(tx)) return; const id = hash(a + tx); if(ok[id]) return;
      out.push({p:/n'a pas versé|retard de paiement|Rappel/.test(tx) ? 1 : 4, c:/rupture|n'a pas versé|retard/.test(tx) ? 'o' : 'b', t:tx, d:'', a:[[a, 'Voir']], done:id}); });
    // 5. suivis du jour
    const nf = typeof window.__fuList === 'function' ? window.__fuList().length : 0;
    if(nf) out.push({p:5, c:'g', t:`Suivis du jour : ${nf} client(s)`, d:'Remerciements, suivis et relances, prêts à envoyer', a:[['fuopen', 'Commencer']]});
    (window.__todoExtra || []).forEach(f => { try{ out.push(...(f() || [])); }catch(e){ console.error(e); } });
    return out.sort((x, y) => x.p - y.p); };

  const row = it => `<div class="tdIt"><span class="tdDot ${it.c}"></span><div class="tdM"><div class="tdT">${esc(it.t)}</div>${it.d ? `<div class="tdD">${esc(it.d)}</div>` : ''}
      <div class="tdA">${it.wa && it.wa[0] ? `<a class="btn sm wa" href="${waLink(it.wa[0], it.wa[1])}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${it.a.map(([a, l], i) => `<button class="btn sm ${i === 0 ? 'primary' : ''}" data-a="${esc(a)}">${esc(l)}</button>`).join('')}${it.done ? `<button class="btn sm" data-a="todook:${it.done}" title="Marquer comme fait">Fait</button>` : ''}</div></div></div>`;
  const card = () => { const L = items(), show = more ? L : L.slice(0, 6);
    if(!L.length) return `<div class="card" id="todoHome" style="margin-bottom:12px;display:flex;align-items:center;gap:10px"><span class="tdDot g"></span><div><b>Rien d'urgent aujourd'hui</b><div class="note">Toutes les livraisons et relances sont à jour.</div></div></div>`;
    return `<div class="card" id="todoHome" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><b style="font-size:17px;flex:1">À faire aujourd'hui</b><span class="pill p-attente">${L.length}</span></div>
      <div class="note" style="margin-bottom:6px">Le plus urgent en premier.</div>${show.map(row).join('')}
      ${L.length > 6 ? `<button class="link" style="margin-top:8px" data-a="todomore">${more ? 'Voir moins' : 'Voir les ' + (L.length - 6) + ' autres'}</button>` : ''}</div>`; };
  A.todomore = () => { more = !more; render(); };
  A.todook = id => { const o = okGet(); o[id] = 1; try{ localStorage.setItem(okKey(), JSON.stringify(o)); }catch(_){ } render(); toast('Noté comme fait pour aujourd\'hui'); };

  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{
      if(view === 'home' && !(typeof ONLINE !== 'undefined' && ONLINE.role === 'livreur')){ const M = $('#main'); if(M && !M.querySelector('#todoHome')){
          ['#rlHome', '#crmHome'].forEach(s => { const e = M.querySelector(s); if(e) e.remove(); });
          const gs = M.querySelector('[data-a="gsearch"]'), gsDiv = gs ? [...M.children].find(c => c.contains(gs)) : null, cv = M.querySelector(':scope > .cover');
          if(gsDiv) gsDiv.insertAdjacentHTML('afterend', card()); else if(cv) cv.insertAdjacentHTML('afterend', card()); else M.insertAdjacentHTML('afterbegin', card()); } }
    }catch(e){ console.error(e); } return out; };

  const css = document.createElement('style');
  css.textContent = `.tdIt{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--line,#e5e7eb)}.tdIt:first-of-type{border-top:0}
    .tdDot{flex:0 0 auto;width:10px;height:10px;border-radius:50%;margin-top:6px}.tdDot.r{background:#dc2626}.tdDot.o{background:#f59e0b}.tdDot.b{background:#3b82f6}.tdDot.g{background:#16a34a}
    .tdM{flex:1;min-width:0}.tdT{font-weight:700;font-size:15px}.tdD{font-size:13px;color:var(--muted);margin-top:2px}.tdA{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;margin-top:8px}`;
  document.head.appendChild(css);
})();
