
/* ---------- Premier jour simple : une étape à la fois, avec sa vidéo de la Formation ---------- */
(function(){
  if(typeof A === 'undefined' || typeof render !== 'function' || typeof onbSteps !== 'function') return;
  const FM = () => window.__formation || [];
  const fmIdx = id => FM().findIndex(v => v.id === id);
  const seenFm = () => { try{ return JSON.parse(localStorage.getItem('stock_formation_' + ((ONLINE && ONLINE.user && ONLINE.user.id) || 'local')) || '{}'); }catch(_){ return {}; } };
  const installed = () => { try{ return (typeof isStandalone === 'function' && isStandalone()) || localStorage.getItem('stock_installed') === '1'; }catch(_){ return false; } };
  // Chaque étape, dans les mots du commerçant, avec sa vidéo
  const MAP = {
    'new:produit':['Mettre vos produits (nom et prix)', 'Le reste de l\'application se remplit à partir de vos produits.', 'sqDs5RlmDdw'],
    'newliv':['Ajouter votre livreur', 'Vous saurez toujours ce qu\'il a reçu, livré, et l\'argent qu\'il doit.', '4jItlC5rCd0'],
    'new:entree':['Dire combien vous avez en stock', 'Notez la marchandise que vous avez reçue : l\'application compte ensuite pour vous.', 'Zm5mXCD4DdI'],
    'new:vente':['Enregistrer votre première vente', 'Une commande avec livraison : le reçu part au client et au livreur.', 'S2KYux_ABqc'],
    'quick':['Faire votre première vente', 'Une vente au comptoir, en quelques secondes.', 'FZxyM_K68bI'],
    'nav:reglages':['Mettre votre logo', 'Il apparaît sur vos reçus et vos factures : vos clients vous reconnaissent.', '']
  };
  function steps(){ const L = onbSteps().map(([, t, ok, a]) => { const m = MAP[a] || [t, '', '']; return {t:m[0], why:m[1], vid:m[2], ok:!!ok, a}; });
    L.push({t:"Installer l'application sur votre téléphone", why:'Une icône sur l\'écran d\'accueil : elle s\'ouvre vite, même sans internet.', vid:'-mBfGNGEGxo', ok:installed(), a:'install'}); return L; }
  const staffOwner = () => typeof ONLINE !== 'undefined' && ONLINE && ONLINE.shop && ['proprietaire', 'gerant'].includes(ONLINE.role);
  const allKey = () => 'stock_beg_all_' + ((ONLINE && ONLINE.shop && ONLINE.shop.id) || 'local');
  const begOn = () => { try{ if(!staffOwner() || S.settings.onbOff || localStorage.getItem(allKey()) === '1') return false; if(S.moves.some(m => m.type === 'vente' || m.type === 'cmd')) return false; return onbSteps().some(x => !x[2]); }catch(_){ return false; } }; // seulement avant la première vente
  window.__begOn = begOn;

  // La carte « Vos premiers pas », nouvelle version (remplace l'ancienne à l'affichage, même logique)
  const o0 = onbCard;
  onbCard = function(){ if(S.settings.onbOff || !staffOwner()) return o0.apply(this, arguments);
    const L = steps(), done = L.filter(x => x.ok).length; if(done === L.length) return '';
    const nx = L.find(x => !x.ok), fi = nx.vid ? fmIdx(nx.vid) : -1, fs = seenFm(), nFm = FM().filter(v => fs[v.id]).length;
    return `<div class="card" id="onbNew" style="margin-bottom:12px;border:2px solid var(--brand)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:16px">Vos premiers pas</b><span class="pill">${done} / ${L.length}</span></div>
      <div style="height:6px;border-radius:6px;background:var(--line,#e5e7eb);margin:10px 0 12px;overflow:hidden"><div style="height:100%;width:${Math.round(done / L.length * 100)}%;background:var(--brand)"></div></div>
      <div class="note" style="font-weight:700;text-transform:uppercase;letter-spacing:.04em;font-size:11.5px">Maintenant</div>
      <b style="display:block;font-size:18px;margin:2px 0 4px">${esc(nx.t)}</b><div class="note" style="margin-bottom:10px">${esc(nx.why)}</div>
      <div style="display:flex;gap:8px"><button class="btn primary" style="flex:1" data-a="${esc(nx.a)}">Le faire maintenant</button>${fi >= 0 ? `<button class="btn" style="flex:1" data-a="fmplay:${fi}">Voir la vidéo</button>` : ''}</div>
      <div class="list" style="margin-top:12px">${L.map((x, i) => `<button class="it" ${x.ok ? 'style="opacity:.55;cursor:default"' : `data-a="${esc(x.a)}"`}><span class="fmNum ${x.ok ? 'on' : ''}">${x.ok ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>' : i + 1}</span><span class="m"><span class="t" style="display:block;white-space:normal;${x.ok ? 'text-decoration:line-through' : ''}">${esc(x.t)}</span></span>${x.ok ? '' : ico('chev')}</button>`).join('')}</div>
      <button class="it" data-a="formation" style="width:100%;text-align:left;margin-top:8px;border-top:1px solid var(--line,#e5e7eb)"><span class="m"><span class="t" style="display:block">Formation complète</span><span class="d" style="display:block">${nFm} / ${FM().length} vidéos vues · apprenez tout, étape par étape</span></span>${ico('chev')}</button>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><a class="link" style="font-size:13px" href="${supportLink("Bonjour BASILUA TECH, j'ai besoin d'aide pour : " + nx.t)}" target="_blank" rel="noopener">Besoin d'aide ? WhatsApp</a><button class="link" data-a="onboff" style="font-size:12.5px">Masquer le guide</button></div></div>`; };

  // Pas de fausse alerte « stock bas » tant que rien n'a été rentré en stock
  if(typeof alertsCard === 'function'){ const ac = alertsCard;
    alertsCard = function(st, low){ try{ if(!S.moves.some(m => m.type === 'entree' || m.type === 'inventaire')) low = []; }catch(_){ } return ac.call(this, st, low); }; }

  // Mode démonstration : boutique d'exemple, puis « Effacer l'exemple et commencer »
  if(typeof A.demo === 'function'){ const d0 = A.demo;
    A.demo = async function(){ const n0 = S.moves.length; await d0.apply(this, arguments); if(S.moves.length > n0){ S.settings.demoOn = today(); save(); render(); } }; }
  A.democlear = async () => { if(!await ask("Effacer la boutique d'exemple (produits, livreurs, ventes d'exemple) et commencer avec vos vrais produits ? Vos réglages (nom, logo, couleurs) sont gardés.", "Effacer l'exemple")) return;
    const k = S.settings; S = defaults(); S.settings = Object.assign(defaults().settings, k); delete S.settings.demoOn; delete S.settings.onbOff; save(); view = 'home'; render(); toast('Exemple effacé : à vous de jouer !'); };
  try{ if(typeof ACT_PERM !== 'undefined'){ ACT_PERM.democlear = 'supprimer'; delete ACT_PERM.begall; } }catch(_){ }
  const demoBan = () => `<div class="card" id="demoBan" style="margin-bottom:12px;border:2px dashed var(--brand)"><b>Boutique d'exemple</b><div class="note" style="margin:4px 0 10px">Ces produits, livreurs et ventes sont des exemples pour découvrir l'application. Quand vous êtes prêt, effacez-les et mettez vos vrais produits.</div><button class="btn primary block" data-a="democlear">Effacer l'exemple et commencer</button></div>`;

  // Écrans vides qui expliquent
  const EMPTY = {
    livreurs:[() => !S.livreurs.length, 'Vos livreurs apparaîtront ici', 'Ajoutez votre livreur : vous saurez ce qu\'il a reçu, livré, et l\'argent qu\'il doit.', 'newliv', 'Ajouter un livreur', '4jItlC5rCd0'],
    ventes:[() => !S.moves.some(m => m.type === 'vente'), 'Vos ventes apparaîtront ici', 'Enregistrez une commande : le reçu part au client et au livreur sur WhatsApp.', 'new:vente', 'Nouvelle vente', 'S2KYux_ABqc'],
    clients:[() => !S.moves.some(m => m.type === 'vente' || m.type === 'cmd'), 'Vos clients apparaîtront ici', 'Chaque client est ajouté tout seul quand vous enregistrez une vente avec son nom et son numéro.', 'new:vente', 'Enregistrer une vente', 'KXwwqqg-bbI'],
    depenses:[() => !S.moves.some(m => m.type === 'depense'), 'Vos dépenses apparaîtront ici', 'Transport, pub, loyer… notez-les : elles sont retirées du bénéfice pour voir ce qui vous reste vraiment.', 'money:depense', 'Noter une dépense', 'vkWBfEsg4r4']
  };
  const emptyCard = ([, t, d, a, l, vid]) => { const fi = fmIdx(vid); return `<div class="card" id="emptyHelp" style="margin-bottom:12px;text-align:center;padding:22px 16px"><b style="font-size:17px;display:block;margin-bottom:6px">${esc(t)}</b><div class="note" style="margin-bottom:14px">${esc(d)}</div><button class="btn primary block" data-a="${esc(a)}">${esc(l)}</button>${fi >= 0 ? `<button class="btn block" style="margin-top:8px" data-a="fmplay:${fi}">Voir la vidéo (2 minutes)</button>` : ''}</div>`; };

  A.begall = () => { try{ localStorage.setItem(allKey(), '1'); }catch(_){ } render(); };
  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{ const M = document.getElementById('main'); if(!M) return out;
      if(view === 'home' && staffOwner()){
        if(S.settings.demoOn && !M.querySelector('#demoBan')){ const g = M.querySelector('[data-a="gsearch"]'), gc = g ? [...M.children].find(c => c.contains(g)) : null; if(gc) gc.insertAdjacentHTML('afterend', demoBan()); else M.insertAdjacentHTML('afterbegin', demoBan()); }
        { const o = M.querySelector('#onbNew'), t = M.querySelector('#todoHome'); if(o && t && (t.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_FOLLOWING)) t.before(o); } // le guide d'abord
        if(begOn() && !S.settings.demoOn){ const keep = el => (el.id === 'todoHome' && !!el.querySelector('.tdIt')) || el.matches('.cover, #onbNew, #annCard, #demoBan, .card.empty, #begAll') || !!el.querySelector('[data-a="gsearch"], [data-a="paysub"]') || (el.classList.contains('subban') && !el.querySelector('[data-a="pushon"], [data-a="install"]'));
          [...M.children].forEach(el => { if(!keep(el)) el.classList.add('begHide'); });
          if(!M.querySelector('#begAll')) M.insertAdjacentHTML('beforeend', `<button class="link" id="begAll" data-a="begall" style="display:block;margin:6px auto 0">Afficher tout l'accueil</button>`); } }
      const E = EMPTY[view]; if(E && staffOwner() && E[0]() && !M.querySelector('#emptyHelp')){ const g = M.querySelector('[data-a="gsearch"]'), gc = g ? [...M.children].find(c => c.contains(g)) : null; if(gc) gc.insertAdjacentHTML('afterend', emptyCard(E)); else M.insertAdjacentHTML('afterbegin', emptyCard(E)); }
    }catch(e){ console.error(e); } return out; };
  const css = document.createElement('style'); css.textContent = '#main > .begHide{display:none!important}'; document.head.appendChild(css);
})();
