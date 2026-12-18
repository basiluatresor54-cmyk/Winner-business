import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n, (c,a[:80]); s=s.replace(a,b)
# A. case « Déjà payé » dans le formulaire de vente
rep("""      <div class="f"><span>Statut</span><div class="seg" id="segS">""",
"""      <label class="f" id="preBox" style="display:none;gap:8px;align-items:center;margin-bottom:8px"><input type="checkbox" name="prepaid" ${m && m.pre && !shipOf(m) ? 'checked' : ''} style="width:auto"> <b>Déjà payé par le client</b> <span class="note">(Mobile Money… le livreur n'encaisse rien)</span></label><p class="note" id="preNote" style="margin:-4px 0 10px;display:none"></p>
      <div class="f"><span>Statut</span><div class="seg" id="segS">""")
# B. comportement de la case
rep("""  if(E.credit) E.credit.onchange = () => { $('#creditBox').style.display = E.credit.checked ? '' : 'none'; };""",
"""  if(E.credit) E.credit.onchange = () => { $('#creditBox').style.display = E.credit.checked ? '' : 'none'; };
  if(E.prepaid){
    const pp = () => { const L = E.loc.value, sh = !!(E.shipOn && E.shipOn.checked); $('#preBox').style.display = L && !sh ? 'flex' : 'none'; if(!L || sh) E.prepaid.checked = false;
      const n = $('#preNote'); if(E.prepaid.checked){ const ft = typeof feeTxt === 'function' ? feeTxt(L) : ''; n.textContent = ft ? 'Le livreur demande seulement les frais de livraison au client : ' + ft + '.' : 'Le livreur n\\'encaisse rien chez le client.'; n.style.display = ''; } else n.style.display = 'none'; };
    E.prepaid.addEventListener('change', () => { if(E.prepaid.checked){ if(E.credit && E.credit.checked){ E.credit.checked = false; $('#creditBox').style.display = 'none'; } if(E.pay && (!E.pay.value || E.pay.value === 'Cash')) E.pay.value = 'Mobile Money'; } pp(); });
    if(E.credit) E.credit.addEventListener('change', () => { if(E.credit.checked && E.prepaid.checked){ E.prepaid.checked = false; pp(); } });
    E.loc.addEventListener('change', pp); if(E.shipOn) E.shipOn.addEventListener('change', pp);
    pp();
  }""")
# C. enregistrement : « déjà payé » aussi sans expédition
rep("""    if(type === 'vente' && E.shipOn){
      if(E.shipOn.checked){ shipRec""", """    if(type === 'vente' && (E.shipOn || E.prepaid)){
      if(E.shipOn && E.shipOn.checked){ shipRec""")
rep("""      delete rec.ship; if(preOn){""", """      if(!shipRec && E.prepaid && E.prepaid.checked && rec.liv && !(E.credit && E.credit.checked)) preOn = true;
      delete rec.ship; if(preOn){""")
rep("""    if(type === 'vente' && E.shipOn){
      // une seule ligne de la commande porte l'expédition""", """    if(type === 'vente' && (E.shipOn || E.prepaid)){
      // une seule ligne de la commande porte l'expédition""")
# D. message au livreur
rep("""${fee && !shipOf(m) ? '\\n🛵 Frais de livraison (pour vous) : ' + fee : ''}""",
"""${fee && !shipOf(m) ? (items.every(it => it.pre) ? '\\n🛵 Frais de livraison à demander au client (pour vous) : ' : '\\n🛵 Frais de livraison (pour vous) : ') + fee : ''}""")
open(p,'w',encoding='utf-8').write(s); print('patched')
