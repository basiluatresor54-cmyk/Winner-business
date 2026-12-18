
/* ---------- Relances des clients, messages et annonces (BASILUA TECH) + « Faire ma pub » pour les vendeurs ---------- */
(function(){
  if(typeof A === 'undefined' || typeof render !== 'function' || typeof ONLINE === 'undefined') return;
  const YT = id => 'https://www.youtube.com/watch?v=' + id;
  const VID = {debut:'u6nHM_vhcO8', produits:'sqDs5RlmDdw', vente:'S2KYux_ABqc', rapide:'FZxyM_K68bI', abo:'gI7aB7tXRFM', livreur:'4jItlC5rCd0'};
  const dDiff = (a, b) => Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5);
  const ago = ts => ts ? Math.max(0, Math.floor((Date.now() - Date.parse(ts)) / 864e5)) : null;
  const first = n => String(n || '').trim().split(/\s+/)[0] || '';
  const fill = (t, s) => String(t).replace(/\{nom\}/g, first(s.owner_name) || '').replace(/\{boutique\}/g, s.name || '').replace(/\{jours\}/g, s._days ?? '').replace(/\{lien\}/g, APP_LINK).replace(/ +\n/g, '\n').replace(/Bonjour  /, 'Bonjour ');
  const waTo = (ph, msg) => waLink('+' + String(ph || '').replace(/\D/g, ''), msg);

  /* ===== 1) BASILUA TECH : qui relancer, et pourquoi ===== */
  let USE = null, useAt = 0;
  const loadUse = async (force) => { if(!ONLINE.admin) return; if(!force && USE && Date.now() - useAt < 60e3) return;
    try{ const {data, error} = await sb.rpc('admin_shop_usage'); if(!error){ USE = new Map((data || []).map(u => [u.shop_id, u])); useAt = Date.now(); } }catch(_){ } };
  const REL = {
    essai_fin:{t:'Essai bientôt fini', c:'o', v:'abo', m:"Bonjour {nom} 👋\nC'est Tresor de BASILUA TECH. Votre essai gratuit de *{boutique}* se termine dans {jours} jour(s).\nPour continuer sans perdre vos données : 2,9 $ par mois seulement (ou 26 $ pour 1 an).\nVoici comment activer en 2 minutes : {video}\nJe peux vous aider maintenant si vous voulez 🙏"},
    expire:{t:'Essai ou abonnement terminé', c:'r', v:'abo', m:"Bonjour {nom} 👋\nC'est Tresor de BASILUA TECH. Votre compte *{boutique}* est en pause : vos données sont gardées.\nQu'est-ce qui vous a manqué dans l'application ? Votre avis m'aide beaucoup.\nPour réactiver : {video}"},
    jamais:{t:'N\'a encore rien commencé', c:'r', v:'produits', m:"Bonjour {nom} 👋\nC'est Tresor de BASILUA TECH. Vous avez ouvert *{boutique}* mais vous n'avez pas encore mis vos produits.\nCette vidéo de 2 minutes vous montre comment faire : {video}\nSi vous voulez, on le fait ensemble au téléphone, ça prend 5 minutes 🙏"},
    pas_vente:{t:'Produits ajoutés, aucune vente', c:'o', v:'vente', m:"Bonjour {nom} 👋\nC'est Tresor de BASILUA TECH. Vos produits sont bien dans *{boutique}* 👍\nProchaine étape : enregistrer votre première vente. Regardez ici : {video}\nUne question ? Répondez simplement à ce message."},
    arret:{t:'Ne l\'utilise plus', c:'o', v:'rapide', m:"Bonjour {nom} 👋\nC'est Tresor de BASILUA TECH. Je n'ai pas vu d'activité sur *{boutique}* depuis {jours} jours.\nTout va bien ? Si quelque chose bloque, dites-le-moi : je règle ça avec vous 🙏"},
    renouv:{t:'Abonnement bientôt fini', c:'b', v:'abo', m:"Bonjour {nom} 👋\nC'est Tresor de BASILUA TECH. L'abonnement de *{boutique}* se termine dans {jours} jour(s).\nPour ne pas être coupé, vous pouvez renouveler dès maintenant (1 an = 26 $, le moins cher).\nMerci pour votre confiance 🙏"}
  };
  function diag(s){ const u = (USE && USE.get(s.id)) || {}; if(u.owner_is_admin) return null;
    const t = today(), left = s.paid_until ? dDiff(s.paid_until, t) : null, info = subInfo(s) || {};
    let k = null, days = null;
    if(s.status === 'essai' && left !== null && left >= 0 && left <= 2){ k = 'essai_fin'; days = left; }
    else if(info.cls === 'bad'){ k = 'expire'; }
    else if(!num(u.n_products) && !num(u.n_ventes)){ k = 'jamais'; }
    else if(!num(u.n_ventes)){ k = 'pas_vente'; }
    else if(u.last_move && ago(u.last_move) >= 5){ k = 'arret'; days = ago(u.last_move); }
    else if(s.status === 'actif' && left !== null && left >= 0 && left <= 7){ k = 'renouv'; days = left; }
    if(!k) return null; return {k, days, u, recent:u.last_relance && ago(u.last_relance) < 3}; }
  const ORDER = ['essai_fin', 'expire', 'jamais', 'pas_vente', 'arret', 'renouv'];
  const relList = () => (ADM.shops || []).map(s => ({s, d:diag(s)})).filter(x => x.d).sort((a, b) => (a.d.recent - b.d.recent) || (ORDER.indexOf(a.d.k) - ORDER.indexOf(b.d.k)));
  const blockedAt = u => !num(u.n_products) ? 'mettre ses produits' : !num(u.n_ventes) ? (num(u.n_livreurs) ? 'enregistrer sa première vente' : 'ajouter un livreur ou faire sa première vente') : '';
  const relMsg = (s, d) => fill(REL[d.k].m.replace('{video}', YT(VID[REL[d.k].v])), Object.assign({}, s, {_days:d.days}));
  A.relances = async () => { if(!ONLINE.admin) return; sheet('Clients à relancer', '<p class="note">Chargement…</p>'); await loadUse(true);
    const L = relList(); const row = ({s, d}) => { const u = d.u, R = REL[d.k];
      return `<div class="it relIt" style="flex-direction:column;align-items:stretch;gap:6px;${d.recent ? 'opacity:.6' : ''}"><div style="display:flex;gap:8px;align-items:center"><span class="tdDot ${R.c}"></span><b style="flex:1">${esc(s.name)}</b><span class="note">${esc(s.owner_name || '')}</span></div>
        <div style="font-weight:700;font-size:14px">${esc(R.t)}${d.days !== null ? ' · ' + d.days + ' j' : ''}</div>${blockedAt(u) ? `<div style="font-size:13.5px">Bloqué à : <b>${esc(blockedAt(u))}</b></div>` : ''}
        <div class="note">${num(u.n_products)} produit(s) · ${num(u.n_ventes)} vente(s) · ${num(u.n_livreurs)} livreur(s) · inscrit le ${esc(dAbs(String(s.created_at).slice(0, 10)))}${u.owner_last_login ? ' · dernière connexion ' + (ago(u.owner_last_login) ? 'il y a ' + ago(u.owner_last_login) + ' j' : "aujourd'hui") : ''}${u.last_relance ? ' · relancé il y a ' + ago(u.last_relance) + ' j (' + num(u.n_relances) + ' fois)' : ''}</div>
        <div style="display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap">${s.owner_phone ? `<a class="btn sm" href="tel:+${esc(String(s.owner_phone).replace(/\D/g, ''))}">Appeler</a><a class="btn sm wa relWa" href="${waTo(s.owner_phone, relMsg(s, d))}" target="_blank" rel="noopener" data-shop="${s.id}" data-k="${d.k}">${ico('wa')} Relancer</a>` : '<span class="note">Pas de numéro</span>'}<button class="btn sm" data-a="relok:${s.id}|${d.k}">Noter relancé</button></div></div>`; };
    $('#shb').innerHTML = `<p class="note" style="margin-bottom:8px">Les clients qui ont créé leur compte mais n'arrivent pas à utiliser l'application, et ceux à ne pas perdre. Le message est déjà écrit, avec la bonne vidéo.</p>
      ${L.length ? `<div class="list">${L.map(row).join('')}</div>` : '<div class="card empty">Personne à relancer aujourd\'hui. Bravo !</div>'}`;
    $('#shb').querySelectorAll('.relWa').forEach(a => a.addEventListener('click', () => { sb.rpc('admin_mark_relance', {p_shop:a.dataset.shop, p_kind:a.dataset.k, p_note:'WhatsApp'}).then(() => { useAt = 0; }, () => {}); })); };
  A.relok = async v => { const [id, k] = String(v).split('|'); await sb.rpc('admin_mark_relance', {p_shop:id, p_kind:k, p_note:'noté'}); toast('Noté : relancé'); A.relances(); };

  /* ===== 2) BASILUA TECH : messages à mes clients (par groupe) ===== */
  const GROUPS = {tous:'Tous mes clients', essai:'En essai gratuit', payants:'Abonnés (payants)', inactifs:'N\'utilisent plus (5 jours et plus)', jamais:'N\'ont jamais commencé', fin:'Abonnement ou essai fini bientôt (7 jours)'};
  const TPL = {
    nouv:['Nouveautés', "Bonjour {nom} 👋\nBonne nouvelle pour *{boutique}* : l'application BASILUA TECH · Réseau & Vente s'améliore !\n✅ Accueil « À faire aujourd'hui » : le plus urgent en premier\n✅ Mot de passe oublié : réglé en 2 touches\n✅ Formation : apprenez tout en courtes vidéos (Plus → Formation)\n✅ Sauvegarde Excel\nOuvrez l'application pour en profiter : {lien}"],
    an:['Offre 1 an', "Bonjour {nom} 👋\nOffre BASILUA TECH pour *{boutique}* : l'abonnement 1 an à 26 $ seulement (au lieu de 34,8 $ au mois).\nVous êtes tranquille toute l'année, sans penser au paiement chaque mois.\nRépondez « OUI » et je vous envoie le numéro Mobile Money 🙏"],
    form:['Formation', "Bonjour {nom} 👋\nPour bien utiliser *{boutique}*, il y a maintenant une Formation dans l'application : Plus → Formation.\n32 courtes vidéos, étape par étape, à votre rythme 🎓\nEt si vous bloquez quelque part, écrivez-moi ici."],
    libre:['Message libre', "Bonjour {nom} 👋\n"]
  };
  const inGroup = (s, g) => { const d = diag(s), u = (USE && USE.get(s.id)) || {}, info = subInfo(s) || {}, left = s.paid_until ? dDiff(s.paid_until, today()) : null; if(u.owner_is_admin) return false;
    return g === 'tous' || (g === 'essai' && s.status === 'essai' && info.cls !== 'bad') || (g === 'payants' && s.status === 'actif' && info.cls !== 'bad')
      || (g === 'inactifs' && u.last_move && ago(u.last_move) >= 5) || (g === 'jamais' && !num(u.n_ventes)) || (g === 'fin' && left !== null && left >= 0 && left <= 7); };
  const tplGet = () => { try{ return JSON.parse(localStorage.getItem('stock_adm_tpl') || '{}'); }catch(_){ return {}; } };
  A.admmsg = async () => { if(!ONLINE.admin) return; await loadUse(); let sent = new Set();
    sheet('Messages à mes clients', `<div class="row2">${field('Groupe', `<select id="amG">${Object.entries(GROUPS).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select>`)}${field('Modèle', `<select id="amT">${Object.entries(TPL).map(([k, [l]]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select>`)}</div>
      ${field('Message ({nom} et {boutique} sont remplacés pour chacun)', `<textarea id="amM" rows="8"></textarea>`)}
      <p class="note" id="amN" style="margin:4px 0 8px"></p><button class="btn wa block" id="amGo">${ico('wa')} Envoyer au suivant</button><div class="list" id="amL" style="margin-top:10px"></div>`);
    const G = $('#amG'), T = $('#amT'), M = $('#amM');
    const setTpl = () => { M.value = tplGet()[T.value] || TPL[T.value][1]; };
    const list = () => (ADM.shops || []).filter(s => s.owner_phone && inGroup(s, G.value));
    const draw = () => { const L = list(), left = L.filter(s => !sent.has(s.id)); $('#amN').textContent = `${L.length} client(s) dans ce groupe · ${left.length} à envoyer`;
      $('#amL').innerHTML = L.map(s => `<div class="it" style="align-items:center;gap:8px"><div class="m"><div class="t">${esc(s.name)}</div><div class="d">${esc(s.owner_name || '')} · +${esc(s.owner_phone)}</div></div>${sent.has(s.id) ? '<span class="pill">Envoyé</span>' : `<a class="btn sm wa amOne" href="#" data-id="${s.id}">${ico('wa')}</a>`}</div>`).join('');
      $('#amL').querySelectorAll('.amOne').forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.id); }); };
    const go = id => { const s = (ADM.shops || []).find(x => x.id === id); if(!s) return; window.open(waTo(s.owner_phone, fill(M.value, s)), '_blank'); sent.add(id);
      sb.rpc('admin_mark_relance', {p_shop:id, p_kind:'msg:' + T.value, p_note:''}).then(() => {}, () => {}); draw(); };
    G.onchange = () => { sent = new Set(); draw(); }; T.onchange = () => { setTpl(); };
    M.oninput = () => { const o = tplGet(); o[T.value] = M.value; try{ localStorage.setItem('stock_adm_tpl', JSON.stringify(o)); }catch(_){ } };
    $('#amGo').onclick = () => { const n = list().find(s => !sent.has(s.id)); if(!n) return toast('Tout le groupe a reçu le message'); go(n.id); };
    setTpl(); draw(); };

  /* ===== 3) Annonce dans l'application ===== */
  const TG = {tous:'Toutes les boutiques', essai:'Boutiques en essai', actif:'Boutiques abonnées'};
  A.admann = async () => { if(!ONLINE.admin) return; sheet('Annonce dans l\'application', '<p class="note">Chargement…</p>');
    const {data} = await sb.rpc('admin_list_announcements'); const L = data || [], now = Date.now();
    const live = a => a.active && (!a.ends_at || Date.parse(a.ends_at) > now);
    $('#shb').innerHTML = `<p class="note" style="margin-bottom:10px">L'annonce s'affiche en haut de l'accueil de chaque patron, gérant et vendeur, jusqu'à ce qu'il la ferme. Les livreurs ne la voient pas.</p>
      <form id="anf" novalidate>${field('Titre *', `<input name="title" maxlength="80" required placeholder="Ex : Nouveau : la Formation en vidéos">`)}${field('Texte', `<textarea name="body" maxlength="400" rows="3" placeholder="Ex : Apprenez toute l'application en 32 courtes vidéos."></textarea>`)}
      <div class="row2">${field('Texte du bouton', `<input name="btn_label" maxlength="30" placeholder="Ex : Voir la vidéo">`)}${field('Lien du bouton (https://…)', `<input name="btn_url" maxlength="300" placeholder="https://youtu.be/…">`)}</div>
      <div class="row2">${field('Pour qui', `<select name="target">${Object.entries(TG).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select>`)}${field('Pendant combien de jours', `<input name="days" type="number" min="1" max="90" value="7">`)}</div>
      <p class="auth-msg" id="anMsg"></p><button class="btn primary block">Publier l'annonce</button></form>
      <div class="sec"><h2>Annonces</h2></div>${L.length ? `<div class="list">${L.map(a => `<div class="it" style="align-items:center;gap:8px"><div class="m"><div class="t" style="white-space:normal">${esc(a.title)}</div><div class="d">${esc(TG[a.target] || a.target)} · ${live(a) ? 'en cours' + (a.ends_at ? " jusqu'au " + esc(dAbs(a.ends_at.slice(0, 10))) : '') : 'terminée'}</div></div>${live(a) ? `<button class="btn sm" data-a="annend:${a.id}">Arrêter</button>` : ''}</div>`).join('')}</div>` : '<p class="note">Aucune annonce pour le moment.</p>'}`;
    $('#anf').onsubmit = async e => { e.preventDefault(); const E = e.target.elements, p = {title:E.title.value.trim(), body:E.body.value.trim(), btn_label:E.btn_label.value.trim(), btn_url:E.btn_url.value.trim(), target:E.target.value, days:E.days.value};
      if(!p.title) return $('#anMsg').textContent = 'Écrivez un titre.'; if(p.btn_url && !/^https:\/\//.test(p.btn_url)) return $('#anMsg').textContent = 'Le lien doit commencer par https://';
      const {error} = await sb.rpc('admin_save_announcement', {p}); if(error) return $('#anMsg').textContent = error.message; toast('Annonce publiée'); ANN = null; A.admann(); loadAnn(true); }; };
  A.annend = async id => { await sb.rpc('admin_end_announcement', {p_id:id}); toast('Annonce arrêtée'); A.admann(); loadAnn(true); };

  // Côté utilisateurs : bannière en haut de l'accueil
  let ANN = null, annAt = 0;
  const annSeen = () => { try{ return JSON.parse(localStorage.getItem('stock_ann_seen') || '{}'); }catch(_){ return {}; } };
  async function loadAnn(force){ if(!ONLINE.shop || ONLINE.role === 'livreur') return; if(!force && ANN && Date.now() - annAt < 15 * 60e3) return; annAt = Date.now();
    try{ const {data, error} = await sb.from('app_announcements').select('id,title,body,btn_label,btn_url,target,created_at').order('created_at', {ascending:false}).limit(5);
      if(!error && Array.isArray(data)){ const was = JSON.stringify(ANN); ANN = data; if(JSON.stringify(ANN) !== was && view === 'home') render(); } }catch(_){ } }
  window.__loadAnn = loadAnn;
  const annFor = () => { if(!ANN || !ONLINE.shop || ONLINE.role === 'livreur') return null; const st = ONLINE.shop.status, seen = annSeen();
    return ANN.find(a => !seen[a.id] && (a.target === 'tous' || a.target === st)) || null; };
  A.annclose = id => { const s = annSeen(); s[id] = 1; try{ localStorage.setItem('stock_ann_seen', JSON.stringify(s)); }catch(_){ } render(); };
  const annCard = a => `<div class="card annCard" id="annCard" style="margin-bottom:12px"><div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1"><div class="note" style="font-weight:700;letter-spacing:.04em;text-transform:uppercase;font-size:11.5px">BASILUA TECH</div><b style="font-size:16px;display:block;margin:2px 0 4px">${esc(a.title)}</b>${a.body ? `<div style="font-size:14px;line-height:1.4">${esc(a.body)}</div>` : ''}</div><button class="x" data-a="annclose:${a.id}" aria-label="Fermer" style="flex:none">×</button></div>
    ${a.btn_url && /^https:\/\//.test(a.btn_url) ? `<a class="btn primary block" style="margin-top:10px" href="${esc(a.btn_url)}" target="_blank" rel="noopener">${esc(a.btn_label || 'Voir')}</a>` : ''}</div>`;

  /* ===== 4) Le client qui n'arrive pas à commencer : aide sur son accueil ===== */
  (window.__todoExtra = window.__todoExtra || []).push(() => { if(!ONLINE.shop || !['proprietaire', 'gerant'].includes(ONLINE.role)) return [];
    if(typeof window.__begOn === 'function' && document.getElementById('onbNew')) return []; // déjà guidé par « Vos premiers pas »
    if(S.moves.some(m => m.type === 'vente' || m.type === 'cmd')) return [];
    const noProd = !S.products.length, fi = (window.__formation || []).findIndex(v => v.id === (noProd ? VID.produits : VID.vente));
    return [{p:1, c:'b', t:noProd ? 'Commencez : ajoutez vos produits' : 'Faites votre première vente', d:noProd ? 'Une courte vidéo vous montre comment faire, étape par étape.' : 'Vos produits sont prêts. La vidéo vous montre comment enregistrer une vente.', a:[[fi >= 0 ? 'fmplay:' + fi : 'formation', 'Voir la vidéo'], ['helpme', "Besoin d'aide"]]}]; });
  A.helpme = () => { window.open(supportLink(`Bonjour BASILUA TECH, j'ai besoin d'aide pour commencer avec ma boutique « ${S.settings.shop || ''} ».`), '_blank'); };

  /* ===== 5) « Faire ma pub » : tous les outils de pub des vendeurs au même endroit ===== */
  const shopLink = () => { try{ return S.settings.catalog && ONLINE.shop && typeof BOUTIQUE_URL !== 'undefined' ? BOUTIQUE_URL + '?s=' + ONLINE.shop.id : ''; }catch(_){ return ''; } };
  const PUBT = {
    nouv:['Nouveauté', p => `🆕 *NOUVEAU chez ${S.settings.shop || 'nous'} !*\n\n✨ *${p.name}*${p.details ? '\n' + p.details : ''}\n💵 Prix : *${amt(num(p.sell), p.cur)}*\n\n📦 Livraison rapide\n👉 Commandez maintenant !`],
    promo:['Promotion', p => { const pr = promoOf(p); return `🔥 *PROMO${pr ? ' -' + pr + ' %' : ''} !*\n\n*${p.name}*\n${pr ? '❌ Avant : ' + amt(num(p.old), p.cur) + '\n' : ''}✅ Maintenant : *${amt(num(p.sell), p.cur)}*\n\n⏳ Offre limitée, ne ratez pas !\n👉 Écrivez-nous vite pour commander.`; }],
    stock:['Stock limité', p => `⚠️ *Il ne reste que quelques pièces !*\n\n*${p.name}* — ${amt(num(p.sell), p.cur)}\n\nBeaucoup de clients l'ont déjà pris cette semaine 🙌\n👉 Réservez le vôtre maintenant avant la rupture.`],
    avis:['Avis client', p => `⭐⭐⭐⭐⭐ *Nos clients sont contents !*\n\n« J'ai reçu ma commande de *${p.name}* rapidement, je recommande ! »\n\n💵 ${amt(num(p.sell), p.cur)}\n👉 À votre tour : commandez aujourd'hui.`],
    quest:['Question au public', p => `❓ *Petite question :*\n\nVous cherchez ${/^[aeiouyh]/i.test(p.name) ? "de l'" : 'du '}*${p.name}* de qualité, à bon prix et livré chez vous ?\n\nRépondez « OUI » en commentaire ou en message 👇 et on vous explique tout !\n💵 ${amt(num(p.sell), p.cur)}`]
  };
  const WEEK = [['Lundi', 'nouv'], ['Mardi', 'promo'], ['Mercredi', 'avis'], ['Jeudi', 'quest'], ['Vendredi', 'stock'], ['Samedi', 'promo'], ['Dimanche', 'avis']];
  const pubText = (k, p) => { const L = shopLink(), wa = S.settings.wa || ''; return PUBT[k][1](p) + (L ? '\n\n🛒 Voir tous nos produits : ' + L : '') + (wa ? '\n📞 WhatsApp : ' + wa : ''); };
  const staffOk = () => !!(ONLINE.shop && ['proprietaire', 'gerant', 'vendeur'].includes(ONLINE.role)) || !!ONLINE.admin;
  A.pubhub = () => { if(!staffOk()) return; const td = WEEK[(new Date().getDay() + 6) % 7];
    const tools = [['wastatus', 'Statuts WhatsApp du jour', 'Images prêtes de vos produits pour votre statut'], ['sharep', 'Partager des produits', 'Photo + prix + lien, sur WhatsApp ou Facebook'], ['bqqr', 'Affiche QR à imprimer', 'Pour la vitrine ou le comptoir : les clients scannent et commandent'], ['gmopen', 'Message à mes clients', 'Promo ou nouveauté à plusieurs clients']].filter(([a]) => typeof A[a] === 'function');
    sheet('Faire ma pub', `<div class="card" style="margin-bottom:12px"><div class="note" style="font-weight:700">Idée du jour · ${td[0]}</div><b style="display:block;margin:2px 0 8px">Publiez un message « ${esc(PUBT[td[1]][0])} »</b><button class="btn primary block" data-a="pubtext:${td[1]}">Écrire le message du jour</button></div>
      <div class="sec"><h2>Textes de pub prêts</h2></div><div class="chips" style="flex-wrap:wrap">${Object.entries(PUBT).map(([k, [l]]) => `<button class="chip" data-a="pubtext:${k}">${esc(l)}</button>`).join('')}</div>
      <div class="sec"><h2>Images et partages</h2></div><div class="list">${tools.map(([a, t, d]) => `<button class="it" data-a="${a}" style="width:100%;text-align:left"><span class="m"><span class="t" style="display:block">${esc(t)}</span><span class="d" style="display:block;white-space:normal">${esc(d)}</span></span>${ico('chev')}</button>`).join('')}</div>
      <div class="sec"><h2>Le plan de la semaine</h2></div><div class="list">${WEEK.map(([j, k]) => `<button class="it" data-a="pubtext:${k}" style="width:100%;text-align:left"><span class="m"><span class="t" style="display:block">${j}</span><span class="d" style="display:block">${esc(PUBT[k][0])}</span></span>${ico('chev')}</button>`).join('')}</div>
      <p class="note" style="margin-top:10px">Astuce : publiez 2 fois par jour, le matin et le soir. Un statut WhatsApp reste 24 heures.</p>`); };
  A.pubtext = k => { if(!PUBT[k]) return; const P = [...S.products].filter(p => !p.hidden).sort((a, b) => (promoOf(b) - promoOf(a)) || String(a.name).localeCompare(String(b.name), 'fr'));
    if(!P.length) return toast('Ajoutez d\'abord des produits');
    sheet('Texte de pub · ' + PUBT[k][0], `${field('Produit', `<select id="ptP">${P.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>`)}
      <div class="chips" style="flex-wrap:wrap;margin-bottom:8px">${Object.entries(PUBT).map(([kk, [l]]) => `<button class="chip ${kk === k ? 'on' : ''}" data-pk="${kk}">${esc(l)}</button>`).join('')}</div>
      ${field('Message (vous pouvez le modifier)', `<textarea id="ptT" rows="11"></textarea>`)}
      <a class="btn wa block" id="ptWa" href="#" target="_blank" rel="noopener">${ico('wa')} Envoyer sur WhatsApp (statut ou groupe)</a>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" style="flex:1" id="ptCopy">Copier (pour Facebook)</button>${navigator.share ? '<button class="btn" style="flex:1" id="ptShare">Partager…</button>' : ''}</div>
      <button class="link" style="margin-top:10px" data-a="pubhub">‹ Faire ma pub</button>`);
    let cur = k; const T = $('#ptT'), sel = $('#ptP');
    const upd = () => { T.value = pubText(cur, prod(sel.value)); link(); }, link = () => { $('#ptWa').href = 'https://wa.me/?text=' + encodeURIComponent(T.value); };
    sel.onchange = upd; T.oninput = link; document.querySelectorAll('#shb [data-pk]').forEach(b => b.onclick = () => { cur = b.dataset.pk; document.querySelectorAll('#shb [data-pk]').forEach(x => x.classList.toggle('on', x === b)); upd(); });
    $('#ptCopy').onclick = () => copyText(T.value); if($('#ptShare')) $('#ptShare').onclick = () => navigator.share({text:T.value}).catch(() => {}); upd(); };
  try{ if(typeof ACT_PERM !== 'undefined') ['pubhub', 'pubtext', 'annclose', 'helpme'].forEach(x => delete ACT_PERM[x]); }catch(_){ }

  /* ===== Les cartes ===== */
  let annFirst = false;
  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{ const M = document.getElementById('main'); if(!M) return out;
      if(!annFirst && ONLINE.shop){ annFirst = true; setTimeout(() => loadAnn(), 3000); }
      if(view === 'home'){ const a = annFor(); if(a && !M.querySelector('#annCard')){ const t = M.querySelector('#todoHome'); if(t) t.insertAdjacentHTML('beforebegin', annCard(a)); else M.insertAdjacentHTML('afterbegin', annCard(a)); } }
      if(view === 'plus' && staffOk() && ONLINE.role !== 'livreur' && !M.querySelector('#pubCard')){ const f = M.querySelector('#fmCard'); const h = `<div class="card" id="pubCard" style="margin-bottom:12px;display:flex;align-items:center;gap:10px"><div style="flex:1"><b style="font-size:16px">Faire ma pub</b><div class="note">Textes prêts, statuts WhatsApp, affiches, plan de la semaine</div></div><button class="btn primary" data-a="pubhub">Ouvrir</button></div>`; if(f) f.insertAdjacentHTML('afterend', h); }
      if(view === 'admin' && ONLINE.admin && !M.querySelector('#mkCard')){ const k = M.querySelector('.kpis'); const n = USE ? relList().filter(x => !x.d.recent).length : null;
        const h = `<div class="card" id="mkCard" style="margin-top:12px"><b>Relances et marketing</b><p class="note" style="margin:4px 0 10px">Les clients qui n'arrivent pas à utiliser l'application, vos messages et vos annonces.</p>
          <button class="btn primary block" data-a="relances">Clients à relancer${n !== null ? ' (' + n + ')' : ''}</button><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" style="flex:1" data-a="admmsg">Messages à mes clients</button><button class="btn" style="flex:1" data-a="admann">Annonce dans l'app</button></div></div>`;
        if(k) k.insertAdjacentHTML('afterend', h); else M.insertAdjacentHTML('afterbegin', h);
        if(!USE) loadUse().then(() => { if(view === 'admin' && USE) render(); }); }
    }catch(e){ console.error(e); } return out; };
  const css = document.createElement('style'); css.textContent = '.annCard{border:2px solid var(--brand);background:linear-gradient(135deg,rgba(var(--g1-rgb,15,118,110),.10),rgba(var(--g2-rgb,15,118,110),.04))}#annCard .x{width:32px;height:32px;border-radius:50%;border:0;background:var(--line,#e5e7eb);font-size:20px;line-height:1;cursor:pointer}';
  document.head.appendChild(css);
})();
