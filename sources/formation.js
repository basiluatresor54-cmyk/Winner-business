
/* ---------- Formation : apprendre l'application, vidéo par vidéo, étape par étape ---------- */
(function(){
  if(typeof A === 'undefined' || typeof render !== 'function') return;
  const MODS = [
    ['Démarrer', [['u6nHM_vhcO8', 'Créer votre compte et votre boutique'], ['-mBfGNGEGxo', "Installer l'application sur votre téléphone"], ['sqDs5RlmDdw', 'Ajouter vos produits'], ['Zm5mXCD4DdI', 'Enregistrer la marchandise reçue']]],
    ['Vendre', [['FZxyM_K68bI', 'La vente rapide en boutique'], ['S2KYux_ABqc', 'Vendre avec livraison'], ['3FoyImNq_vc', 'Vendre à crédit'], ['n-x7qMq5uqc', "Les promesses d'achat"], ['hCDI_NA4780', 'La clôture de caisse']]],
    ['Les livreurs', [['4jItlC5rCd0', 'Ajouter un livreur'], ['BGCTDhK6bIU', 'Confier du stock au livreur'], ['b9ussD6dI8Q', 'Versements, commissions et point du soir'], ['y4KSbta5rQQ', "L'écran du livreur"]]],
    ["L'équipe et le suivi", [['KK37ckGiZGA', 'Inviter un vendeur ou un gérant'], ['apaR2ejMI-I', "Les tâches de l'équipe"], ['sTxLg5U4QTc', "Journal et message à l'équipe"], ['c53WyMh9XgU', 'Rapport, bilan et produits à racheter']]],
    ['Les produits', [['PIdVJMIVU5I', 'Scanner les codes-barres'], ['gPEAWkntw9E', 'Imprimer les étiquettes'], ['nsOIIx7zcGw', 'Tailles, couleurs et marques'], ['D3FSCS-E6bc', 'Les packs'], ['JBSRt2_zaas', 'Pharmacie : lots et péremption']]],
    ['Clients et vente en ligne', [['mt0xojFzDak', 'Promotions et partage WhatsApp'], ['q8fcqsk9OnE', 'Ouvrir votre boutique en ligne'], ['pevxEXTl0fM', 'Recevoir les commandes en ligne'], ['KXwwqqg-bbI', 'Clients, fidélité et relance']]],
    ['Import, dépenses et abonnement', [['LBfFeVIlmUI', 'Les commandes import'], ['vkWBfEsg4r4', 'Les dépenses et les pertes'], ['gI7aB7tXRFM', 'Activer votre abonnement']]],
    ['Bonus : par métier', [['Zdvc5-qcvbA', "Toutes les nouveautés de l'application"], ['7BGqwieL3A4', 'Vendeurs de téléphones : IMEI, garantie et stock'], ['8qnu8kritM4', 'Pharmacie : stock, péremption et ventes']]]
  ];
  const ALL = []; MODS.forEach(([m, L], mi) => L.forEach(([id, t]) => ALL.push({id, t, m, mi})));
  const N = ALL.length;
  window.__formation = ALL;
  const key = () => 'stock_formation_' + ((typeof ONLINE !== 'undefined' && ONLINE && ONLINE.user && ONLINE.user.id) || 'local');
  const seenGet = () => { try{ return JSON.parse(localStorage.getItem(key()) || '{}'); }catch(_){ return {}; } };
  const seenSet = o => { try{ localStorage.setItem(key(), JSON.stringify(o)); }catch(_){ } };
  const nextIdx = () => { const s = seenGet(), i = ALL.findIndex(v => !s[v.id]); return i < 0 ? 0 : i; };
  const nSeen = () => { const s = seenGet(); return ALL.filter(v => s[v.id]).length; };
  const bar = (n, h = 8) => `<div style="height:${h}px;border-radius:99px;background:var(--line,#e5e7eb);overflow:hidden"><div style="height:100%;width:${Math.round(n / N * 100)}%;background:var(--brand);border-radius:99px"></div></div>`;
  const isLiv = () => typeof ONLINE !== 'undefined' && ONLINE && ONLINE.role === 'livreur';

  // Liste des modules
  A.formation = () => { const s = seenGet(), n = nSeen(), nx = ALL[nextIdx()];
    sheet('Formation', `<p class="note" style="margin-bottom:8px">Apprenez l'application étape par étape, une courte vidéo à la fois.</p>
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:4px"><span>${n} / ${N} vidéos vues</span><span>${Math.round(n / N * 100)} %</span></div>${bar(n)}
      <button class="btn primary block" style="margin:12px 0" data-a="fmplay:${ALL.indexOf(nx)}">${n ? (n === N ? 'Revoir depuis le début' : 'Continuer : ' + esc(nx.t)) : 'Commencer la formation'}</button>
      ${MODS.map(([m, L], mi) => { const d = L.filter(([id]) => s[id]).length; return `<div class="sec"><h2>${mi + 1}. ${esc(m)} <span class="note" style="font-weight:600">· ${d}/${L.length}</span></h2></div>
        <div class="list">${L.map(([id, t]) => { const i = ALL.findIndex(v => v.id === id); return `<button class="it fmRow" data-a="fmplay:${i}" style="align-items:center;gap:10px;width:100%;text-align:left">
          <span class="fmNum ${s[id] ? 'on' : ''}">${s[id] ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>' : i + 1}</span>
          <span class="m" style="min-width:0"><span class="t" style="white-space:normal">${esc(t)}</span></span></button>`; }).join('')}</div>`; }).join('')}
      ${n ? `<button class="link" style="margin-top:14px" data-a="fmreset">Tout remettre à zéro</button>` : ''}`); };

  // Une vidéo, avec Précédent / Suivant
  A.fmplay = v => { const i = Math.max(0, Math.min(N - 1, parseInt(v, 10) || 0)), it = ALL[i], s = seenGet();
    sheet(`Étape ${i + 1} / ${N}`, `<div class="note" style="margin-bottom:4px">${esc(it.mi + 1 + '. ' + it.m)}</div><b style="display:block;font-size:17px;margin-bottom:10px">${esc(it.t)}</b>
      <div class="fmVid"><iframe src="https://www.youtube-nocookie.com/embed/${it.id}?rel=0&modestbranding=1&playsinline=1" title="${esc(it.t)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>
      <a class="link" href="https://www.youtube.com/watch?v=${it.id}" target="_blank" rel="noopener" style="display:inline-block;margin:8px 0 12px;font-size:13.5px">La vidéo ne s'affiche pas ? Ouvrir sur YouTube</a>
      <button class="btn primary block" data-a="fmdone:${i}">${i + 1 < N ? "J'ai compris : vidéo suivante" : "J'ai compris : terminer"}</button>
      <div style="display:flex;gap:8px;margin-top:8px">${i > 0 ? `<button class="btn" style="flex:1" data-a="fmplay:${i - 1}">Précédente</button>` : ''}<button class="btn" style="flex:1" data-a="formation">Toutes les étapes</button></div>
      <p class="note" style="margin-top:10px">${s[it.id] ? 'Déjà vue.' : ''} Une question ? <a class="link" href="${supportLink("Bonjour BASILUA TECH, j'ai une question sur la vidéo « " + it.t + ' » : ')}" target="_blank" rel="noopener">Écrivez-nous sur WhatsApp</a></p>`); };
  A.fmdone = v => { const i = parseInt(v, 10) || 0, s = seenGet(); s[ALL[i].id] = today(); seenSet(s);
    if(i + 1 < N) A.fmplay(i + 1); else { sheet('Formation terminée', `<p style="margin-bottom:12px">Bravo ! Vous avez vu les ${N} vidéos. Vous connaissez maintenant toute l'application.</p><button class="btn primary block" data-a="formation">Revoir les étapes</button>`); }
    try{ if(view === 'plus' || view === 'home') render(); }catch(_){ } };
  A.fmreset = async () => { if(typeof ask === 'function' && !await ask('Remettre la formation à zéro ?', 'Remettre à zéro')) return; seenSet({}); A.formation(); try{ render(); }catch(_){ } };
  try{ if(typeof ACT_PERM !== 'undefined') ['formation', 'fmplay', 'fmdone', 'fmreset'].forEach(k => delete ACT_PERM[k]); }catch(_){ }

  // Carte dans « Plus » + lien dans l'aide « ? »
  const card = () => { const n = nSeen(), nx = ALL[nextIdx()];
    return `<div class="card" id="fmCard" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><div style="flex:1"><b style="font-size:16px">Formation</b><div class="note">Apprendre l'application en ${N} courtes vidéos</div></div><span class="pill">${n}/${N}</span></div>${bar(n, 6)}
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn primary" style="flex:1" data-a="fmplay:${ALL.indexOf(nx)}">${n ? (n === N ? 'Revoir' : 'Continuer') : 'Commencer'}</button><button class="btn" data-a="formation">Les étapes</button></div></div>`; };
  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{ const M = document.getElementById('main');
      if(M && view === 'plus' && !isLiv() && !M.querySelector('#fmCard')){ const gs = M.querySelector('[data-a="gsearch"]'), g = gs ? [...M.children].find(c => c.contains(gs)) : null;
        if(g) g.insertAdjacentHTML('afterend', card()); else M.insertAdjacentHTML('afterbegin', card()); }
    }catch(e){ console.error(e); } return out; };
  if(typeof A.helpv === 'function'){ const h0 = A.helpv;
    A.helpv = function(){ const r = h0.apply(this, arguments); try{ const w = document.getElementById('faqWa'); if(w && !document.getElementById('fmHelp')) w.closest('.card').insertAdjacentHTML('beforebegin', `<button class="btn primary block" id="fmHelp" style="margin-top:12px" data-a="formation">Formation complète : ${N} vidéos, étape par étape</button>`); }catch(_){ } return r; }; }
  const css = document.createElement('style');
  css.textContent = '.fmVid{position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:#000}.fmVid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.fmNum{flex:0 0 28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:12.5px;font-weight:800;background:var(--line,#e5e7eb);color:inherit}.fmNum.on{background:var(--brand);color:var(--brand-ink,#fff)}';
  document.head.appendChild(css);
})();
