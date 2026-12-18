
/* ---------- Aide « ? » sur chaque écran + recherche partout depuis le haut ---------- */
(function(){
  if(typeof render !== 'function' || typeof A === 'undefined') return;
  // Vidéos YouTube (à remplir quand les vidéos seront prêtes) : {ventes:'https://youtu.be/…'}
  const HELP_VIDEOS = {};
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
  A.helpv = () => { const v = view, h = H[v] || [(typeof SUB !== 'undefined' && SUB[v]) || 'Cet écran', ['Touchez les boutons pour agir. En cas de doute, posez votre question à BASILUA TECH.']], vid = HELP_VIDEOS[v];
    sheet('Aide : ' + h[0], `<ul style="margin:0 0 14px 18px;padding:0;line-height:1.5">${h[1].map(x => `<li style="margin-bottom:6px">${esc(x)}</li>`).join('')}</ul>
      ${vid ? `<a class="btn primary block" href="${esc(vid)}" target="_blank" rel="noopener" style="margin-bottom:8px">Voir la vidéo</a>` : ''}
      <a class="btn block" href="guide.html" target="_blank" rel="noopener" style="margin-bottom:8px">Guide complet</a>
      <a class="btn wa block" href="${supportLink('Bonjour BASILUA TECH, j\'ai une question sur l\'écran « ' + h[0] + ' » : ')}" target="_blank" rel="noopener">${ico('wa')} Poser une question</a>`); };
  try{ if(typeof ACT_PERM !== 'undefined') delete ACT_PERM.helpv; }catch(_){ }
  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{
      const T = document.getElementById('top'); if(T && !T.querySelector('#helpBtn')){
        const liv = typeof ONLINE !== 'undefined' && ONLINE && ONLINE.role === 'livreur';
        const html = (!liv && view !== 'home' ? `<button class="ntbell topic" id="topSearch" data-a="gsearch" aria-label="Rechercher partout">${SEARCH_SVG}</button>` : '') + `<button class="ntbell topic" id="helpBtn" data-a="helpv" aria-label="Aide" style="font-weight:800;font-size:17px">?</button>`;
        const at = T.querySelector('#ntbell') || T.querySelector('#syncpill'); if(at) at.insertAdjacentHTML('beforebegin', html); else T.insertAdjacentHTML('beforeend', html); }
    }catch(e){ console.error(e); } return out; };
  const css = document.createElement('style'); css.textContent = '.top .topic{display:grid;place-items:center;color:inherit;width:34px;padding:0}.top .grow{min-width:0}'; document.head.appendChild(css);
})();
