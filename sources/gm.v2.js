
/* ---------- Répertoire clients par période (rangé par date de commande) + Message groupé : liste de diffusion WhatsApp, envoi rapide, suivi « prévenu » ---------- */
(function(){
  if(typeof vClients !== 'function' || typeof clientRows !== 'function' || typeof A === 'undefined') return;
  const GM_PRO = false; // pour toutes les formules (décision du 14 déc.)
  let cFrom = '', cTo = '';
  const rangeOn = () => !!(cFrom || cTo), inR = (d, a, b) => !!d && (!a || d >= a) && (!b || d <= b);
  const idx = () => new Map(S.moves.map(m => [m.id, m]));
  const two = n => String(n).padStart(2, '0'), hmOf = t => { const d = new Date(t); return isNaN(d) ? '' : two(d.getHours()) + ' h ' + two(d.getMinutes()); };
  const ordersOf = (c, ix, a, b) => c.moves.concat(c.annIds).map(id => ix.get(id)).filter(m => m && (!(a || b) || inR(m.date, a, b)));
  const lastOf = (c, ix, a, b) => ordersOf(c, ix, a, b).sort((x, y) => (y.date || '').localeCompare(x.date || '') || (y.ts || 0) - (x.ts || 0))[0] || null;
  const shop = () => S.settings.shop || (ONLINE && ONLINE.shop && ONLINE.shop.name) || 'Notre boutique';
  const mStart = (k = 0) => { const d = new Date(today() + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() + k); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-01'; };
  const PRESETS = {tout:['', ''], jour:[today(), today()], sept:[addDays(today(), -6), today()], mois:[mStart(0), today()], mprec:[mStart(-1), addDays(mStart(0), -1)]};
  const perTxt = (a, b) => !a && !b ? 'depuis le début' : a === b ? 'le ' + dAbs(a, 1) : `du ${a ? dAbs(a) : 'début'} au ${b ? dAbs(b) : "aujourd'hui"}`;

  // --- Journal des messages reçus par chaque client
  const logOf = key => ((S.settings.cmsg || {})[key] || []);
  const logAdd = (keys, label) => { S.settings.cmsg = S.settings.cmsg || {}; const d = today(), h = hmOf(Date.now());
    keys.forEach(k => { const L = (S.settings.cmsg[k] || []).concat([{d, h, t:label}]); S.settings.cmsg[k] = L.slice(-8); }); save(); };
  const sentToday = (key, label) => logOf(key).some(x => x.d === today() && x.t === label);

  // --- Liste des clients : filtre par période et rangement par date
  const cf0 = clientFiltered;
  clientFiltered = function(all){ let L = cf0.apply(this, arguments); if(rangeOn()){ const ix = idx(); L = L.filter(c => ordersOf(c, ix, cFrom, cTo).length); } return L; };
  const cr0 = clientRows;
  clientRows = function(list){ if(!list) list = clientFiltered(); if(!list.length) return cr0(list); const ix = idx(), g = new Map();
    list.forEach(c => { const m = lastOf(c, ix, cFrom, cTo), d = (m && m.date) || c.last || c.lastAnn || ''; if(!g.has(d)) g.set(d, []); g.get(d).push({c, m}); });
    return [...g.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([d, L]) => `<div class="gmDay">${esc(d ? dAbs(d, 1) : 'Sans date')} · ${L.length} client${L.length > 1 ? 's' : ''}</div>`
      + cr0(L.sort((x, y) => ((y.m && y.m.ts) || 0) - ((x.m && x.m.ts) || 0)).map(o => o.c))).join(''); };
  const v0 = vClients;
  vClients = function(){ let h = v0.apply(this, arguments); try{ if(typeof clientTab !== 'undefined' && clientTab === 'promesses') return h;
      const i = h.indexOf('<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><b style="font-size:14px">📅'), j = h.indexOf('<input class="search"');
      const n = clientFiltered().length, pk = Object.entries(PRESETS).find(([k, [a, b]]) => a === cFrom && b === cTo);
      const ui = `<div class="card" id="cRange" style="margin-bottom:10px;padding:10px 12px"><b style="font-size:14px">Clients qui ont commandé</b>
        <div class="chips" style="margin:8px 0 6px;flex-wrap:wrap">${[['tout', 'Toutes les dates'], ['jour', "Aujourd'hui"], ['sept', '7 derniers jours'], ['mois', 'Ce mois'], ['mprec', 'Mois dernier']].map(([k, l]) => `<button class="chip ${pk && pk[0] === k ? 'on' : ''}" data-a="crange:${k}">${l}</button>`).join('')}</div>
        <div class="row2"><label class="f" style="margin:0"><span>Du</span><input type="date" id="cFrom" max="${today()}" value="${esc(cFrom)}"></label><label class="f" style="margin:0"><span>Au</span><input type="date" id="cTo" max="${today()}" value="${esc(cTo)}"></label></div>
        <p class="note" style="margin:6px 0 0"><b>${n}</b> client(s) ${esc(perTxt(cFrom, cTo))}</p></div>`;
      if(i >= 0 && j > i) h = h.slice(0, i) + ui + h.slice(j); else if(j >= 0) h = h.slice(0, j) + ui + h.slice(j);
      const k = h.indexOf('<button class="btn block" style="margin-top:12px" data-a="clientcsv">');
      const btn = `<button class="btn primary block" style="margin-top:12px" data-a="gmopen">Message groupé à ces ${n} client(s)</button>`;
      h = k >= 0 ? h.slice(0, k) + btn + h.slice(k) : h + btn;
    }catch(e){ console.error(e); } return h; };
  try{ clientDay = ''; }catch(_){ }
  A.crange = v => { const p = PRESETS[v]; if(!p) return; [cFrom, cTo] = p; render(); };
  document.addEventListener('change', e => { const t = e.target; if(t && (t.id === 'cFrom' || t.id === 'cTo')){ if(t.id === 'cFrom') cFrom = t.value; else cTo = t.value; if(cFrom && cTo && cFrom > cTo) [cFrom, cTo] = [cTo, cFrom]; render(); } });

  // --- Message groupé
  const TPL = [
    ['arrive', 'Commande arrivée', "Bonjour {nom} 👋\n📦 Bonne nouvelle : votre commande ({produit}) est arrivée !\n📍 Passez au bureau pour récupérer votre colis : {adresse}\n🕘 {horaires}\n{reste}\nMerci pour votre confiance 🙏\n{boutique}"],
    ['route', 'En route', "Bonjour {nom} 👋\n🚚 Votre commande ({produit}) est en route. Nous vous prévenons dès son arrivée.\nMerci pour votre patience 🙏\n{boutique}"],
    ['retard', 'Retard', "Bonjour {nom} 👋\nVotre commande ({produit}) a un peu de retard. Toutes nos excuses 🙏 Nous vous prévenons dès qu'elle arrive.\n{boutique}"],
    ['promo', 'Promotion', "Bonjour {nom} 👋\n🎉 Promotion chez {boutique} cette semaine ! Répondez à ce message pour en profiter."],
    ['nouveau', 'Nouveautés', "Bonjour {nom} 👋\n✨ Nouveaux produits chez {boutique} ! Répondez à ce message pour voir les photos et les prix."],
    ['perso', 'Mon message', '']];
  const ST = [['tous', 'Tous'], ['attente', 'Commande en attente'], ['livre', 'Livrés'], ['annule', 'Ont annulé']];
  let GM = null;
  const tplTxt = k => { const sv = (S.settings.gmTpl || {})[k]; if(typeof sv === 'string') return sv; if(k === 'perso') return S.settings.gmPerso || ''; const t = TPL.find(x => x[0] === k); return t ? t[2] : ''; };
  const tplChanged = k => k !== 'perso' && typeof (S.settings.gmTpl || {})[k] === 'string' && S.settings.gmTpl[k] !== (TPL.find(x => x[0] === k) || [])[2];
  let tplT = 0; const tplKeep = (k, v) => { S.settings.gmTpl = S.settings.gmTpl || {}; S.settings.gmTpl[k] = v; if(k === 'perso') S.settings.gmPerso = v; clearTimeout(tplT); tplT = setTimeout(() => save(), 800); };
  const pendingOf = (c, ix) => c.moves.map(id => ix.get(id)).filter(m => m && (m.status === 'attente' || m.status === 'encours'));
  const fill = (msg, c, ix, generic) => { const P = pendingOf(c, ix), inPer = ordersOf(c, ix, GM.from, GM.to).filter(m => m.status !== 'annule'), src = P.length ? P : inPer;
    const prodTxt = generic ? '' : [...new Set(src.map(m => pname(m.pid) + (num(m.qty) > 1 ? ' × ' + m.qty : '')))].join(', ');
    const due = {}; P.forEach(m => { const cur = m.cur || '$'; due[cur] = (due[cur] || 0) + num(m.price) * num(m.qty); });
    const reste = generic ? '' : Object.entries(due).filter(([, v]) => v > 0).map(([cur, v]) => amt(v, cur)).join(' + ');
    const V = {nom:generic ? '' : (c.name || '').trim(), produit:prodTxt, boutique:shop(), adresse:S.settings.gmAddr || '', horaires:S.settings.gmHours || '', reste:reste ? '💵 Reste à payer : ' + reste : ''};
    return String(msg).split('\n').filter(l => !['adresse', 'horaires', 'reste'].some(k => l.includes('{' + k + '}') && !V[k])).join('\n')
      .replace(/\{(nom|produit|boutique|adresse|horaires|reste)\}/g, (_, k) => V[k]).replace(/ \(\)/g, '').replace(/Bonjour +👋/g, 'Bonjour 👋')
      .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/ {2,}/g, ' ').trim(); };
  const pool = () => { const ix = idx(); return clientsList().filter(c => phoneNorm(c.phone).length >= 9).filter(c => { const O = ordersOf(c, ix, GM.from, GM.to); if(!O.length) return false;
      if(GM.pid && !O.some(m => m.pid === GM.pid)) return false;
      if(GM.st === 'attente') return O.some(m => m.status === 'attente' || m.status === 'encours'); if(GM.st === 'livre') return O.some(m => m.status === 'livre'); if(GM.st === 'annule') return O.some(m => m.status === 'annule'); return true; })
    .map(c => ({c, m:lastOf(c, ix, GM.from, GM.to)})).sort((x, y) => ((y.m && y.m.date) || '').localeCompare((x.m && x.m.date) || '') || ((y.m && y.m.ts) || 0) - ((x.m && x.m.ts) || 0)).map(o => o.c); };
  const chosen = () => pool().filter(c => !GM.off.has(c.key) && !(GM.skip && sentToday(c.key, GM.label)));
  function gmSheet(){ GM = GM || {from:cFrom, to:cTo, st:'tous', pid:'', off:new Set(), tpl:'arrive', msg:tplTxt('arrive'), label:TPL[0][1], skip:true};
    const P = pool(), C = chosen(), prods = [...new Set(clientsList().flatMap(c => Object.keys(c.prods)))].map(id => prod(id)).filter(Boolean).sort(byName);
    const vdone = S.settings.gmVcf || {}, nNew = C.filter(c => !vdone[c.key]).length, listName = `Clients ${perTxt(GM.from, GM.to)}`.slice(0, 40), ix = idx();
    const needAH = /\{adresse\}|\{horaires\}/.test(GM.msg);
    sheet('Message groupé', `<p class="note" style="margin-bottom:10px">Un message à plusieurs clients en une fois : par la liste de diffusion WhatsApp, ou un par un à leur nom.</p>
      <div class="sec" style="margin-top:0"><h2>1. Qui ?</h2></div>
      <div class="row2"><label class="f"><span>Du</span><input type="date" id="gmFrom" value="${esc(GM.from)}"></label><label class="f"><span>Au</span><input type="date" id="gmTo" value="${esc(GM.to)}"></label></div>
      <div class="row2">${field('Commandes', `<select id="gmSt">${ST.map(([k, l]) => `<option value="${k}" ${GM.st === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}${field('Produit', `<select id="gmP"><option value="">Tous les produits</option>${prods.map(p => `<option value="${p.id}" ${GM.pid === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`)}</div>
      <details class="card" style="margin-bottom:8px"><summary style="cursor:pointer"><b>${C.length}</b> client(s) choisi(s) sur ${P.length} · voir, décocher</summary>
        <div style="display:flex;gap:12px;margin:8px 0"><button type="button" class="link" id="gmAll">Tout cocher</button><button type="button" class="link" id="gmNone">Tout décocher</button></div>
        <div class="list" id="gmList">${P.map(c => { const m = lastOf(c, ix, GM.from, GM.to), done = sentToday(c.key, GM.label);
          return `<label class="it" style="gap:10px"><input type="checkbox" data-k="${esc(c.key)}" ${!GM.off.has(c.key) ? 'checked' : ''} style="width:20px;height:20px;min-height:0"><div class="m" style="min-width:0"><div class="t">${esc(c.name || 'Sans nom')}</div><div class="d">${esc(c.phone)}${m ? ' · ' + esc(dAbs(m.date)) + (m.ts ? ' à ' + hmOf(m.ts) : '') : ''}${done ? ' · <b>déjà prévenu aujourd\'hui</b>' : ''}</div></div></label>`; }).join('') || '<div class="empty">Aucun client avec numéro pour ce choix</div>'}</div></details>
      <label class="f" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="gmSkip" ${GM.skip ? 'checked' : ''} style="width:auto"><span>Ne pas renvoyer « ${esc(GM.label)} » à ceux déjà prévenus aujourd'hui</span></label>
      <div class="sec"><h2>2. Quel message ?</h2></div>
      <div class="chips" id="gmTpl" style="flex-wrap:wrap;margin-bottom:8px">${TPL.map(([k, l]) => `<button type="button" class="chip ${GM.tpl === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div>
      ${field('Message', `<textarea id="gmMsg" style="min-height:170px">${esc(GM.msg)}</textarea>`, '{nom} {produit} {reste} {adresse} {horaires} {boutique} : remplis tout seuls pour chaque client. Vos changements sont gardés pour la prochaine fois.')}
      <button type="button" class="link" id="gmReset" style="margin:-6px 0 12px;${tplChanged(GM.tpl) ? '' : 'display:none'}">Remettre le message d'origine</button>
      <div id="gmAH" style="${needAH ? '' : 'display:none'}"><div class="row2">${field('Adresse du bureau', `<input id="gmAddr" value="${esc(S.settings.gmAddr || '')}" placeholder="Ex : Av. du Commerce 12, Gombe">`)}${field('Horaires', `<input id="gmHours" value="${esc(S.settings.gmHours || '')}" placeholder="Ex : Lundi à samedi, 9 h – 17 h">`)}</div></div>
      <div class="card" style="margin-bottom:12px;white-space:pre-line;font-size:14px" id="gmPrev"></div>
      <div class="sec"><h2>3. Envoyer</h2></div>
      <div class="card" style="margin-bottom:10px"><b>Tous d'un coup : liste de diffusion WhatsApp</b>
        <p class="note" style="margin:4px 0 8px">Le même message part chez tous. Seuls les clients qui ont enregistré votre numéro le reçoivent.</p>
        <button type="button" class="btn block" id="gmVcf">a) ${nNew ? `Ajouter ${nNew} nouveau(x) client(s) à mes contacts` : 'Tous sont déjà dans vos contacts'}</button>
        <details style="margin:8px 0"><summary class="note" style="cursor:pointer">b) Créer ou compléter la liste dans WhatsApp (guide)</summary><ol class="note" style="margin:6px 0 0 18px;line-height:1.6"><li>Ouvrez <b>WhatsApp Business</b>, puis <b>Discussions</b>.</li><li>Touchez <b>⋮</b> en haut, puis <b>Nouvelle diffusion</b>.</li><li>Cherchez « <b>· ${esc(shop())}</b> » et cochez vos clients, puis <b>✓</b>.</li><li>Donnez à la liste le nom : <b>${esc(listName)}</b>.</li><li>Les fois suivantes, ouvrez cette liste et ajoutez seulement les nouveaux.</li></ol></details>
        <button type="button" class="btn wa block" id="gmBc">c) Ouvrir WhatsApp avec le message</button>
        <button type="button" class="btn block" id="gmMark" style="margin-top:8px">d) C'est envoyé : marquer ${C.length} client(s) « prévenu »</button></div>
      <div class="card"><b>Un par un, à leur nom (envoi rapide)</b><p class="note" style="margin:4px 0 8px">Pour les clients qui n'ont pas enregistré votre numéro : WhatsApp s'ouvre sur chaque client, avec le message prêt.</p>
        <button type="button" class="btn primary block" id="gmOne">Commencer (${C.length} client(s))</button></div>`);
    const prev = () => { const c = chosen()[0]; $('#gmPrev').textContent = c ? 'Aperçu pour ' + (c.name || c.phone) + ' :\n\n' + fill(GM.msg, c, idx(), false) : 'Aperçu : choisissez au moins un client.'; };
    const again = () => { const sc = $('#ov .sh-b') || $('#shb'), y = sc ? sc.scrollTop : 0; gmSheet(); const s2 = $('#ov .sh-b') || $('#shb'); if(s2) s2.scrollTop = y; };
    $('#gmFrom').onchange = e => { GM.from = e.target.value; again(); }; $('#gmTo').onchange = e => { GM.to = e.target.value; again(); };
    $('#gmSt').onchange = e => { GM.st = e.target.value; again(); }; $('#gmP').onchange = e => { GM.pid = e.target.value; again(); };
    $('#gmList').onchange = e => { const k = e.target.dataset.k; if(!k) return; if(e.target.checked) GM.off.delete(k); else GM.off.add(k); again(); };
    $('#gmAll').onclick = () => { GM.off.clear(); again(); }; $('#gmNone').onclick = () => { pool().forEach(c => GM.off.add(c.key)); again(); };
    $('#gmSkip').onchange = e => { GM.skip = e.target.checked; again(); };
    $('#gmTpl').onclick = e => { const b = e.target.closest('[data-t]'); if(!b) return; const t = TPL.find(x => x[0] === b.dataset.t); GM.tpl = t[0]; GM.label = t[1]; GM.msg = tplTxt(t[0]); again(); };
    $('#gmMsg').oninput = e => { GM.msg = e.target.value; tplKeep(GM.tpl, GM.msg); $('#gmReset').style.display = tplChanged(GM.tpl) ? '' : 'none'; $('#gmAH').style.display = /\{adresse\}|\{horaires\}/.test(GM.msg) ? '' : 'none'; prev(); };
    $('#gmReset').onclick = () => { const t = TPL.find(x => x[0] === GM.tpl); if(!t) return; if(S.settings.gmTpl) delete S.settings.gmTpl[GM.tpl]; save(); GM.msg = t[2]; again(); toast("Message d'origine remis"); };
    const keepAH = () => { const a = $('#gmAddr').value.trim(), h = $('#gmHours').value.trim(); if(a !== (S.settings.gmAddr || '') || h !== (S.settings.gmHours || '')){ S.settings.gmAddr = a; S.settings.gmHours = h; save(); } prev(); };
    $('#gmAddr').oninput = keepAH; $('#gmHours').oninput = keepAH;
    $('#gmVcf').onclick = async () => { const L = chosen(), V = S.settings.gmVcf || {}, N = L.filter(c => !V[c.key]), use = N.length ? N : L; if(!use.length) return toast('Aucun client choisi');
      const txt = window.__vcf ? window.__vcf.vcf(use, '· ' + shop()) : use.map(c => ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + (c.name || 'Client') + ' · ' + shop(), 'TEL;TYPE=CELL:+' + phoneNorm(c.phone), 'END:VCARD'].join('\r\n')).join('\r\n');
      const bl = new Blob([txt], {type:'text/vcard'}), name = 'clients-' + today() + '.vcf';
      let ok = false; try{ const f = new File([bl], name, {type:'text/vcard'}); if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); ok = true; } }catch(_){ }
      if(!ok){ const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
      S.settings.gmVcf = Object.assign(S.settings.gmVcf || {}, Object.fromEntries(use.map(c => [c.key, today()]))); save(); toast(use.length + ' contact(s) prêts : ouvrez le fichier pour les ajouter'); };
    $('#gmBc').onclick = () => { const c = chosen()[0]; if(!c) return toast('Aucun client choisi'); const t = fill(GM.msg, c, idx(), true); try{ navigator.clipboard && navigator.clipboard.writeText(t); }catch(_){ }
      window.open('https://wa.me/?text=' + encodeURIComponent(typeof waSafe === 'function' ? waSafe(t) : t), '_blank', 'noopener'); toast('Choisissez votre liste de diffusion dans WhatsApp'); };
    $('#gmMark').onclick = async () => { const L = chosen(); if(!L.length) return toast('Aucun client choisi'); if(!await ask(`Marquer <b>${L.length}</b> client(s) comme prévenus « ${esc(GM.label)} » aujourd'hui ?`, 'Confirmer', false)) return;
      logAdd(L.map(c => c.key), GM.label); toast(L.length + ' client(s) marqués prévenus'); again(); };
    $('#gmOne').onclick = () => { const L = chosen(); if(!L.length) return toast('Aucun client choisi'); GM.q = L.map(c => c.key); GM.sent = {}; gmOneList(); };
    prev();
  }
  function gmOneList(){ const ix = idx(), all = clientsList(), L = GM.q.map(k => all.find(c => c.key === k)).filter(Boolean), n = L.filter(c => GM.sent[c.key]).length, nx = L.find(c => !GM.sent[c.key]);
    sheet('Envoi rapide', `<div class="card" style="margin-bottom:12px"><b>${n} / ${L.length} envoyé(s)</b> · « ${esc(GM.label)} »<div style="height:8px;border-radius:6px;background:var(--line,#e5e7eb);margin-top:8px;overflow:hidden"><div style="height:100%;width:${L.length ? Math.round(n / L.length * 100) : 0}%;background:var(--brand)"></div></div></div>
      ${nx ? `<a class="btn wa block" id="gmNext" href="${waLink(nx.phone, fill(GM.msg, nx, ix, false))}" target="_blank" rel="noopener" data-k="${esc(nx.key)}">Envoyer au suivant : ${esc(nx.name || nx.phone)}</a>` : `<p class="note" style="margin-bottom:10px"><b>Terminé ✓</b> Tous les clients ont été prévenus.</p>`}
      <div class="list" style="margin-top:12px">${L.map(c => `<div class="it" style="cursor:default"><div class="ic ${GM.sent[c.key] ? 'c-in' : 'c-out'}">${GM.sent[c.key] ? '✓' : esc(initials(c.name || '?'))}</div><div class="m"><div class="t">${esc(c.name || 'Sans nom')}</div><div class="d">${esc(c.phone)}</div></div><a class="btn sm ${GM.sent[c.key] ? '' : 'wa'}" data-k="${esc(c.key)}" href="${waLink(c.phone, fill(GM.msg, c, ix, false))}" target="_blank" rel="noopener">${GM.sent[c.key] ? 'Renvoyer' : 'Envoyer'}</a></div>`).join('')}</div>
      <button class="btn block" style="margin-top:12px" id="gmBack">Retour au message</button>`);
    $('#ov').querySelectorAll('a[data-k]').forEach(a => a.addEventListener('click', () => { const k = a.dataset.k; if(!GM.sent[k]){ GM.sent[k] = 1; logAdd([k], GM.label); } setTimeout(gmOneList, 500); }));
    $('#gmBack').onclick = () => gmSheet();
  }
  const open = () => { GM = null; gmSheet(); };
  A.gmopen = GM_PRO && typeof proRun === 'function' ? proRun('Le message groupé', open) : open;
  try{ relGroupSheet = () => { GM = null; gmSheet(); }; }catch(_){ }

  // --- Fiche client : messages reçus
  const cs0 = clientSheet;
  clientSheet = function(key){ const out = cs0.apply(this, arguments); try{ const L = logOf(key); const c = $('#shb .card'); if(!c) return out;
      c.insertAdjacentHTML('afterend', `<div class="card" style="margin-bottom:12px"><b>Messages reçus</b>${L.length ? L.slice().reverse().map(x => `<div class="dl"><span>${esc(x.t)}</span><span>${esc(dAbs(x.d))}${x.h ? ' à ' + esc(x.h) : ''}</span></div>`).join('') : '<p class="note" style="margin:4px 0 0">Aucun message groupé envoyé à ce client.</p>'}</div>`);
    }catch(_){ } return out; };

  // --- Premier achat : inviter le client à enregistrer le numéro (pour recevoir la liste de diffusion)
  if(typeof receiptClient === 'function'){ const rc0 = receiptClient;
    receiptClient = function(m){ let t = rc0.apply(this, arguments); try{ if(m && m.phone && typeof t === 'string'){ const k = phoneNorm(m.phone), c = clientsList().find(x => x.key === k);
        if(c && c.n <= 1 && !/Enregistrez notre numéro/.test(t)) t += '\n\n📲 Enregistrez notre numéro pour recevoir nos nouvelles : arrivées de commandes, promotions.'; } }catch(_){ } return t; }; }

  const css = document.createElement('style');
  css.textContent = `.gmDay{font-size:12px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;padding:12px 4px 6px}.gmDay:first-child{padding-top:2px}`;
  document.head.appendChild(css);
})();
