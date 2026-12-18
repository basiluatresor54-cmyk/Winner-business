
/* ---------- Sauvegarde Excel (.xlsx, plusieurs feuilles) + journal des erreurs ---------- */
(function(){
  if(typeof A === 'undefined') return;
  // --- 1) Petit fabricant de fichier Excel (zip sans compression, rien à télécharger)
  const CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for(let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files){ const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
    const u16 = n => [n & 255, (n >>> 8) & 255], u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    for(const [name, text] of files){ const nm = enc.encode(name), data = enc.encode(text), c = crc32(data);
      const head = [0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0)];
      parts.push(new Uint8Array(head), nm, data);
      cd.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
      off += head.length + nm.length + data.length; }
    const cdLen = cd.reduce((a, x) => a + x.length, 0);
    return new Blob([...parts, ...cd, new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cdLen), ...u32(off), 0, 0])], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}); }
  const X = v => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = i => { let s = ''; i++; while(i){ const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };
  function sheetXml(rows){ const w = (rows[0] || []).map((_, j) => Math.min(40, Math.max(8, ...rows.slice(0, 300).map(r => String(r[j] ?? '').length + 2))));
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
      + (w.length ? `<cols>${w.map((x, j) => `<col min="${j + 1}" max="${j + 1}" width="${x}" customWidth="1"/>`).join('')}</cols>` : '')
      + `<sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((v, j) => { const ref = col(j) + (i + 1), st = i === 0 ? ' s="1"' : '';
        if(v === null || v === undefined || v === '') return '';
        if(typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`;
        return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${X(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`; }
  function xlsx(sheets){ const n = sheets.length, safe = s => String(s).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31);
    return zip([
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map(([name], i) => `<sheet name="${X(safe(name))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F766E"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...sheets.map(([, rows], i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(rows)])]); }
  window.__xlsx = xlsx;

  // --- 2) Le contenu : toutes les données de la boutique, en clair
  const T = {vente:'Vente', entree:'Entrée de stock', envoi:'Envoi au livreur', retour:'Retour du livreur', perte:'Sortie / perte', ajust:'Ajustement', versement:'Versement du livreur', paiecomm:'Paiement commission', depense:'Dépense', cmd:'Commande import', prospect:'Client pas encore commandé', annonce:'Annonce', promesse:'Promesse', plan:'Achat prévu', fourn:'Fournisseur', retrait:'Retrait', trans:'Transfert', bankout:'Sortie caisse', cloture:'Clôture', inventaire:'Inventaire'};
  const n2 = v => { const x = Number(v); return isFinite(x) ? Math.round(x * 100) / 100 : ''; };
  const lnm = id => id ? (typeof lname === 'function' ? lname(id) : id) : '';
  function workbookData(){ const sh = [], mv = S.moves.filter(m => !m.deleted), st = stockAt(mv), L = [...S.livreurs].sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
    const V = [['Date commande', 'Livraison prévue', 'Livrée le', 'Produit', 'Quantité', 'Prix unitaire', 'Devise', 'Total', 'Total ($)', 'Commission livreur ($)', 'Bénéfice ($)', 'Livreur', 'Ville', 'Client', 'Téléphone', 'Adresse', 'Statut', 'Note']];
    sortMoves(mv.filter(m => m.type === 'vente')).forEach(m => { const u = saleUSD(m), c = m.liv ? num(m.qty) * num(m.commU) : 0;
      V.push([m.date, m.ddate || m.date, m.ldate || '', pname(m.pid), n2(m.qty), n2(m.price), m.cur, n2(num(m.qty) * num(m.price)), n2(u), n2(c), n2(u - num(m.qty) * num(m.costU) - c), m.liv ? lnm(m.liv) : 'Dépôt', m.liv ? (liv(m.liv) || {}).city || '' : '', m.client || '', m.phone || '', m.addr || '', STATUS[m.status] || m.status || '', m.note || '']); });
    sh.push(['Ventes', V]);
    const P = [['Produit', 'Catégorie', 'Prix de vente', 'Devise', "Prix d'achat", 'Au dépôt', ...L.map(l => 'Chez ' + l.name), 'Total']];
    [...S.products].sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr')).forEach(p => P.push([p.name, p.cat || '', n2(p.sell), p.cur || '', n2(p.buy), n2(qAt(st, '', p.id)), ...L.map(l => n2(qAt(st, l.id, p.id))), n2(totalOf(st, p.id))]));
    sh.push(['Stock', P]);
    sh.push(['Livreurs', [['Nom', 'Téléphone', 'Ville', 'Paiement'], ...L.map(l => [l.name, l.phone || '', l.city || '', l.pay || ''])]]);
    try{ if(typeof clientsList === 'function') sh.push(['Clients', [['Client', 'Téléphone', 'Achats', 'Total ($)', 'Dernier achat'], ...clientsList().map(c => [c.name || '', c.phone || '', c.n || 0, n2(c.total), c.last || ''])]]); }catch(_){ }
    const D = [['Date', 'Catégorie', 'Note', 'Montant', 'Devise', 'Livreur']]; mv.filter(m => m.type === 'depense').forEach(m => D.push([m.date, m.cat || '', m.note || m.label || '', n2(m.amount), m.cur || '', lnm(m.liv || m.loc)]));
    sh.push(['Dépenses', D]);
    const M = [['Livreur', 'Date', 'Type', 'Montant', 'Devise', 'Note']]; mv.filter(m => m.type === 'versement' || m.type === 'paiecomm').forEach(m => M.push([lnm(m.liv), m.date, T[m.type], n2(m.amount), m.cur || (m.type === 'paiecomm' ? '$' : ''), m.note || '']));
    sh.push(['Versements', M]);
    const C = mv.filter(m => m.type === 'cmd'); if(C.length) sh.push(['Commandes import', [['Date', 'Client', 'Téléphone', 'Article', 'Quantité', 'Prix', 'Devise', 'Étape', 'Lot', 'Déjà payé'], ...C.map(m => [m.date, m.client || '', m.phone || '', m.title || '', n2(m.qty), n2(m.price), m.cur || '', m.step || '', m.lot || '', (m.pays || []).map(x => n2(x.amt) + ' ' + (x.cur || '')).join(' + ')])]]);
    const O = [['Date', 'Type', 'Produit', 'Quantité', 'Montant', 'Devise', 'Livreur / lieu', 'Client', 'Note']];
    sortMoves(mv).forEach(m => O.push([m.date || '', T[m.type] || m.type, m.pid ? pname(m.pid) : (m.title || ''), n2(m.qty), m.amount !== undefined ? n2(m.amount) : (m.price !== undefined ? n2(num(m.qty || 1) * num(m.price)) : ''), m.cur || '', lnm(m.liv || m.loc), m.client || '', m.note || m.reason || '']));
    sh.push(['Toutes les opérations', O]);
    return sh; }
  window.__xlsxData = workbookData;
  A.xlsxbackup = () => { try{ const sh = workbookData(), b = xlsx(sh), name = `sauvegarde-${slug()}-${today()}.xlsx`, url = URL.createObjectURL(b);
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 8000);
      window.__lastXlsx = {name, size:b.size, blob:b}; toast('Fichier Excel téléchargé'); }catch(e){ console.error(e); toast('Échec du fichier Excel'); } };
  try{ if(typeof ACT_PERM !== 'undefined' && ACT_PERM.backup) ACT_PERM.xlsxbackup = ACT_PERM.backup; }catch(_){ }

  // --- 3) Journal des erreurs : gardé sur le téléphone + envoyé à BASILUA TECH (sans données des clients)
  const LK = 'stock_errlog', seen = new Set(); let sent = 0;
  const logGet = () => { try{ return JSON.parse(localStorage.getItem(LK) || '[]'); }catch(_){ return []; } };
  function logErr(msg, stack){ try{ msg = String(msg || '').slice(0, 300); if(!msg || /^Script error\.?$/.test(msg) || /ResizeObserver loop/.test(msg)) return;
      const k = msg + '|' + (typeof view !== 'undefined' ? view : ''); const L = logGet(), now = new Date().toISOString();
      L.push({at:now, msg, view:typeof view !== 'undefined' ? view : '', b:typeof APP_BUILD !== 'undefined' ? APP_BUILD : ''}); try{ localStorage.setItem(LK, JSON.stringify(L.slice(-50))); }catch(_){ }
      if(seen.has(k) || sent >= 10 || typeof sb === 'undefined' || !ONLINE || !ONLINE.user) return; seen.add(k); sent++;
      sb.rpc('log_client_error', {p_shop:(ONLINE.shop && ONLINE.shop.id) || null, p_msg:msg, p_stack:String(stack || '').slice(0, 1500), p_view:typeof view !== 'undefined' ? String(view) : '', p_build:typeof APP_BUILD !== 'undefined' ? APP_BUILD : '', p_ua:navigator.userAgent.slice(0, 200)}).then(() => {}, () => {});
    }catch(_){ } }
  window.__logErr = logErr; window.__errLog = logGet;
  window.addEventListener('error', e => logErr(e.message, e.error && e.error.stack));
  window.addEventListener('unhandledrejection', e => { const r = e.reason; logErr((r && (r.message || r)) || 'Promesse rejetée', r && r.stack); });
  const ce0 = console.error; console.error = function(){ try{ const a = arguments[0]; if(a instanceof Error) logErr(a.message, a.stack); }catch(_){ } return ce0.apply(console, arguments); };
  // BASILUA TECH : voir les erreurs de toutes les boutiques
  A.errlog = async () => { if(!ONLINE.admin) return; sheet('Journal des erreurs', '<p class="note">Chargement…</p>');
    const {data, error} = await sb.rpc('admin_list_errors'); if(error){ $('#shb').innerHTML = `<p class="note">${esc(error.message)}</p>`; return; }
    const L = data || []; $('#shb').innerHTML = L.length ? `<p class="note" style="margin-bottom:8px">${L.length} erreur(s) ces 14 derniers jours (les plus récentes en premier).</p><div class="list">${L.map(e => `<div class="it" style="flex-direction:column;align-items:stretch;gap:2px"><div class="t" style="white-space:normal">${esc(e.msg)}</div><div class="d" style="white-space:normal">${esc(String(e.at).slice(0, 16).replace('T', ' '))} · ${esc(e.shop_name || '—')} · ${esc(e.view || '')} · v ${esc(e.build || '')}${e.n > 1 ? ' · ' + e.n + ' fois' : ''}</div></div>`).join('')}</div>` : '<p class="note">Aucune erreur ces 14 derniers jours.</p>'; };
  A.errlocal = () => { const L = logGet().slice().reverse(); sheet('Erreurs sur ce téléphone', L.length ? `<div class="list">${L.map(e => `<div class="it" style="flex-direction:column;align-items:stretch"><div class="t" style="white-space:normal">${esc(e.msg)}</div><div class="d">${esc(e.at.slice(0, 16).replace('T', ' '))} · ${esc(e.view)} · v ${esc(e.b)}</div></div>`).join('')}</div>` : '<p class="note">Aucune erreur enregistrée sur ce téléphone.</p>'); };

  // --- 4) Les boutons
  const r0 = render;
  render = function(){ const out = r0.apply(this, arguments); try{ const M = document.getElementById('main'); if(!M) return out;
      if(view === 'reglages' && !M.querySelector('#xlsxBtn')){ const b = M.querySelector('[data-a="backup"]'); if(b) b.insertAdjacentHTML('beforebegin', `<button class="btn primary block" id="xlsxBtn" data-a="xlsxbackup">Sauvegarde Excel (tout, en plusieurs feuilles)</button>`); }
      if(view === 'admin' && ONLINE.admin && !M.querySelector('#errBtn')) M.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:12px"><b>Journal des erreurs</b><p class="note" style="margin:4px 0 8px">Les erreurs rencontrées dans les boutiques, pour les corriger vite.</p><button class="btn block" id="errBtn" data-a="errlog">Voir le journal</button></div>`);
    }catch(e){ ce0.call(console, e); } return out; };
})();
