
/* ---------- Aide « ? » sur chaque écran + recherche partout depuis le haut ---------- */
(function(){
  if(typeof render !== 'function' || typeof A === 'undefined') return;
  const H = {
    home:['Accueil', ["« À faire aujourd'hui » montre le plus urgent en premier : clients pas satisfaits, livraisons en retard, rendez-vous, alertes, suivis.", "Touchez un bouton dans la liste pour agir tout de suite.", "Le bouton + en bas ajoute une vente, une entrée de stock ou une dépense.", "La barre « Un mot » cherche partout : client, produit, livreur, vente."]],
    stock:['Stock', ['Chaque produit montre ce qui reste au dépôt et chez les livreurs.', "Pour ajouter de la marchandise : bouton + puis « Entrée de stock ».", "Pour donner des produits à un livreur : « Envoi au livreur ».", 'Un produit en stock bas apparaît sur l\'accueil.']],
    ventes:['Ventes et livraisons', ['Toutes les commandes : en attente, en cours, livrées, annulées.', 'Touchez une vente pour la voir, la relancer, la passer à un autre livreur ou l\'annuler.', 'La date de livraison prévue sert aux alertes de retard.', 'Le reçu peut être envoyé au client sur WhatsApp.']],
    livreurs:['Livreurs', ['Chaque livreur avec sa ville, son stock et l\'argent qu\'il doit verser.', 'Touchez un livreur pour voir son relevé, enregistrer un versement ou payer sa commission.', 'Pour l\'inviter dans l\'application : Plus → Équipe.']],
    plus:['Plus', ['Tous les autres outils : clients, dépenses, bilan, rapport, réglages, équipe…', 'Utilisez la recherche en haut pour trouver vite un outil.']],
    clients:['Clients', ['Le répertoire de tous vos clients, avec la date du dernier achat.', 'Pastille verte : client récent. Orange : à relancer. Rouge : pas d\'achat depuis longtemps.', 'Les onglets trient : nouveaux, fidèles (VIP), à risque, perdus, ont reporté, pas encore commandé.', '« Message groupé » envoie le même message à plusieurs clients sur WhatsApp.']],
    depenses:['Dépenses', ['Notez chaque dépense (transport, pub, loyer…). Elles sont retirées du bénéfice.']],
    bilan:['Bilan du mois', ['Ventes, achats, commissions, dépenses et bénéfice final du mois choisi.']],
    credits:['Ventes à crédit', ['Les clients qui doivent encore de l\'argent. Notez chaque paiement reçu.']],
    livre:['Le Livre', ['Toutes les opérations, dans l\'ordre. Utile pour vérifier ou corriger une erreur.']],
    reglages:['Réglages', ['Nom de la boutique, logo, couleur, frais de livraison, taux du dollar…', 'Changer mon mot de passe, et le code de secours pour le patron.']],
    import:['Commandes import', ['Les commandes passées à l\'étranger : étapes (commandé, expédié, arrivé, livré), lots et paiements du client.']],
    stockhist:['Historique du stock', ['Chaque entrée et sortie de stock, jour par jour.']],
    rapport:['Rapport de la semaine', ['Le résumé de la semaine, et le sérieux des livreurs.']],
    releve:['Relevé du livreur', ['Ce que le livreur a reçu, vendu, versé, et ce qu\'il doit encore.']],
    jour:['Rapport du jour', ['Les ventes et l\'argent de la journée.']],
    equipe:['Équipe', ['Invitez un livreur, un vendeur ou un gérant avec son numéro.', 'Si quelqu\'un a oublié son mot de passe : touchez « Mot de passe » à côté de son nom.']],
    moi:['Mes livraisons', ['Vos commandes à livrer aujourd\'hui, en premier celles relancées par le patron.', 'Touchez une commande pour appeler la cliente, la marquer « Livré » ou la reporter avec une raison.', 'Le soir, versez l\'argent et notez le versement.']]
  };
  const SEARCH_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
  // Questions fréquentes : chaque question mène à la vidéo YouTube (chaîne Winner business) qui y répond
  const YT = id => 'https://www.youtube.com/watch?v=' + id;
  const FAQ = [
    // [question, vidéo, écrans, mots en plus, réponse courte (si pas de vidéo)]
    ['Comment créer mon compte et ma boutique ?', 'u6nHM_vhcO8', 'home reglages', 'inscription ouvrir commencer debut demarrer'],
    ["Comment installer l'application sur mon téléphone ?", '-mBfGNGEGxo', 'home plus', 'installer ecran accueil icone android iphone telecharger'],
    ['Comment ajouter mes produits ?', 'sqDs5RlmDdw', 'stock', 'produit article prix photo nouveau creer'],
    ['Comment enregistrer la marchandise que je reçois ?', 'Zm5mXCD4DdI', 'stock', 'entree stock arrivage reception fournisseur ajouter quantite'],
    ['Comment faire une vente rapide en boutique ?', 'FZxyM_K68bI', 'home ventes', 'vendre comptoir caisse vente sur place'],
    ['Comment enregistrer une vente avec livraison ?', 'S2KYux_ABqc', 'ventes livreurs home', 'commande livrer client adresse whatsapp coller recu'],
    ['Comment vendre à crédit et suivre les dettes ?', '3FoyImNq_vc', 'credits ventes', 'credit dette doit payer plus tard reste'],
    ['Comment faire la clôture de caisse ?', 'hCDI_NA4780', 'home jour', 'cloture caisse fin journee argent compter'],
    ['Comment ajouter un livreur ?', '4jItlC5rCd0', 'livreurs equipe', 'livreur nouveau ville ajouter'],
    ['Comment confier du stock à un livreur ?', 'BGCTDhK6bIU', 'livreurs stock', 'envoi donner produits livreur stock livreur'],
    ['Comment noter un versement et payer la commission du livreur ?', 'b9ussD6dI8Q', 'livreurs releve', 'versement argent commission point du soir payer livreur mobile money'],
    ['Comment inviter un vendeur ou un gérant ?', 'KK37ckGiZGA', 'equipe', 'inviter equipe gerant vendeur vendeuse acces compte'],
    ['Comment voir le rapport, le bilan et les produits à racheter ?', 'c53WyMh9XgU', 'bilan rapport home', 'benefice bilan rapport mois semaine racheter'],
    ['Comment activer ou renouveler mon abonnement ?', 'gI7aB7tXRFM', 'reglages home', 'abonnement payer activer renouveler essai prix mobile money'],
    ['Comment scanner les codes-barres ?', 'PIdVJMIVU5I', 'stock ventes', 'scanner code barre camera'],
    ['Comment imprimer les étiquettes ?', 'gPEAWkntw9E', 'stock', 'imprimer etiquette prix code'],
    ['Pharmacie : comment gérer les lots et la péremption ?', 'JBSRt2_zaas', 'stock', 'pharmacie lot peremption date expiration medicament'],
    ['Comment gérer les tailles, couleurs et marques ?', 'nsOIIx7zcGw', 'stock', 'taille couleur marque vetement chaussure variante'],
    ['Comment créer un pack (plusieurs produits ensemble) ?', 'D3FSCS-E6bc', 'stock', 'pack coffret kit ensemble'],
    ['Comment faire une promotion et la partager sur WhatsApp ?', 'mt0xojFzDak', 'stock clients', 'promo promotion reduction partager whatsapp statut'],
    ['Comment ouvrir ma boutique en ligne ?', 'q8fcqsk9OnE', 'reglages boutique', 'boutique en ligne site lien vitrine'],
    ['Comment recevoir les commandes de ma boutique en ligne ?', 'pevxEXTl0fM', 'ventes boutique', 'commande en ligne recevoir site'],
    ['Comment suivre mes clients, la fidélité et les relances ?', 'KXwwqqg-bbI', 'clients', 'client fidelite relance repertoire message groupe vip'],
    ["Comment noter une promesse d'achat ?", 'n-x7qMq5uqc', 'clients ventes', 'promesse reserver plus tard'],
    ['Comment gérer les commandes import (Chine, Dubaï…) ?', 'LBfFeVIlmUI', 'import', 'import chine dubai expedie arrive lot commande etranger'],
    ['Comment noter les dépenses et les pertes ?', 'vkWBfEsg4r4', 'depenses stock', 'depense perte casse transport pub loyer'],
    ['Livreur : comment utiliser mon écran ?', 'y4KSbta5rQQ', 'moi livreurs', 'livreur livre reporter mes livraisons'],
    ["Comment donner des tâches à l'équipe ?", 'apaR2ejMI-I', 'equipe home', 'tache equipe travail'],
    ["Comment utiliser le journal et envoyer un message à l'équipe ?", 'sTxLg5U4QTc', 'journal equipe', 'journal message equipe historique'],
    ['Quelles sont les nouveautés de l\'application ?', 'Zdvc5-qcvbA', 'home plus', 'nouveau nouveautes epargne relance'],
    ['Vendeur de téléphones : IMEI et garantie ?', '7BGqwieL3A4', 'stock ventes', 'telephone imei garantie smartphone'],
    ['Pharmacie : comment gérer le stock et les ventes ?', '8qnu8kritM4', 'stock ventes', 'pharmacie medicament'],
    // Réponses écrites (pas encore de vidéo)
    ['Un livreur est en retard : comment le relancer ?', '', 'home ventes livreurs', 'relance retard livreur pas livre', 'Touchez la commande puis « Relancer le livreur ». La livraison passe à aujourd\'hui et il reçoit une notification. Vous voyez quand il l\'a vue.'],
    ['Comment passer une commande à un autre livreur ?', '', 'ventes home', 'changer livreur autre reprise', 'Touchez la commande puis « Autre livreur ». Le premier livreur est prévenu et le nouveau reçoit la commande.'],
    ["J'ai oublié mon mot de passe", '', 'home reglages equipe moi', 'mot de passe oublie connexion code secours', "Sur l'écran de connexion : « Mot de passe oublié ? ». Livreur, vendeur ou gérant : la demande va chez le patron. Patron : utilisez votre code de secours (Plus → Réglages)."],
    ['Comment envoyer un message à plusieurs clients ?', '', 'clients', 'message groupe plusieurs clients whatsapp diffusion', 'Plus → Clients → « Message groupé ». Choisissez le groupe ou la catégorie, le message est prêt, puis envoyez.'],
    ['Comment faire une sauvegarde Excel ?', '', 'reglages', 'sauvegarde excel exporter fichier', 'Plus → Réglages → « Sauvegarde Excel ». Le fichier contient ventes, stock, livreurs, clients, dépenses et toutes les opérations.'],
    ['Le client a déjà payé, reste la livraison : comment faire ?', '', 'ventes', 'deja paye avance livraison seulement', 'Dans la vente, cochez « Déjà payé ». Le livreur ne demande alors que les frais de livraison.']
  ];
  const nrm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ');
  const STOP = new Set(['comment', 'je', 'j', 'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'mon', 'ma', 'mes', 'a', 'et', 'ou', 'pour', 'faire', 'est', 'ce', 'que', 'qui', 'en', 'sur', 'avec', 'il', 'on', 'l', 'd']);
  const words = t => nrm(t).split(' ').filter(w => w.length > 1 && !STOP.has(w));
  const FQ = FAQ.map(([q, v, w, k, a]) => ({q, v, w:w.split(' '), a:a || '', t:nrm(q + ' ' + k + ' ' + (a || ''))}));
  const findFaq = txt => { const W = words(txt); if(!W.length) return [];
    return FQ.map(f => { let sc = 0; W.forEach(w => { if(f.t.includes(' ' + w) || f.t.startsWith(w)) sc += 2; else if(w.length > 3 && f.t.includes(w.slice(0, -1))) sc += 1; }); return [sc, f]; }).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map(x => x[1]); };
  window.__faqFind = findFaq;
  const faqRow = f => `<div class="faqIt">${f.v ? `<a href="${YT(f.v)}" target="_blank" rel="noopener" class="faqTh"><img src="https://i.ytimg.com/vi/${f.v}/mqdefault.jpg" alt="" loading="lazy" onerror="this.style.display='none'"><span class="faqPl"></span></a>` : ''}
      <div class="faqM"><div class="faqQ">${esc(f.q)}</div>${f.a ? `<div class="faqA">${esc(f.a)}</div>` : ''}${f.v ? `<a class="link" href="${YT(f.v)}" target="_blank" rel="noopener">Regarder la vidéo</a>` : ''}</div></div>`;
  A.helpv = () => { const v = view, h = H[v] || [(typeof SUB !== 'undefined' && SUB[v]) || 'Cet écran', ['Touchez les boutons pour agir. En cas de doute, posez votre question à BASILUA TECH.']];
    const here = FQ.filter(f => f.w.includes(v)), others = FQ.filter(f => !f.w.includes(v) && f.v);
    sheet('Aide : ' + h[0], `<input class="search" id="faqIn" placeholder="Tapez votre question (ex : livreur, crédit, mot de passe)" autocomplete="off" style="margin-bottom:10px">
      <div id="faqRes"></div>
      <div id="faqDef"><details style="margin-bottom:10px"><summary style="font-weight:700;cursor:pointer">Sur cet écran</summary><ul style="margin:8px 0 0 18px;padding:0;line-height:1.5">${h[1].map(x => `<li style="margin-bottom:6px">${esc(x)}</li>`).join('')}</ul></details>
      ${here.length ? `<div class="sec"><h2>Questions sur cet écran</h2></div>${here.map(faqRow).join('')}` : ''}
      <div class="sec"><h2>Toutes les vidéos</h2></div>${others.map(faqRow).join('')}</div>
      <div class="card" style="margin-top:12px"><b>Vous ne trouvez pas votre réponse ?</b><a class="btn wa block" style="margin-top:8px" href="${supportLink('Bonjour BASILUA TECH, j\'ai une question sur l\'écran « ' + h[0] + ' » : ')}" target="_blank" rel="noopener" id="faqWa">${ico('wa')} Posez votre question sur WhatsApp</a>
      <a class="btn block" href="guide.html" target="_blank" rel="noopener" style="margin-top:8px">Guide complet</a></div>`);
    const inp = document.getElementById('faqIn'), res = document.getElementById('faqRes'), def = document.getElementById('faqDef'), wa = document.getElementById('faqWa');
    inp.oninput = () => { const t = inp.value.trim(); if(!t){ res.innerHTML = ''; def.hidden = false; wa.href = supportLink('Bonjour BASILUA TECH, j\'ai une question sur l\'écran « ' + h[0] + ' » : '); return; }
      const L = findFaq(t); def.hidden = true; wa.href = supportLink('Bonjour BASILUA TECH, j\'ai une question : ' + t);
      res.innerHTML = L.length ? `<p class="note" style="margin-bottom:6px">${L.length} réponse(s) :</p>${L.map(faqRow).join('')}` : `<p class="note" style="margin:6px 0 10px">Aucune vidéo ne répond encore à cette question. Envoyez-la-nous sur WhatsApp : on vous répond vite.</p>`; }; };
  try{ if(typeof ACT_PERM !== 'undefined') delete ACT_PERM.helpv; }catch(_){ }
  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{
      const T = document.getElementById('top'); if(T && !T.querySelector('#helpBtn')){
        const liv = typeof ONLINE !== 'undefined' && ONLINE && ONLINE.role === 'livreur';
        const html = (!liv && view !== 'home' ? `<button class="ntbell topic" id="topSearch" data-a="gsearch" aria-label="Rechercher partout">${SEARCH_SVG}</button>` : '') + `<button class="ntbell topic" id="helpBtn" data-a="helpv" aria-label="Aide" style="font-weight:800;font-size:17px">?</button>`;
        const at = T.querySelector('#ntbell') || T.querySelector('#syncpill'); if(at) at.insertAdjacentHTML('beforebegin', html); else T.insertAdjacentHTML('beforeend', html); }
    }catch(e){ console.error(e); } return out; };
  const css = document.createElement('style'); css.textContent = '.top .topic{display:grid;place-items:center;color:inherit;width:34px;padding:0}.top .grow{min-width:0}' + '.faqIt{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--line,#e5e7eb);align-items:flex-start}.faqTh{position:relative;flex:0 0 112px;height:63px;border-radius:10px;overflow:hidden;background:#0002;display:block}.faqTh img{width:100%;height:100%;object-fit:cover;display:block}.faqPl{position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(0,0,0,.6)}.faqPl:after{content:"";position:absolute;left:12px;top:9px;border-left:10px solid #fff;border-top:6px solid transparent;border-bottom:6px solid transparent}.faqM{flex:1;min-width:0}.faqQ{font-weight:700;font-size:14.5px;line-height:1.3}.faqA{font-size:13.5px;color:var(--muted);margin:3px 0}.faqM .link{font-size:13.5px;font-weight:700}'; document.head.appendChild(css);
})();
