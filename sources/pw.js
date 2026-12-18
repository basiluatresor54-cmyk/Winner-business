
/* ---------- Mot de passe oublié : code de secours du patron, demandes de l'équipe au patron ---------- */
(function(){
  if(typeof ONLINE === 'undefined' || typeof A === 'undefined') return;
  try{ if(typeof ACT_PERM !== 'undefined'){ ACT_PERM.pwreq = 'equipe'; ACT_PERM.pwcode = 'equipe'; } }catch(_){ }
  const isOwner = () => ONLINE && ONLINE.shop && ONLINE.role === 'proprietaire';
  const myDigits = () => { try{ return String(ONLINE.user.email || '').split('@')[0]; }catch(_){ return ''; } };
  const ccNow = () => { try{ return localStorage.getItem('stock_online_cc') || '243'; }catch(_){ return '243'; } };
  const errTxt = e => { const m = (e && (e.message || e.msg)) || ''; return /fetch|network|Failed/i.test(m) ? 'Pas de connexion internet. Réessayez.' : (m || 'Erreur, réessayez.'); };
  const phoneRow = () => `<div class="row3" style="grid-template-columns:1.1fr 2fr">${field('Pays', `<select name="cc">${ccOptions(ccNow())}</select>`)}${field('Votre numéro de téléphone', `<input name="phone" type="tel" required autocomplete="tel" placeholder="0812345678">`)}</div>`;

  /* 1) Écran de connexion : « Mot de passe oublié ? » */
  if(typeof showAuth === 'function'){ const sa0 = showAuth;
    showAuth = function(mode){ const r = sa0.apply(this, arguments); try{ if((mode || 'login') === 'login' && !document.getElementById('pwFg')){ const f = document.getElementById('authf');
        if(f){ f.insertAdjacentHTML('afterend', `<button type="button" class="btn block" id="pwFg" style="margin-top:10px">Mot de passe oublié ?</button>`); document.getElementById('pwFg').onclick = forgot; } } }catch(e){ console.error(e); } return r; }; }
  function forgot(){
    const el = authShell(`<h3 style="margin-bottom:6px">Mot de passe oublié</h3><p class="note" style="margin-bottom:14px">Qui êtes-vous ?</p>
      <button type="button" class="btn primary block" id="fgM">Je suis livreur, vendeur ou gérant</button><p class="note" style="margin:6px 0 14px">Votre patron reçoit la demande et vous donne un nouveau mot de passe.</p>
      <button type="button" class="btn primary block" id="fgP">Je suis le patron</button><p class="note" style="margin:6px 0 14px">Avec votre code de secours.</p>
      <button type="button" class="link" id="fgBack">‹ Retour à la connexion</button>`);
    el.querySelector('#fgM').onclick = forgotMember; el.querySelector('#fgP').onclick = forgotOwner; el.querySelector('#fgBack').onclick = () => showAuth('login'); }
  function forgotMember(){
    const el = authShell(`<h3 style="margin-bottom:10px">Demander au patron</h3><form id="fgf" novalidate>${phoneRow()}<p class="auth-msg" id="fgMsg"></p>
      <button class="btn primary block" id="fgGo">Envoyer la demande</button></form><button type="button" class="link" id="fgBack" style="margin-top:12px">‹ Retour</button>`);
    el.querySelector('#fgBack').onclick = forgot;
    el.querySelector('#fgf').onsubmit = async e => { e.preventDefault(); const E = e.target.elements, d = telDigits(E.cc.value, E.phone.value), b = el.querySelector('#fgGo');
      if(d.length < 8){ el.querySelector('#fgMsg').textContent = 'Numéro de téléphone invalide.'; return; }
      b.disabled = true; const {error} = await sb.rpc('pw_request', {p_phone:d}); b.disabled = false;
      if(error){ el.querySelector('#fgMsg').textContent = errTxt(error); return; }
      authShell(`<h3 style="margin-bottom:10px">Demande envoyée</h3><p class="note" style="margin-bottom:14px">Votre patron la voit sur son accueil. Il vous enverra le nouveau mot de passe par WhatsApp. Pour aller plus vite, appelez-le.</p>
        <button type="button" class="btn primary block" id="fgOk">Retour à la connexion</button>`).querySelector('#fgOk').onclick = () => showAuth('login'); }; }
  function forgotOwner(){
    const el = authShell(`<h3 style="margin-bottom:10px">Patron : nouveau mot de passe</h3><form id="fgf" novalidate>${phoneRow()}
      ${field('Code de secours', `<input name="code" required autocomplete="off" autocapitalize="characters" placeholder="Ex : ABCDE-12345" style="letter-spacing:.06em;font-weight:700">`)}
      ${field('Nouveau mot de passe', `<input name="pw" type="text" required minlength="6" maxlength="72" autocomplete="new-password" placeholder="6 caractères minimum">`)}
      <p class="auth-msg" id="fgMsg"></p><button class="btn primary block" id="fgGo">Changer et me connecter</button></form>
      <p class="note" style="margin-top:12px">Pas de code de secours ? <a class="link" href="${supportLink('Bonjour BASILUA TECH, j\'ai oublié mon mot de passe Réseau & Vente (patron). Mon numéro : ')}" target="_blank" rel="noopener">Contactez BASILUA TECH sur WhatsApp</a></p>
      <button type="button" class="link" id="fgBack" style="margin-top:8px">‹ Retour</button>`);
    el.querySelector('#fgBack').onclick = forgot;
    el.querySelector('#fgf').onsubmit = async e => { e.preventDefault(); const E = e.target.elements, d = telDigits(E.cc.value, E.phone.value), m = el.querySelector('#fgMsg'), b = el.querySelector('#fgGo'), pw = E.pw.value.trim();
      if(d.length < 8) return m.textContent = 'Numéro de téléphone invalide.';
      if(E.code.value.replace(/[^A-Za-z0-9]/g, '').length < 10) return m.textContent = 'Le code de secours a 10 lettres et chiffres.';
      if(pw.length < 6) return m.textContent = 'Mot de passe : 6 caractères minimum.';
      b.disabled = true; b.textContent = 'Patientez…';
      const {data, error} = await sb.rpc('pw_recover', {p_phone:d, p_code:E.code.value, p_password:pw});
      const bad = error ? errTxt(error) : data === 'ok' ? '' : ({bad:'Numéro ou code de secours incorrect.', locked:'Trop d\'essais. Réessayez dans 1 heure.', many:'Trop d\'essais. Réessayez plus tard.', short:'Mot de passe : 6 caractères minimum.'}[data] || 'Erreur, réessayez.');
      if(bad){ b.disabled = false; b.textContent = 'Changer et me connecter'; m.textContent = bad; return; }
      try{ localStorage.setItem('stock_online_cc', E.cc.value); }catch(_){ }
      const r = await sb.auth.signInWithPassword({email:telEmail(d), password:pw});
      if(r.error){ showAuth('login', 'Mot de passe changé. Connectez-vous avec le nouveau mot de passe.'); return; }
      location.reload(); }; }

  /* 2) Patron : créer son code de secours (Réglages) */
  let codeDate;
  const loadCodeDate = async () => { if(!isOwner()) return; try{ const {data, error} = await sb.rpc('owner_recovery_code_date'); if(!error) codeDate = data || null; }catch(_){ } };
  A.pwcode = () => { if(!isOwner()) return;
    sheet('Code de secours', `<p class="note" style="margin-bottom:12px">Si vous oubliez votre mot de passe, ce code vous permet d'en mettre un nouveau vous-même, sans attendre personne. Gardez-le en lieu sûr : il ne sert qu'une seule fois.</p>
      ${codeDate ? `<p class="note" style="margin-bottom:12px">Vous avez déjà un code (créé le ${esc(dAbs(String(codeDate).slice(0, 10)))}). En créer un nouveau annule l'ancien.</p>` : ''}
      <p class="auth-msg" id="pcMsg"></p><button class="btn primary block" id="pcGo">${codeDate ? 'Créer un nouveau code' : 'Créer mon code de secours'}</button>`);
    document.getElementById('pcGo').onclick = async () => { const b = document.getElementById('pcGo'); b.disabled = true; const {data, error} = await sb.rpc('owner_new_recovery_code'); b.disabled = false;
      if(error){ document.getElementById('pcMsg').textContent = errTxt(error); return; } codeDate = new Date().toISOString();
      const msg = `Mon code de secours Réseau & Vente : ${data}\n(à utiliser seulement si j'oublie mon mot de passe : Se connecter → Mot de passe oublié → Je suis le patron)`;
      sheet('Votre code de secours', `<p class="note" style="margin-bottom:10px">Notez-le maintenant. Il ne sera plus jamais affiché.</p>
        <div class="card" id="pcCode" style="text-align:center;font-size:26px;font-weight:800;letter-spacing:.08em;margin-bottom:12px">${esc(data)}</div>
        <a class="btn wa block" href="${waLink('+' + myDigits(), msg)}" target="_blank" rel="noopener">${ico('wa')} Me l'envoyer sur WhatsApp</a>
        <button class="btn block" style="margin-top:8px" id="pcCopy">Copier</button>`);
      document.getElementById('pcCopy').onclick = () => { try{ navigator.clipboard.writeText(data); toast('Code copié'); }catch(_){ } };
      try{ render(); }catch(_){ } }; };

  /* 3) Patron : demandes de l'équipe → « À faire aujourd'hui » (2 touches : Nouveau mot de passe → Mettre ce mot de passe) */
  let REQ = [], pend = null, lastLoad = 0;
  const loadReq = async () => { if(!isOwner()) return; lastLoad = Date.now();
    try{ const {data, error} = await sb.rpc('owner_pw_requests', {p_shop:ONLINE.shop.id}); if(error) return; const n = JSON.stringify(data || []); if(n !== JSON.stringify(REQ)){ REQ = data || []; if(view === 'home') render(); } }catch(_){ } };
  window.__pwReqs = () => REQ;
  A.pwreq = async uid => { if(!isOwner()) return;
    if(typeof TEAM !== 'undefined' && !Array.isArray(TEAM.members)){ try{ await loadTeam(); }catch(_){ } }
    if(!(TEAM.members || []).some(m => m.user_id === uid)){ toast('Ce membre ne fait plus partie de l\'équipe'); done(uid); return; }
    pend = uid; A.mpw(uid); };
  const done = async uid => { REQ = REQ.filter(r => r.user_id !== uid); try{ await sb.rpc('owner_pw_request_done', {p_shop:ONLINE.shop.id, p_user:uid}); }catch(_){ } try{ render(); }catch(_){ } };
  if(typeof sheet === 'function'){ const sh0 = sheet;
    sheet = function(title){ const r = sh0.apply(this, arguments); try{ if(title === 'Mot de passe changé' && pend){ const u = pend; pend = null; done(u); } }catch(_){ } return r; }; }
  const ROLE = {gerant:'gérant', vendeur:'vendeur', livreur:'livreur'};
  (window.__todoExtra = window.__todoExtra || []).push(() => {
    if(!isOwner()) return [];
    const out = REQ.map(r => ({p:0, c:'r', t:`${r.display_name || r.phone} a oublié son mot de passe`, d:`${ROLE[r.role] || r.role} · demandé ${String(r.created_at || '').slice(0, 10) === today() ? "aujourd'hui" : 'le ' + dAbs(String(r.created_at).slice(0, 10))}`, a:[[`pwreq:${r.user_id}`, 'Nouveau mot de passe']]}));
    if(codeDate === null) out.push({p:6, c:'b', t:'Créez votre code de secours', d:'Pour retrouver votre compte vous-même si vous oubliez votre mot de passe.', a:[['pwcode', 'Créer']]});
    return out; });
  const tick = () => { if(document.visibilityState !== 'hidden' && isOwner() && Date.now() - lastLoad > 4 * 60e3) loadReq(); };
  setInterval(tick, 60e3); document.addEventListener('visibilitychange', tick);
  let first = false;
  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{
      if(isOwner() && !first){ first = true; setTimeout(() => { loadReq(); loadCodeDate().then(() => { if(view === 'home' && codeDate === null) render(); }); }, 2500); }
      const M = document.getElementById('main');
      if(view === 'reglages' && isOwner() && M && !M.querySelector('#pwCodeBtn')){ const a = M.querySelector('#myPw'); if(a) a.insertAdjacentHTML('afterend', `<button class="btn block" id="pwCodeBtn" style="margin-bottom:8px" data-a="pwcode">Code de secours (mot de passe oublié)</button>`); }
    }catch(e){ console.error(e); } return out; };
})();
