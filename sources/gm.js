
/* ---------- Répertoire clients par période (rangé par date de commande) + Message groupé : liste de diffusion WhatsApp, envoi rapide, suivi « prévenu » ---------- */
(function(){
  if(typeof vClients !== 'function' || typeof clientRows !== 'function' || typeof A === 'undefined') return;
  const GM_PRO = false; // pour toutes les formules (décision du 14 déc.)
  let cFrom = '', cTo = '', cCat = '';
  const rangeOn = () => !!(cFrom || cTo), inR = (d, a, b) => !!d && (!a || d >= a) && (!b || d <= b);
  const idx = () => new Map(S.moves.map(m => [m.id, m]));
  const two = n => String(n).padStart(2, '0'), hmOf = t => { const d = new Date(t); return isNaN(d) ? '' : two(d.getHours()) + ' h ' + two(d.getMinutes()); };
  const isCmd = m => m && m.type === 'cmd';
  // Statut commun : vente (status) ou commande import (étape)
  const stOf = m => isCmd(m) ? (m.step === 'livre' ? 'livre' : m.step === 'annule' ? 'annule' : 'attente') : m.status;
  const isPend = m => { const s = stOf(m); return s === 'attente' || s === 'encours'; };
  const ordersOf = (c, ix, a, b) => c.moves.concat(c.annIds).map(id => ix.get(id)).filter(m => m && (!(a || b) || inR(m.date, a, b)));
  const lastOf = (c, ix, a, b) => ordersOf(c, ix, a, b).sort((x, y) => (y.date || '').localeCompare(x.date || '') || (y.ts || 0) - (x.ts || 0))[0] || null;
  const shop = () => S.settings.shop || (ONLINE && ONLINE.shop && ONLINE.shop.name) || 'Notre boutique';
  const mStart = (k = 0) => { const d = new Date(today() + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() + k); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-01'; };
  const PRESETS = {tout:['', ''], jour:[today(), today()], sept:[addDays(today(), -6), today()], mois:[mStart(0), today()], mprec:[mStart(-1), addDays(mStart(0), -1)]};
  const perTxt = (a, b) => !a && !b ? 'depuis le début' : a === b ? 'le ' + dAbs(a, 1) : `du ${a ? dAbs(a) : 'début'} au ${b ? dAbs(b) : "aujourd'hui"}`;
  const quiet = () => { const h = new Date().getHours(); return h < 8 || h >= 20; };
  const quietNote = () => quiet() ? `<p class="note" style="margin:0 0 10px;color:var(--warn,#b45309)"><b>Il est ${hmOf(Date.now())}.</b> Pour ne pas déranger vos clients, il vaut mieux envoyer entre 8 h et 20 h.</p>` : '';
  const catOf = m => isCmd(m) ? 'Commandes import' : ((prod(m.pid) || {}).cat || '').trim() || 'Autres produits';
  const itemName = m => isCmd(m) ? (m.title || 'votre commande') : pname(m.pid);
  const dueOf = m => { if(isCmd(m)){ try{ const k = cmdCalc(m); return k.reste > 0 ? amtX(k.reste, k.cur) : ''; }catch(_){ return ''; } } const v = num(m.price) * num(m.qty); return v > 0 ? amt(v, m.cur || '$') : ''; };

  // --- Les commandes import (type 'cmd') comptent aussi dans le répertoire des clients
  if(typeof clientsList === 'function'){ const cl0 = clientsList;
    clientsList = function(){ const L = cl0.apply(this, arguments); try{ const C = S.moves.filter(isCmd); if(!C.length) return L;
        const map = new Map(L.map(c => [c.key, c]));
        C.forEach(m => { const key = phoneNorm(m.phone) || norm0(m.client); if(!key) return;
          const c = map.get(key) || {key, name:'', phone:'', addr:'', n:0, q:0, total:0, last:'', lastPid:'', prods:{}, moves:[], annIds:[], nAnn:0, lastAnn:'', annPid:'', cmds:[]};
          c.cmds = c.cmds || [];
          if(m.step === 'annule'){ c.nAnn++; c.annIds.push(m.id); if(!c.name) c.name = m.client || ''; if(!c.phone) c.phone = m.phone || ''; map.set(key, c); return; }
          c.n++; c.q += num(m.qty) || 1; c.moves.push(m.id); c.cmds.push(m.title || '');
          if(m.step === 'livre'){ try{ const k = cmdCalc(m); c.total += usdOf(k.total, k.cur); }catch(_){ } }
          if((m.date || '') >= (c.last || '')){ c.last = m.date || ''; c.name = m.client || c.name; c.phone = m.phone || c.phone; c.addr = m.addr || c.addr; }
          map.set(key, c); });
        return [...map.values()]; }catch(e){ console.error(e); return L; } }; }

  // --- Journal des messages, réponses, notes, « ne plus recevoir »
  const logOf = key => ((S.settings.cmsg || {})[key] || []);
  const logAdd = (keys, label) => { S.settings.cmsg = S.settings.cmsg || {}; const d = today(), h = hmOf(Date.now());
    keys.forEach(k => { const L = (S.settings.cmsg[k] || []).concat([{d, h, t:label}]); S.settings.cmsg[k] = L.slice(-8); }); save(); };
  const sentToday = (key, label) => logOf(key).some(x => x.d === today() && x.t === label);
  const recentMsg = key => logOf(key).some(x => x.d >= addDays(today(), -1));
  const isOut = key => !!((S.settings.optout || {})[key]) || !!(window.MK_OUT && window.MK_OUT(key));
  const RESP = [['ok', 'Satisfait'], ['ko', 'Pas satisfait'], ['none', 'Pas de réponse'], ['reco', 'A recommandé']];

  // --- Groupes automatiques de clients
  let SEGC = null;
  const segCtx = () => { const ix = idx(), L = clientsList(), tots = L.map(c => c.total).filter(v => v > 0).sort((a, b) => b - a);
    const vipMin = tots.length >= 5 ? Math.max(tots[Math.max(0, Math.floor(tots.length * 0.1) - 1)], 1) : Infinity; SEGC = {ix, vipMin}; return SEGC; };
  // Durée d'usage : le jour de « relance » du suivi de sa dernière commande (45 jours par défaut)
  const cycOf = (c, ix) => { const m = c.moves.map(id => ix.get(id)).filter(Boolean).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0]; const r = m ? fuCfg(catOf(m)).relance : ''; return r === '' || r == null ? 45 : num(r) || 45; };
  const pendOf = (c, ix) => c.moves.map(id => ix.get(id)).filter(m => m && isPend(m));
  const SEG = {
    nouveaux:(c, X) => c.n === 1 && daysSince(c.last) <= 30,
    vip:(c, X) => c.total >= X.vipMin,
    risque:(c, X) => { if(!c.n || pendOf(c, X.ix).length) return false; const d = daysSince(c.last), y = cycOf(c, X.ix); return d > y && d <= Math.max(y + 45, 90); },
    perdus:(c, X) => { if(!c.n || pendOf(c, X.ix).length) return false; const d = daysSince(c.last), y = cycOf(c, X.ix); return d > Math.max(y + 45, 90); },
    reportes:(c, X) => pendOf(c, X.ix).some(m => num(m.postponed) > 0)};
  const SEG_TXT = {nouveaux:'Nouveaux', fideles:'Fidèles', vip:'VIP', risque:'À risque', perdus:'Perdus', reportes:'Ont reporté', annules:'Ont annulé', prospects:'Pas encore commandé', promesses:'Rendez-vous'};
  const ct0 = clientTabs;
  const myTabs = function(){ const T = ct0(), X = segCtx(), get = k => T.find(t => t[0] === k);
    const mk = k => [k, SEG_TXT[k], c => SEG[k](c, X)];
    const out = [get('tous'), mk('nouveaux'), get('fideles'), mk('vip'), mk('risque'), mk('perdus'), mk('reportes'), get('annules'), ['prospects', SEG_TXT.prospects, () => false], get('promesses'), get('relancer')].filter(Boolean);
    const p = out.find(t => t[0] === 'promesses'); if(p) p[1] = 'Rendez-vous';
    return out; };
  const SEG_ONE = {nouveaux:'Nouveau', vip:'VIP', risque:'À risque', perdus:'Perdu', reportes:'A reporté'};
  const segsOf = c => { const X = SEGC || segCtx(), out = []; if(c.n >= 2) out.push('Fidèle'); ['vip', 'nouveaux', 'risque', 'perdus', 'reportes'].forEach(k => { if(SEG[k](c, X)) out.push(SEG_ONE[k]); }); return out; };
  const catsOf = (c, ix) => [...new Set(c.moves.map(id => ix.get(id)).filter(Boolean).map(catOf))];

  // --- Liste des clients : filtre par période et par catégorie, rangement par date
  const cf0 = clientFiltered;
  clientFiltered = function(all){ let L = cf0.apply(this, arguments); const ix = idx();
    if(typeof clientTab !== 'undefined' && SEG[clientTab]){ const X = segCtx(); L = L.filter(c => SEG[clientTab](c, X)); }
    if(rangeOn()) L = L.filter(c => ordersOf(c, ix, cFrom, cTo).length);
    if(cCat) L = L.filter(c => catsOf(c, ix).includes(cCat));
    return L; };
  const cr0 = clientRows;
  clientRows = function(list){ if(!list) list = clientFiltered(); if(!list.length) return cr0(list); const ix = idx(), g = new Map();
    list.forEach(c => { const m = lastOf(c, ix, cFrom, cTo), d = (m && m.date) || c.last || c.lastAnn || ''; if(!g.has(d)) g.set(d, []); g.get(d).push({c, m}); });
    return [...g.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([d, L]) => `<div class="gmDay">${esc(d ? dAbs(d, 1) : 'Sans date')} · ${L.length} client${L.length > 1 ? 's' : ''}</div>`
      + cr0(L.sort((x, y) => ((y.m && y.m.ts) || 0) - ((x.m && x.m.ts) || 0)).map(o => o.c))).join(''); };
  const decorate = () => { try{ const ix = idx(), all = new Map(clientsList().map(c => [c.key, c])); segCtx();
      document.querySelectorAll('#lst [data-a^="client:"]').forEach(b => { if(b.querySelector('.cTags')) return; const c = all.get(b.dataset.a.slice(7)); if(!c) return;
        const tags = segsOf(c).map(t => `<span class="cTag seg">${esc(t)}</span>`).concat(catsOf(c, ix).map(t => `<span class="cTag">${esc(t)}</span>`)).concat(isOut(c.key) ? ['<span class="cTag off">Ne plus écrire</span>'] : []);
        const m = b.querySelector('.m'); if(m && tags.length) m.insertAdjacentHTML('beforeend', `<div class="cTags">${tags.join('')}</div>`);
        const r = recOf(c, ix), t = b.querySelector('.t'); if(t && r && !t.querySelector('.rDot')) t.insertAdjacentHTML('afterbegin', `<span class="rDot ${r.k}" title="${esc(r.t)}"></span>`);
        const dd = [...b.querySelectorAll('.d')].find(x => /dernier /.test(x.textContent)); if(dd && c.last && !dd.querySelector('.rDate')) dd.insertAdjacentHTML('beforeend', ` <span class="rDate ${r ? r.k : ''}">· ${esc(dAbs(c.last))}</span>`); }); }catch(e){ console.error(e); } };
  // Pastille de couleur : depuis quand le client a acheté (selon la durée d'usage de son produit)
  const recOf = (c, ix) => { if(!c.n || !c.last) return null; const d = daysSince(c.last), y = cycOf(c, ix);
    return pendOf(c, ix).length || d <= y ? {k:'g', t:'Achat récent'} : d <= Math.max(y + 45, 90) ? {k:'o', t:'À relancer bientôt'} : {k:'r', t:'Acheté depuis longtemps'}; };
  if(typeof refreshList === 'function'){ const rl0 = refreshList; refreshList = function(v){ const o = rl0.apply(this, arguments); if(v === 'clients') decorate(); return o; }; }

  // --- Prospects : clients qui n'ont pas encore commandé
  const prospects = () => { const keys = new Set(clientsList().filter(c => c.n || c.nAnn).map(c => c.key));
    return S.moves.filter(m => m.type === 'prospect' && !m.done).map(m => Object.assign({}, m, {bought:keys.has(phoneNorm(m.phone) || norm0(m.client))})).sort((a, b) => (b.ts || 0) - (a.ts || 0)); };
  const prospectsHTML = () => { const L = prospects().filter(p => !p.bought);
    return `<button class="btn primary block" data-a="prosform" style="margin-bottom:12px">+ Ajouter un client qui n'a pas encore commandé</button>
      <p class="note" style="margin:-4px 0 10px">Une personne a demandé un prix, un renseignement, ou dit « je vais réfléchir » ? Notez-la ici : vous pourrez la relancer et lui envoyer vos messages groupés.</p>
      ${L.length ? `<div class="list">${L.map(p => `<div class="it" style="cursor:default;flex-wrap:wrap;gap:8px"><div class="ic c-out">${esc(initials(p.client || '?'))}</div><div class="m" style="min-width:0;flex:1"><div class="t">${esc(p.client || 'Sans nom')}</div><div class="d">${esc(p.phone || '—')}${p.ipid ? ' · intéressé(e) : ' + esc(pname(p.ipid)) : ''}</div><div class="d">Ajouté ${esc(dAbs(p.date))}${p.rdv ? ' · <b>rendez-vous ' + esc(dAbs(p.rdv)) + '</b>' : ''}${p.note ? ' · ' + esc(p.note) : ''}</div></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;width:100%">${p.phone ? `<a class="btn sm wa" href="${waLink(p.phone, `Bonjour ${p.client || ''} 👋\n${p.ipid ? 'Vous nous aviez demandé ' + pname(p.ipid) + '. ' : ''}Il est disponible chez ${shop()}. Voulez-vous passer commande ? 😊`)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button class="btn sm" data-a="prosbuy:${p.id}">A commandé</button><button class="btn sm" data-a="prosform:${p.id}">Modifier</button><button class="btn sm ghost-bad" data-a="prosdel:${p.id}">Retirer</button></div></div>`).join('')}</div>`
      : `<div class="card empty"><b>Personne pour l'instant</b>Les clients qui commandent apparaissent tout seuls dans « Tous ».</div>`}`; };
  A.prosform = id => { const p = id ? S.moves.find(m => m.id === id) : null, P = S.products.slice().sort(byName);
    sheet(p ? 'Modifier' : 'Client qui n\'a pas encore commandé', `<form id="prosF">${field('Nom *', `<input name="client" required maxlength="60" value="${esc(p ? p.client : '')}">`)}${field('Téléphone *', `<input name="phone" type="tel" required value="${esc(p ? p.phone : '')}">`)}
      ${field('Intéressé(e) par', `<select name="ipid"><option value="">— Aucun produit précis —</option>${P.map(x => `<option value="${x.id}" ${p && p.ipid === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`)}
      ${field('Note', `<input name="note" maxlength="120" value="${esc(p ? p.note || '' : '')}" placeholder="Ex : demande le prix du pack, rappeler après la paie">`)}
      ${field('Rendez-vous (facultatif)', `<input name="rdv" type="date" value="${esc(p ? p.rdv || '' : '')}">`, "L'application vous le rappellera ce jour-là")}
      <button class="btn primary block">Enregistrer</button></form>`);
    $('#prosF').onsubmit = e => { e.preventDefault(); const E = e.target.elements, d = {client:E.client.value.trim(), phone:E.phone.value.trim(), ipid:E.ipid.value, note:E.note.value.trim(), rdv:E.rdv.value};
      if(!d.client || phoneNorm(d.phone).length < 9) return toast('Nom et numéro de téléphone obligatoires');
      if(p) Object.assign(p, d); else S.moves.push(Object.assign({id:uid(), type:'prospect', date:today(), ts:Date.now()}, d));
      save(); closeSheet(); clientTab = 'prospects'; if(view !== 'clients') view = 'clients'; render(); toast('Enregistré'); }; };
  A.prosdel = async id => { if(!await ask('Retirer cette personne de la liste ?', 'Retirer')) return; const p = S.moves.find(m => m.id === id); if(p){ p.done = today(); save(); render(); } };
  A.prosbuy = id => { const p = S.moves.find(m => m.id === id); if(!p) return; p.done = today(); save(); moveForm('vente', {client:{name:p.client, phone:p.phone, addr:''}}); };

  const fixHead = h => h.replace(/(data-a="ctab:prospects">[^<]*)<b>\d+<\/b>/, (s0, a) => a + '<b>' + prospects().filter(p => !p.bought).length + '</b>');
  const v0 = vClients;
  vClients = function(){ try{ if(typeof clientTab !== 'undefined' && clientTab === 'prospects'){ const all = clientsList(); return fixHead(clientsHead(all, myTabs())) + prospectsHTML(); } }catch(e){ console.error(e); }
    let h = v0.apply(this, arguments); try{ const all0 = clientsList(), oh = clientsHead(all0, ct0()); if(h.startsWith(oh)) h = clientsHead(all0, myTabs()) + h.slice(oh.length);
      if(typeof clientTab !== 'undefined' && clientTab === 'promesses') return fixHead(h);
      const i = h.indexOf('<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><b style="font-size:14px">📅'), j = h.indexOf('<input class="search"');
      const n = clientFiltered().length, pk = Object.entries(PRESETS).find(([k, [a, b]]) => a === cFrom && b === cTo);
      const ix = idx(), cats = {}; clientsList().forEach(c => catsOf(c, ix).forEach(k => { cats[k] = (cats[k] || 0) + 1; }));
      const catUI = Object.keys(cats).length > 1 ? `<div class="chips" id="cCats" style="margin:0 0 10px;flex-wrap:wrap"><button class="chip ${!cCat ? 'on' : ''}" data-a="ccat:">Toutes les catégories</button>${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<button class="chip ${cCat === k ? 'on' : ''}" data-a="ccat:${encodeURIComponent(k)}">${esc(k)}<b>${v}</b></button>`).join('')}</div>` : '';
      const ui = catUI + `<div class="card" id="cRange" style="margin-bottom:10px;padding:10px 12px"><b style="font-size:14px">Clients qui ont commandé</b>
        <div class="chips" style="margin:8px 0 6px;flex-wrap:wrap">${[['tout', 'Toutes les dates'], ['jour', "Aujourd'hui"], ['sept', '7 derniers jours'], ['mois', 'Ce mois'], ['mprec', 'Mois dernier']].map(([k, l]) => `<button class="chip ${pk && pk[0] === k ? 'on' : ''}" data-a="crange:${k}">${l}</button>`).join('')}</div>
        <div class="row2"><label class="f" style="margin:0"><span>Du</span><input type="date" id="cFrom" max="${today()}" value="${esc(cFrom)}"></label><label class="f" style="margin:0"><span>Au</span><input type="date" id="cTo" max="${today()}" value="${esc(cTo)}"></label></div>
        <p class="note" style="margin:6px 0 0"><b>${n}</b> client(s) ${esc(perTxt(cFrom, cTo))}${cCat ? ' · ' + esc(cCat) : ''}</p></div>
        <div class="note" id="rLegend" style="display:flex;gap:12px;flex-wrap:wrap;margin:-2px 2px 10px"><span><span class="rDot g"></span>Achat récent</span><span><span class="rDot o"></span>À relancer bientôt</span><span><span class="rDot r"></span>Depuis longtemps</span></div>`;
      if(i >= 0 && j > i) h = h.slice(0, i) + ui + h.slice(j); else if(j >= 0) h = h.slice(0, j) + ui + h.slice(j);
      const k = h.indexOf('<button class="btn block" style="margin-top:12px" data-a="clientcsv">');
      const btn = `<button class="btn primary block" style="margin-top:12px" data-a="gmopen">Message groupé à ces ${n} client(s)</button>`;
      h = k >= 0 ? h.slice(0, k) + btn + h.slice(k) : h + btn;
      h = fixHead(h);
    }catch(e){ console.error(e); } return h; };
  try{ clientDay = ''; }catch(_){ }
  A.crange = v => { const p = PRESETS[v]; if(!p) return; [cFrom, cTo] = p; render(); };
  A.ccat = v => { cCat = decodeURIComponent(v || ''); render(); };
  document.addEventListener('change', e => { const t = e.target; if(t && (t.id === 'cFrom' || t.id === 'cTo')){ if(t.id === 'cFrom') cFrom = t.value; else cTo = t.value; if(cFrom && cTo && cFrom > cTo) [cFrom, cTo] = [cTo, cFrom]; render(); } });

  // --- Message groupé
  const TPL = [
    ['arrive', 'Commande arrivée', "Bonjour {nom} 👋\n📦 Bonne nouvelle : votre commande ({produit}) est arrivée !\n📍 Passez au bureau pour récupérer votre colis : {adresse}\n🕘 {horaires}\n{reste}\nMerci pour votre confiance 🙏\n{boutique}"],
    ['route', 'En route', "Bonjour {nom} 👋\n🚚 Votre commande ({produit}) est en route. Nous vous prévenons dès son arrivée.\nMerci pour votre patience 🙏\n{boutique}"],
    ['retard', 'Retard', "Bonjour {nom} 👋\nVotre commande ({produit}) a un peu de retard. Toutes nos excuses 🙏 Nous vous prévenons dès qu'elle arrive.\n{boutique}"],
    ['promo', 'Promotion', "Bonjour {nom} 👋\n🎉 Promotion chez {boutique} cette semaine ! Répondez à ce message pour en profiter."],
    ['nouveau', 'Nouveautés', "Bonjour {nom} 👋\n✨ Nouveaux produits chez {boutique} ! Répondez à ce message pour voir les photos et les prix."],
    ['merci', 'Remerciement', "Bonjour {nom} 🙏\nMerci pour votre confiance ! C'est un plaisir de vous compter parmi nos clients.\n{boutique}"],
    ['perso', 'Mon message', '']];
  const ST = [['tous', 'Toutes'], ['attente', 'En attente'], ['livre', 'Livrées'], ['annule', 'Annulées']];
  const GRP = [['tous', 'Tous les clients'], ['nouveaux', 'Nouveaux'], ['fideles', 'Fidèles'], ['vip', 'VIP'], ['risque', 'À risque'], ['perdus', 'Perdus'], ['reportes', 'Ont reporté'], ['annules', 'Ont annulé'], ['prospects', 'Pas encore commandé']];
  let GM = null;
  const tplTxt = k => { const sv = (S.settings.gmTpl || {})[k]; if(typeof sv === 'string') return sv; if(k === 'perso') return S.settings.gmPerso || ''; const t = TPL.find(x => x[0] === k); return t ? t[2] : ''; };
  const tplChanged = k => k !== 'perso' && typeof (S.settings.gmTpl || {})[k] === 'string' && S.settings.gmTpl[k] !== (TPL.find(x => x[0] === k) || [])[2];
  let tplT = 0; const tplKeep = (k, v) => { S.settings.gmTpl = S.settings.gmTpl || {}; S.settings.gmTpl[k] = v; if(k === 'perso') S.settings.gmPerso = v; clearTimeout(tplT); tplT = setTimeout(() => save(), 800); };
  const fill = (msg, c, ix, generic) => { const P = c.pros ? [] : pendOf(c, ix), inPer = c.pros ? [] : ordersOf(c, ix, GM.from, GM.to).filter(m => stOf(m) !== 'annule'), src = P.length ? P : inPer;
    const prodTxt = generic ? '' : c.pros ? (c.ipid ? pname(c.ipid) : '') : [...new Set(src.map(m => itemName(m) + (num(m.qty) > 1 ? ' × ' + m.qty : '')))].join(', ');
    const reste = generic ? '' : P.map(dueOf).filter(Boolean).join(' + ');
    const V = {nom:generic ? '' : (c.name || '').trim(), produit:prodTxt, boutique:shop(), adresse:S.settings.gmAddr || '', horaires:S.settings.gmHours || '', reste:reste ? '💵 Reste à payer : ' + reste : ''};
    return String(msg).split('\n').filter(l => !['adresse', 'horaires', 'reste'].some(k => l.includes('{' + k + '}') && !V[k])).join('\n')
      .replace(/\{(nom|produit|boutique|adresse|horaires|reste)\}/g, (_, k) => V[k]).replace(/ \(\)/g, '').replace(/Bonjour +👋/g, 'Bonjour 👋')
      .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/ {2,}/g, ' ').trim(); };
  const pool = () => { const ix = idx(), X = segCtx();
    if(GM.grp === 'prospects') return prospects().filter(p => !p.bought && phoneNorm(p.phone).length >= 9 && (!(GM.from || GM.to) || inR(p.date, GM.from, GM.to)) && (!GM.pid || p.ipid === GM.pid))
      .map(p => ({key:phoneNorm(p.phone), name:p.client, phone:p.phone, pros:true, ipid:p.ipid, last:p.date, moves:[], annIds:[], n:0})).filter(c => !isOut(c.key));
    return clientsList().filter(c => phoneNorm(c.phone).length >= 9 && !isOut(c.key)).filter(c => { const O = ordersOf(c, ix, GM.from, GM.to); if(!O.length) return false;
      if(GM.pid && !O.some(m => m.pid === GM.pid)) return false;
      if(GM.cat && !O.some(m => catOf(m) === GM.cat)) return false;
      if(GM.lot && !O.some(m => isCmd(m) && m.lot === GM.lot)) return false;
      if(GM.step && !O.some(m => isCmd(m) && m.step === GM.step)) return false;
      if(GM.grp === 'fideles' && !(c.n >= 2)) return false; if(GM.grp === 'annules' && !annToRelance(c)) return false;
      if(SEG[GM.grp] && !SEG[GM.grp](c, X)) return false;
      if(GM.st === 'attente') return O.some(isPend); if(GM.st === 'livre') return O.some(m => stOf(m) === 'livre'); if(GM.st === 'annule') return O.some(m => stOf(m) === 'annule'); return true; })
    .map(c => ({c, m:lastOf(c, ix, GM.from, GM.to)})).sort((x, y) => ((y.m && y.m.date) || '').localeCompare((x.m && x.m.date) || '') || ((y.m && y.m.ts) || 0) - ((x.m && x.m.ts) || 0)).map(o => o.c); };
  const chosen = () => pool().filter(c => !GM.off.has(c.key) && !(GM.skip && sentToday(c.key, GM.label)) && !(GM.skip2 && recentMsg(c.key)));
  function gmSheet(){ GM = GM || {from:cFrom, to:cTo, st:'tous', grp:'tous', cat:cCat || '', pid:'', lot:'', step:'', off:new Set(), tpl:'arrive', msg:tplTxt('arrive'), label:TPL[0][1], skip:true, skip2:true};
    const P = pool(), C = chosen(), prods = [...new Set(clientsList().flatMap(c => Object.keys(c.prods)))].map(id => prod(id)).filter(Boolean).sort(byName);
    const ix0 = idx(), cats = [...new Set(clientsList().flatMap(c => catsOf(c, ix0)))].sort();
    const CM = S.moves.filter(isCmd), lots = [...new Set(CM.map(m => m.lot).filter(Boolean))], steps = typeof STEPS !== 'undefined' ? STEPS.filter(s => CM.some(m => m.step === s[0])) : [];
    const nRecent = P.filter(c => recentMsg(c.key)).length;
    const vdone = S.settings.gmVcf || {}, nNew = C.filter(c => !vdone[c.key]).length, listName = (GM.lot ? 'Lot ' + GM.lot : `Clients ${perTxt(GM.from, GM.to)}`).slice(0, 40), ix = idx();
    const needAH = /\{adresse\}|\{horaires\}/.test(GM.msg);
    sheet('Message groupé', `<p class="note" style="margin-bottom:10px">Un message à plusieurs clients en une fois : par la liste de diffusion WhatsApp, ou un par un à leur nom.</p>${quietNote()}
      <div class="sec" style="margin-top:0"><h2>1. Qui ?</h2></div>
      <div class="row2"><label class="f"><span>Du</span><input type="date" id="gmFrom" value="${esc(GM.from)}"></label><label class="f"><span>Au</span><input type="date" id="gmTo" value="${esc(GM.to)}"></label></div>
      <div class="row2">${field('Groupe', `<select id="gmG">${GRP.map(([k, l]) => `<option value="${k}" ${GM.grp === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}${field('Commandes', `<select id="gmSt">${ST.map(([k, l]) => `<option value="${k}" ${GM.st === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}</div>
      <div class="row2">${cats.length > 1 ? field('Catégorie', `<select id="gmC"><option value="">Toutes</option>${cats.map(k => `<option value="${esc(k)}" ${GM.cat === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>`) : ''}${prods.length ? field('Produit', `<select id="gmP"><option value="">Tous les produits</option>${prods.map(p => `<option value="${p.id}" ${GM.pid === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`) : ''}</div>
      ${CM.length ? `<div class="row2">${field('Commande import : étape', `<select id="gmS"><option value="">Toutes</option>${steps.map(s => `<option value="${s[0]}" ${GM.step === s[0] ? 'selected' : ''}>${esc(s[1])}</option>`).join('')}</select>`)}${lots.length ? field('Lot / envoi', `<select id="gmL"><option value="">Tous</option>${lots.map(l => `<option value="${esc(l)}" ${GM.lot === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`) : ''}</div>` : ''}
      <details class="card" style="margin-bottom:8px"><summary style="cursor:pointer"><b>${C.length}</b> client(s) choisi(s) sur ${P.length} · voir, décocher</summary>
        <div style="display:flex;gap:12px;margin:8px 0"><button type="button" class="link" id="gmAll">Tout cocher</button><button type="button" class="link" id="gmNone">Tout décocher</button></div>
        <div class="list" id="gmList">${P.map(c => { const m = c.pros ? null : lastOf(c, ix, GM.from, GM.to), done = sentToday(c.key, GM.label);
          return `<label class="it" style="gap:10px"><input type="checkbox" data-k="${esc(c.key)}" ${!GM.off.has(c.key) ? 'checked' : ''} style="width:20px;height:20px;min-height:0"><div class="m" style="min-width:0"><div class="t">${esc(c.name || 'Sans nom')}</div><div class="d">${esc(c.phone)}${m ? ' · ' + esc(dAbs(m.date)) + (m.ts ? ' à ' + hmOf(m.ts) : '') : c.pros ? ' · pas encore commandé' : ''}${done ? ' · <b>déjà prévenu aujourd\'hui</b>' : recentMsg(c.key) ? ' · message récent' : ''}</div></div></label>`; }).join('') || '<div class="empty">Aucun client avec numéro pour ce choix</div>'}</div></details>
      <label class="f" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="gmSkip" ${GM.skip ? 'checked' : ''} style="width:auto"><span>Ne pas renvoyer « ${esc(GM.label)} » à ceux déjà prévenus aujourd'hui</span></label>
      <label class="f" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="gmSkip2" ${GM.skip2 ? 'checked' : ''} style="width:auto"><span>Laisser tranquilles ceux qui ont reçu un message depuis moins de 2 jours${nRecent ? ' (' + nRecent + ')' : ''}</span></label>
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
    const on = (id, k) => { const el = $('#' + id); if(el) el.onchange = e => { GM[k] = e.target.value; again(); }; };
    $('#gmFrom').onchange = e => { GM.from = e.target.value; again(); }; $('#gmTo').onchange = e => { GM.to = e.target.value; again(); };
    on('gmSt', 'st'); on('gmG', 'grp'); on('gmC', 'cat'); on('gmP', 'pid'); on('gmS', 'step'); on('gmL', 'lot');
    $('#gmList').onchange = e => { const k = e.target.dataset.k; if(!k) return; if(e.target.checked) GM.off.delete(k); else GM.off.add(k); again(); };
    $('#gmAll').onclick = () => { GM.off.clear(); again(); }; $('#gmNone').onclick = () => { pool().forEach(c => GM.off.add(c.key)); again(); };
    $('#gmSkip').onchange = e => { GM.skip = e.target.checked; again(); }; $('#gmSkip2').onchange = e => { GM.skip2 = e.target.checked; again(); };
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
    $('#gmOne').onclick = () => { const L = chosen(); if(!L.length) return toast('Aucun client choisi'); GM.q = L; GM.sent = {}; gmOneList(); };
    prev();
  }
  function gmOneList(){ const ix = idx(), L = GM.q, n = L.filter(c => GM.sent[c.key]).length, nx = L.find(c => !GM.sent[c.key]);
    sheet('Envoi rapide', `${quietNote()}<div class="card" style="margin-bottom:12px"><b>${n} / ${L.length} envoyé(s)</b> · « ${esc(GM.label)} »<div style="height:8px;border-radius:6px;background:var(--line,#e5e7eb);margin-top:8px;overflow:hidden"><div style="height:100%;width:${L.length ? Math.round(n / L.length * 100) : 0}%;background:var(--brand)"></div></div></div>
      ${nx ? `<a class="btn wa block" id="gmNext" href="${waLink(nx.phone, fill(GM.msg, nx, ix, false))}" target="_blank" rel="noopener" data-k="${esc(nx.key)}">Envoyer au suivant : ${esc(nx.name || nx.phone)}</a>` : `<p class="note" style="margin-bottom:10px"><b>Terminé ✓</b> Tous les clients ont été prévenus.</p>`}
      <div class="list" style="margin-top:12px">${L.map(c => `<div class="it" style="cursor:default"><div class="ic ${GM.sent[c.key] ? 'c-in' : 'c-out'}">${GM.sent[c.key] ? '✓' : esc(initials(c.name || '?'))}</div><div class="m"><div class="t">${esc(c.name || 'Sans nom')}</div><div class="d">${esc(c.phone)}</div></div><a class="btn sm ${GM.sent[c.key] ? '' : 'wa'}" data-k="${esc(c.key)}" href="${waLink(c.phone, fill(GM.msg, c, ix, false))}" target="_blank" rel="noopener">${GM.sent[c.key] ? 'Renvoyer' : 'Envoyer'}</a></div>`).join('')}</div>
      <button class="btn block" style="margin-top:12px" id="gmBack">Retour au message</button>`);
    $('#ov').querySelectorAll('a[data-k]').forEach(a => a.addEventListener('click', () => { const k = a.dataset.k; if(!GM.sent[k]){ GM.sent[k] = 1; logAdd([k], GM.label); } setTimeout(gmOneList, 500); }));
    $('#gmBack').onclick = () => gmSheet();
  }
  const open = () => { GM = null; gmSheet(); };
  A.gmopen = GM_PRO && typeof proRun === 'function' ? proRun('Le message groupé', open) : open;
  try{ relGroupSheet = () => { GM = null; gmSheet(); }; }catch(_){ }
  // « Lot arrivé » (commandes import) : message groupé pour tout le lot
  if(typeof lotNotify === 'function'){ const ln0 = lotNotify;
    lotNotify = function(cs, title){ const o = ln0.apply(this, arguments); try{ const lot = (cs.find(c => c.lot) || {}).lot || ''; const b = $('#shb');
        if(b && cs.length > 1) b.insertAdjacentHTML('afterbegin', `<button class="btn primary block" style="margin-bottom:10px" id="lotGm">Message groupé à ces ${cs.length} clients (en une fois)</button>`);
        const g = $('#lotGm'); if(g) g.onclick = () => { GM = {from:'', to:'', st:'tous', grp:'tous', cat:'', pid:'', lot, step:'', off:new Set(), tpl:'arrive', msg:tplTxt('arrive'), label:TPL[0][1], skip:true, skip2:false}; gmSheet(); };
      }catch(_){ } return o; }; }

  // --- Suivi après achat : remerciement, suivi, témoignage, relance avant la fin du produit
  const FU = [['merci', 'Remerciement'], ['suivi', 'Suivi'], ['temoin', 'Témoignage'], ['relance', 'Relance']];
  const FU_TPL = {
    merci:"Bonjour {nom} 🙏\nMerci pour votre confiance ! Avez-vous bien reçu votre {produit} ?\n{conseil}\n{points}\nNous restons disponibles pour toute question.\n{boutique}",
    suivi:"Bonjour {nom} 👋\nComment ça se passe avec votre {produit} ? Voyez-vous déjà une différence ?\nVotre avis nous aide beaucoup 🙏\n{boutique}",
    temoin:"Bonjour {nom} 😊\nCela fait 1 mois avec votre {produit} ! Pourriez-vous nous envoyer une photo de vos résultats ou un petit message ? Merci beaucoup 🙏\n{boutique}",
    relance:"Bonjour {nom} 👋\nVotre {produit} est bientôt fini ? Commandez maintenant pour ne pas arrêter votre routine. Répondez simplement à ce message 😊\n{points}\n{boutique}"};
  const fuDef = cat => /capill|hair|cheveu/i.test(cat) ? {merci:2, suivi:14, temoin:30, relance:85} : /l[eè]vre|lip/i.test(cat) ? {merci:2, suivi:10, temoin:'', relance:21}
    : /savon/i.test(cat) ? {merci:2, suivi:'', temoin:'', relance:30} : /import/i.test(cat) ? {merci:2, suivi:'', temoin:'', relance:''} : {merci:2, suivi:14, temoin:30, relance:45};
  const fuCfg = cat => Object.assign(fuDef(cat), ((S.settings.fuCfg || {})[cat]) || {});
  const fuTpl = k => { const v = (S.settings.fuTpl || {})[k]; return typeof v === 'string' ? v : FU_TPL[k]; };
  const dDel = m => isCmd(m) ? ((m.steps && m.steps.livre) || m.date) : (m.ldate || m.ddate || m.date);
  const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  const fuList = () => { const ix = idx(), out = [], t = today(), FS = S.settings.fu || {};
    clientsList().forEach(c => { if(phoneNorm(c.phone).length < 9 || isOut(c.key)) return;
      const D = c.moves.map(id => ix.get(id)).filter(m => m && stOf(m) === 'livre').sort((a, b) => (dDel(b) || '').localeCompare(dDel(a) || '') || (b.ts || 0) - (a.ts || 0)); const base = D[0]; if(!base) return;
      const age = daysBetween(dDel(base), t); if(age < 0 || age > 150) return;
      const cat = catOf(base), cfg = fuCfg(cat), st = FS[c.key], done = st && st.sid === base.id ? (st.done || {}) : {}, pend = pendOf(c, ix).length;
      let pick = null;
      FU.forEach(([k], i) => { if(cfg[k] === '' || cfg[k] == null) return; const d = num(cfg[k]); if(done[k]) return; if(FU.slice(i + 1).some(([k2]) => done[k2])) return;
        if(k === 'relance' && pend) return; if(age >= d && age <= d + (k === 'relance' ? 30 : 7)) pick = k; });
      if(!pick || recentMsg(c.key)) return;
      out.push({c, base, step:pick, cat, age}); });
    return out.sort((a, b) => FU.findIndex(f => f[0] === a.step) - FU.findIndex(f => f[0] === b.step) || b.age - a.age); };
  window.__fuList = fuList;
  const fuText = it => { const c = it.c, m = it.base, p = isCmd(m) ? null : prod(m.pid); let pts = '';
    try{ if(typeof fidOn === 'function' && fidOn()){ const k = fidKey(c.phone, c.name), n = fidOf(k), g = fidGoal(); pts = n ? `⭐ Vous avez ${n} point${n > 1 ? 's' : ''} fidélité${n >= g ? ' : votre cadeau vous attend !' : ' (cadeau à ' + g + ')'}` : ''; } }catch(_){ }
    const V = {nom:(c.name || '').trim(), produit:itemName(m), boutique:shop(), conseil:p && p.usage ? String(p.usage).slice(0, 1500) : '', points:pts};
    return fuTpl(it.step).split('\n').filter(l => !['conseil', 'points'].some(k => l.includes('{' + k + '}') && !V[k])).join('\n').replace(/\{(nom|produit|boutique|conseil|points)\}/g, (_, k) => V[k]).replace(/Bonjour +🙏/g, 'Bonjour 🙏').replace(/Bonjour +👋/g, 'Bonjour 👋').replace(/\n{3,}/g, '\n\n').trim(); };
  const fuDone = (it, how) => { S.settings.fu = S.settings.fu || {}; const st = S.settings.fu[it.c.key]; const done = st && st.sid === it.base.id ? Object.assign({}, st.done) : {};
    done[it.step] = how === 'skip' ? 'x' + today() : today(); S.settings.fu[it.c.key] = {sid:it.base.id, done}; if(how !== 'skip') logAdd([it.c.key], 'Suivi : ' + (FU.find(f => f[0] === it.step) || [0, it.step])[1]); else save(); };
  const toNote = () => { const out = [], lim = addDays(today(), -3); Object.entries(S.settings.cmsg || {}).forEach(([k, L]) => { const x = L[L.length - 1]; if(x && !x.r && x.d >= lim && x.d < today() && /^Suivi/.test(x.t)) out.push(k); }); return out; };
  function fuSheet(){ const L = fuList(), it = L[0], all = new Map(clientsList().map(c => [c.key, c])), notes = toNote();
    const stepTxt = k => (FU.find(f => f[0] === k) || [0, k])[1];
    sheet('Suivis du jour', `${quietNote()}${it ? `<div class="card" style="margin-bottom:12px"><div class="note">${L.length} suivi(s) à faire aujourd'hui</div><b style="font-size:17px">${esc(it.c.name || it.c.phone)}</b>
        <div class="note">${esc(stepTxt(it.step))} · ${esc(itemName(it.base))} · livré il y a ${it.age} jour(s) · ${esc(it.cat)}</div>
        ${field('Message (vous pouvez le changer pour ce client)', `<textarea id="fuMsg" style="min-height:150px">${esc(fuText(it))}</textarea>`)}
        <a class="btn wa block" id="fuSend" href="#" target="_blank" rel="noopener">Envoyer sur WhatsApp</a>
        <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" style="flex:1" id="fuSkip">Passer</button><button class="btn ghost-bad" style="flex:1" id="fuOut">Ne plus lui écrire</button></div></div>
        ${L.length > 1 ? `<div class="sec"><h2>Ensuite</h2></div><div class="list">${L.slice(1, 30).map(x => `<div class="it" style="cursor:default"><div class="m"><div class="t">${esc(x.c.name || x.c.phone)}</div><div class="d">${esc(stepTxt(x.step))} · ${esc(itemName(x.base))}</div></div></div>`).join('')}</div>` : ''}`
      : `<div class="card empty" style="margin-bottom:12px"><b>Aucun suivi à faire aujourd'hui ✓</b>Les remerciements, suivis et relances arrivent tout seuls après chaque livraison.</div>`}
      ${notes.length ? `<div class="sec"><h2>Réponses à noter</h2></div><p class="note" style="margin:-4px 0 8px">Ces clients ont reçu un suivi. Qu'ont-ils répondu ?</p><div class="list">${notes.map(k => { const c = all.get(k), x = logOf(k).slice(-1)[0];
          return `<div class="it" style="cursor:default;flex-wrap:wrap;gap:6px"><div class="m" style="min-width:0;flex:1 1 100%"><div class="t">${esc(c ? c.name || c.phone : k)}</div><div class="d">${esc(x.t)} · ${esc(dAbs(x.d))}</div></div><div class="chips" style="flex-wrap:wrap">${RESP.map(([r, l]) => `<button class="chip" data-a="cresp:${encodeURIComponent(k)}|${r}">${l}</button>`).join('')}</div></div>`; }).join('')}</div>` : ''}
      <button class="btn block" style="margin-top:12px" data-a="fucfg">Régler le rythme et les messages</button>`);
    if(!it) return;
    const upd = () => { $('#fuSend').href = waLink(it.c.phone, $('#fuMsg').value); }; upd(); $('#fuMsg').oninput = upd;
    $('#fuSend').addEventListener('click', () => { fuDone(it, 'sent'); setTimeout(fuSheet, 600); });
    $('#fuSkip').onclick = () => { fuDone(it, 'skip'); fuSheet(); };
    $('#fuOut').onclick = async () => { if(!await ask(`Ne plus envoyer de messages à <b>${esc(it.c.name || it.c.phone)}</b> ?`, 'Confirmer')) return; S.settings.optout = S.settings.optout || {}; S.settings.optout[it.c.key] = today(); save(); fuSheet(); };
  }
  function fuCfgSheet(){ const cats = [...new Set(S.products.map(p => (p.cat || '').trim() || 'Autres produits').concat(S.moves.some(isCmd) ? ['Commandes import'] : []))].sort();
    sheet('Rythme du suivi', `<p class="note" style="margin-bottom:10px">Nombre de jours après la livraison. Laissez vide pour ne pas envoyer ce message.</p>
      ${cats.map(c => { const v = fuCfg(c); return `<div class="card" style="margin-bottom:8px"><b>${esc(c)}</b><div class="row2" style="margin-top:6px">${FU.map(([k, l]) => `<label class="f" style="margin:0"><span>${l}</span><input type="number" min="0" max="365" data-c="${esc(c)}" data-k="${k}" value="${v[k] === '' || v[k] == null ? '' : num(v[k])}"></label>`).join('')}</div></div>`; }).join('')}
      <div class="sec"><h2>Messages</h2></div>
      ${FU.map(([k, l]) => `${field(l, `<textarea data-t="${k}" style="min-height:110px">${esc(fuTpl(k))}</textarea>`)}`).join('')}
      <p class="note" style="margin:-4px 0 10px">{nom} {produit} {conseil} (mode d'emploi du produit) {points} (fidélité) {boutique}</p>
      <button class="btn primary block" id="fuSave">Enregistrer</button><button class="btn block" style="margin-top:8px" id="fuDef">Remettre les réglages d'origine</button>`);
    $('#fuSave').onclick = () => { const C = {}; $('#ov').querySelectorAll('input[data-c]').forEach(i => { const c = i.dataset.c; C[c] = C[c] || {}; C[c][i.dataset.k] = i.value === '' ? '' : num(i.value); });
      const T = {}; $('#ov').querySelectorAll('textarea[data-t]').forEach(t => { if(t.value.trim() !== FU_TPL[t.dataset.t]) T[t.dataset.t] = t.value; });
      S.settings.fuCfg = C; S.settings.fuTpl = T; save(); toast('Suivi enregistré'); fuSheet(); };
    $('#fuDef').onclick = async () => { if(!await ask('Remettre le rythme et les messages du suivi comme au départ ?', 'Remettre')) return; delete S.settings.fuCfg; delete S.settings.fuTpl; save(); fuCfgSheet(); };
  }
  A.fuopen = () => fuSheet(); A.fucfg = () => fuCfgSheet();
  A.cresp = v => { const [k0, r] = String(v).split('|'), k = decodeURIComponent(k0), L = (S.settings.cmsg || {})[k]; if(!L || !L.length) return; L[L.length - 1].r = r; save(); toast('Réponse notée');
    const t = document.querySelector('#sht'); if(t && /Suivis/.test(t.textContent)) fuSheet(); else if(t && $('#shb') && $('#shb').querySelector('#cNote')) clientSheet(k); render(); };
  A.koresolve = v => { const k = decodeURIComponent(v), L = (S.settings.cmsg || {})[k]; if(L) L.forEach(x => { if(x.r === 'ko') x.rr = today(); }); save(); render(); toast('Noté comme réglé'); };
  A.optout = v => { const k = decodeURIComponent(v); S.settings.optout = S.settings.optout || {}; if(S.settings.optout[k]) delete S.settings.optout[k]; else S.settings.optout[k] = today(); save(); clientSheet(k); };

  // --- Fiche client : groupes, catégories, messages reçus, réponse, notes privées, « ne plus recevoir »
  const cs0 = clientSheet;
  let noteT = 0;
  clientSheet = function(key){ const out = cs0.apply(this, arguments); try{ const L = logOf(key), c0 = clientsList().find(x => x.key === key), c = $('#shb .card'); if(!c) return out; const ix = idx();
      const tags = c0 ? segsOf(c0).map(t => `<span class="cTag seg">${esc(t)}</span>`).concat(catsOf(c0, ix).map(t => `<span class="cTag">${esc(t)}</span>`)) : [];
      const last = L[L.length - 1], ek = encodeURIComponent(key);
      c.insertAdjacentHTML('afterend', `${tags.length ? `<div class="cTags" style="margin:-4px 0 10px">${tags.join('')}</div>` : ''}
        <div class="card" style="margin-bottom:12px"><b>Messages reçus</b>${L.length ? L.slice().reverse().map(x => `<div class="dl"><span>${esc(x.t)}${x.r ? ' · <b>' + esc((RESP.find(r => r[0] === x.r) || [0, ''])[1]) + '</b>' : ''}</span><span>${esc(dAbs(x.d))}${x.h ? ' à ' + esc(x.h) : ''}</span></div>`).join('') : '<p class="note" style="margin:4px 0 0">Aucun message groupé ni suivi envoyé à ce client.</p>'}
          ${last ? `<div class="note" style="margin-top:8px">Sa réponse au dernier message :</div><div class="chips" style="flex-wrap:wrap;margin-top:4px">${RESP.map(([r, l]) => `<button class="chip ${last.r === r ? 'on' : ''}" data-a="cresp:${ek}|${r}">${l}</button>`).join('')}</div>` : ''}</div>
        <div class="card" style="margin-bottom:12px"><b>Notes privées</b><p class="note" style="margin:2px 0 6px">Visibles seulement dans l'application. Ex : cheveux défrisés, préfère être livrée après 17 h.</p><textarea id="cNote" style="min-height:70px" maxlength="400">${esc((S.settings.cnote || {})[key] || '')}</textarea></div>
        <label class="f" style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" id="cOut" ${isOut(key) ? 'checked' : ''} style="width:auto"><span>Ne plus envoyer de messages à ce client (il l'a demandé)</span></label>`);
      const n = $('#cNote'); if(n) n.oninput = () => { S.settings.cnote = S.settings.cnote || {}; const v = n.value.trim(); if(v) S.settings.cnote[key] = v; else delete S.settings.cnote[key]; clearTimeout(noteT); noteT = setTimeout(() => save(), 800); };
      const o = $('#cOut'); if(o && window.MK_OUT && window.MK_OUT(key)){ o.disabled = true; o.parentElement.insertAdjacentHTML('afterend', '<p class="note" id="mkOutNote" style="margin:-6px 0 12px">Désabonnement noté dans BASILUA Marketing. Il se change là-bas, sur la fiche du client.</p>'); } if(o) o.onchange = () => A.optout(ek);
    }catch(e){ console.error(e); } return out; };

  // --- Accueil : suivis du jour, clients pas satisfaits, rendez-vous
  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{
      if(view === 'clients') decorate();
      if(view === 'home' && !(typeof ONLINE !== 'undefined' && ONLINE.role === 'livreur') && !document.querySelector('#crmHome')){ const M = $('#main'); if(M){
        const n = fuList().length, all = new Map(clientsList().map(c => [c.key, c])), ko = Object.entries(S.settings.cmsg || {}).filter(([k, L]) => L.some(x => x.r === 'ko' && !x.rr)).map(([k]) => k);
        const rdv = prospects().filter(p => !p.bought && p.rdv && p.rdv <= today());
        let h = '';
        if(ko.length) h += `<div class="card" style="margin-bottom:12px;border:2px solid var(--bad,#dc2626)"><b>${ko.length} client(s) pas satisfait(s)</b><div class="note">Réglez le problème vite, avant qu'il parle mal de vous.</div><div class="list" style="margin-top:6px">${ko.map(k => { const c = all.get(k); return `<div class="it" style="align-items:center;gap:8px"><div class="m"><div class="t">${esc(c ? c.name || c.phone : k)}</div></div><button class="btn sm" data-a="client:${esc(k)}">Ouvrir</button><button class="btn sm" data-a="koresolve:${encodeURIComponent(k)}">Réglé</button></div>`; }).join('')}</div></div>`;
        if(n) h += `<div class="card" id="fuHome" style="margin-bottom:12px;display:flex;align-items:center;gap:10px"><div style="flex:1"><b>Suivis du jour : ${n} client(s)</b><div class="note">Remerciements, suivis et relances prêts à envoyer</div></div><button class="btn primary" data-a="fuopen">Commencer</button></div>`;
        if(rdv.length) h += `<div class="card" style="margin-bottom:12px"><b>Rendez-vous : ${rdv.length} personne(s) à rappeler</b><div class="note">${rdv.slice(0, 5).map(p => esc(p.client)).join(', ')}</div><button class="btn sm" style="margin-top:6px" data-a="crmpros">Voir</button></div>`;
        if(h){ h = `<div id="crmHome">${h}</div>`; const a = M.querySelector('#rlHome') || M.querySelector(':scope > .card, :scope > .sec, :scope > div'); if(a){ if(a.id === 'rlHome') a.insertAdjacentHTML('afterend', h); else a.insertAdjacentHTML('beforebegin', h); } else M.insertAdjacentHTML('afterbegin', h); } } }
    }catch(e){ console.error(e); } return out; };
  A.crmpros = () => { clientTab = 'prospects'; view = 'clients'; render(); window.scrollTo(0, 0); };

  // --- Premier achat : inviter le client à enregistrer le numéro (pour recevoir la liste de diffusion)
  if(typeof receiptClient === 'function'){ const rc0 = receiptClient;
    receiptClient = function(m){ let t = rc0.apply(this, arguments); try{ if(m && m.phone && typeof t === 'string'){ const k = phoneNorm(m.phone), c = clientsList().find(x => x.key === k);
        if(c && c.n <= 1 && !/Enregistrez notre numéro/.test(t)) t += '\n\n📲 Enregistrez notre numéro pour recevoir nos nouvelles : arrivées de commandes, promotions.'; } }catch(_){ } return t; }; }

  const css = document.createElement('style');
  css.textContent = `.gmDay{font-size:12px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;padding:12px 4px 6px}.gmDay:first-child{padding-top:2px}
    .cTags{display:flex!important;flex-direction:row!important;flex-wrap:wrap;gap:4px;margin-top:4px;align-items:center}.cTag{display:inline-block!important;flex:0 0 auto!important;width:auto!important;max-width:100%;white-space:nowrap;font-size:11px;font-weight:700;border-radius:99px;padding:1px 8px;background:var(--field,#f3f4f6);color:var(--muted);border:1px solid var(--line,#e5e7eb)}
    .rDot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:middle;flex:0 0 auto}.rDot.g{background:#16a34a}.rDot.o{background:#f59e0b}.rDot.r{background:#dc2626}
    .rDate{font-weight:700}.rDate.g{color:#15803d}.rDate.o{color:#b45309}.rDate.r{color:#dc2626}
    .cTag.seg{background:#eef2ff;color:#3730a3;border-color:#c7d2fe}.cTag.off{background:#fef2f2;color:#b91c1c;border-color:#fca5a5}
    [data-theme=dark] .cTag.seg{background:#1e1b4b;color:#c7d2fe;border-color:#3730a3}`;
  document.head.appendChild(css);
})();
