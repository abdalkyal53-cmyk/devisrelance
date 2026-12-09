/* DevisRelance — accès administrateur intégré */
const DR_ADMIN_EMAIL = 'admin@devisrelance.app';

function isAdminUser() {
  return !!(S.session && S.session.user && S.session.user.email === DR_ADMIN_EMAIL);
}

async function drAdminAccess(code, pass) {
  const btn = document.querySelector('#auth-form button[type=submit]');
  const err = document.querySelector('#auth-err');
  if (String(code).trim() !== '21235' || String(pass).trim() !== '35') {
    if (err) err.textContent = 'Code ou mot de passe administrateur incorrect.';
    if (btn) { btn.disabled = false; btn.textContent = 'Se connecter'; }
    return;
  }
  const { data, error } = await sb.auth.signInWithPassword({ email: DR_ADMIN_EMAIL, password: '35' });
  if (!error && data && data.session) {
    localStorage.removeItem(DR_ADMIN_KEY);
    S.session = data.session;
    location.hash = '#/admin';
    location.reload();
    return;
  }
  drAdminLogin(code, pass);
}

function drAdminBootClean() { /* la session Supabase prime sur l'ancien écran */ }

async function pageAdmin() {
  const v = document.querySelector('#view');
  v.innerHTML = '<div class="empty"><h3>Chargement des comptes…</h3></div>';
  const { data, error } = await sb.rpc('dr_admin', { p_code: '21235', p_pass: '35' });
  if (error || !data || !data.ok) {
    v.innerHTML = '<div class="empty"><h3>Accès refusé</h3><p>' + esc((error && error.message) || (data && data.error) || 'Réessayez.') + '</p></div>';
    return;
  }
  const t = data.totals || {};
  const cos = data.companies || [];
  DR_ADMIN_COS = cos;
  const qs = data.quotes || [];
  v.innerHTML = `
  <div class="page-head"><div><h1>Administrateur</h1><p>Vue d'ensemble de tous les comptes et de tous les devis créés.</p></div>
    <div class="row" style="gap:8px"><button class="btn" onclick="drAdminCopyEmails()">Copier les e-mails</button><button class="btn" onclick="drAdminExport()">Exporter CSV</button><button class="btn" onclick="pageAdmin()">Actualiser</button></div></div>
  <div class="stats">
    <div class="stat"><div class="lbl"><span class="stat-ico">${I.users}</span> Comptes créés</div><div class="val">${t.companies || 0}</div><span class="trend flat">entreprises inscrites</span></div>
    <div class="stat"><div class="lbl"><span class="stat-ico">${I.quote}</span> Devis créés</div><div class="val">${t.quotes || 0}</div><span class="trend flat">toutes entreprises</span></div>
    <div class="stat"><div class="lbl"><span class="stat-ico ok">${I.check}</span> Devis signés</div><div class="val">${t.signed || 0}</div><span class="trend up">${t.quotes ? Math.round((t.signed || 0) / t.quotes * 100) : 0} % des devis</span></div>
    <div class="stat"><div class="lbl"><span class="stat-ico acc">${I.zap}</span> Volume total</div><div class="val">${eur2(t.amount_cents || 0)}</div><span class="trend flat">montant cumulé</span></div>
  </div>
  <div class="panel">
    <div class="panel-head"><h2>Comptes créés (${cos.length})</h2><input class="input" id="adm-q" placeholder="Filtrer par entreprise ou e-mail" oninput="drAdminFilter(this.value)" style="max-width:280px"/></div>
    ${cos.length ? `<table><thead><tr><th>Entreprise / e-mail</th><th class="t-right">Devis</th><th class="t-right">Signés</th><th class="t-right">Volume</th><th class="t-right">Inscrit le</th></tr></thead><tbody>
      ${cos.map(c => `<tr><td><span class="strong">${esc(c.name || '—')}</span><div class="small muted">${esc(c.email || '—')}</div></td>
        <td class="t-right">${c.quotes || 0}</td><td class="t-right">${c.signed || 0}</td>
        <td class="t-right">${eur2(c.amount_cents || 0)}</td><td class="t-right small muted">${dt(c.created_at)}</td></tr>`).join('')}
    </tbody></table>` : '<div class="empty"><p>Aucun compte pour l\'instant.</p></div>'}
  </div>
  <div class="panel">
    <div class="panel-head"><h2>Devis créés (${qs.length})</h2></div>
    ${qs.length ? `<table><thead><tr><th>N° / entreprise</th><th>Client</th><th>Chantier</th><th class="t-right">Montant</th><th class="t-right">Statut</th><th class="t-right">Date</th></tr></thead><tbody>
      ${qs.map(q => `<tr><td><span class="strong">${esc(q.number || '—')}</span><div class="small muted">${esc(q.company || '')}</div></td>
        <td>${esc(q.client || '—')}<div class="small muted">${esc(q.phone || '')}</div></td>
        <td>${esc(q.title || '—')}</td><td class="t-right">${eur2(q.amount_cents || 0)}</td>
        <td class="t-right">${tag(q.status)}</td><td class="t-right small muted">${dt(q.created_at)}</td></tr>`).join('')}
    </tbody></table>` : '<div class="empty"><p>Aucun devis pour l\'instant.</p></div>'}
  </div>`;
}

let DR_ADMIN_COS = [];

function drAdminExport() {
  const rows = [['Entreprise', 'E-mail', 'Devis', 'Signes', 'Volume euros', 'Inscrit le']];
  (DR_ADMIN_COS || []).forEach(c => rows.push([
    c.name || '', c.email || '', c.quotes || 0, c.signed || 0,
    ((Number(c.amount_cents) || 0) / 100).toFixed(2).replace('.', ','), c.created_at || ''
  ]));
  const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(';')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'comptes-devisrelance.csv';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}


function drAdminCopyEmails() {
  const input = document.querySelector('#adm-q');
  const term = String((input && input.value) || '').trim().toLowerCase();
  const list = (DR_ADMIN_COS || []).filter(function (c) {
    return !term || (((c.name || '') + ' ' + (c.email || '')).toLowerCase().indexOf(term) > -1);
  }).map(function (c) { return c.email; }).filter(Boolean);
  if (!list.length) { toast('Aucune adresse à copier.', true); return; }
  const text = list.join('; ');
  const ok = function () { toast(list.length + ' e-mail(s) copié(s).'); };
  const fallback = function () {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
    ok();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok).catch(fallback);
  else fallback();
}

function drAdminFilter(q) {
  const term = String(q || '').trim().toLowerCase();
  const table = document.querySelector('.panel table');
  if (!table) return;
  table.querySelectorAll('tbody tr').forEach(tr => {
    tr.style.display = (!term || tr.textContent.toLowerCase().indexOf(term) > -1) ? '' : 'none';
  });
}


/* Plan d'appels : fiche imprimable des devis à appeler aujourd'hui */
function drPrintCallSheet() {
  var PENDING = ['envoye', 'attente', 'relance_programmee', 'interesse'];
  var list = (S.quotes || []).filter(function (q) {
    if (PENDING.indexOf(q.status) < 0) return false;
    var n = nextScheduled(q.id);
    var due = relanceDue(q);
    var stale = q.sent_on && (Date.now() - new Date(q.sent_on).getTime()) > 7 * 86400000;
    var cb = drCallbackOf(q.id);
    var cbDue = cb && cb <= new Date().toISOString().slice(0, 10);
    return due || stale || cbDue || n;
  });
  if (!list.length) { toast("Aucun appel à passer : tous les devis en cours sont à jour."); return; }
  var rows = list.map(function (q) {
    var c = (S.clients || []).find(function (x) { return x.id === q.client_id; }) || {};
    var n = nextScheduled(q.id);
    var late = n ? Math.max(0, Math.floor((Date.now() - new Date(n.send_at).getTime()) / 86400000)) : 0;
    var age = q.sent_on ? Math.max(0, Math.floor((Date.now() - new Date(q.sent_on).getTime()) / 86400000)) : null;
    var last = (S.messages || []).filter(function (m) { return m.quote_id === q.id && m.direction === 'out'; })
      .sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); })[0];
    return { q: q, c: c, n: n, late: late, age: age, last: last };
  }).sort(function (a, b) {
    return (b.late - a.late) || ((Number(b.q.amount_cents) || 0) - (Number(a.q.amount_cents) || 0));
  });
  var total = rows.reduce(function (s2, r) { return s2 + (Number(r.q.amount_cents) || 0); }, 0);
  var co = S.company || {};
  var logo = co.logo_url ? '<img src="' + esc(co.logo_url) + '" alt="logo"/>' : '';
  var body = rows.map(function (r) {
    return '<tr><td class="cb">&#9744;</td>' +
      '<td><strong>' + esc(quoteClient(r.q)) + '</strong>' +
      (r.c.phone ? '<div class="ph">' + esc(r.c.phone) + '</div>' : '<div class="ph no">t\u00e9l\u00e9phone manquant</div>') + '</td>' +
      '<td>' + esc(r.q.number || '') + '<div class="ph">' + esc(r.q.title || '\u2014') + '</div></td>' +
      '<td class="tr">' + eur2(r.q.amount_cents) + '</td>' +
      '<td class="tr">' + (r.age === null ? '\u2014' : r.age + ' j') + '</td>' +
      '<td>' + (r.n ? dts(r.n.send_at) + ' \u00b7 ' + String(r.n.channel || '').toUpperCase() : '\u2014') +
      (r.late > 0 ? '<div class="late">' + r.late + ' j de retard</div>' : '') +
      (drCallbackOf(r.q.id) ? '<div class="ph">rappel : ' + dt(drCallbackOf(r.q.id)) + '</div>' : '') + (r.last ? '<div class="ph">dernier envoi : ' + dts(r.last.created_at) + '</div>' : '') + '</td>' +
      '<td class="note"></td></tr>';
  }).join('');
  var doc = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"/><title>Plan d\u2019appels</title>' +
    '<style>@page{size:A4;margin:14mm}body{font-family:Inter,Arial,Helvetica,sans-serif;color:#0F172A;margin:0;font-size:12.5px}' +
    '.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding-bottom:12px;border-bottom:2px solid #172554}' +
    '.head img{max-height:64px;max-width:190px;object-fit:contain}.co{font-size:11.5px;color:#475569;margin-top:6px}' +
    'h1{font-size:19px;margin:0}table{width:100%;border-collapse:collapse;margin-top:12px}' +
    'th,td{padding:9px 8px;border-bottom:1px solid #E2E8F0;text-align:left;vertical-align:top;font-size:11.5px}' +
    'th{color:#64748B;font-weight:600;text-transform:uppercase;font-size:9.5px;letter-spacing:.04em}' +
    '.tr{text-align:right;white-space:nowrap}.cb{width:16px;font-size:15px;color:#64748B}.note{border-left:1px solid #E2E8F0;width:24%}' +
    '.ph{font-size:10.5px;color:#64748B;margin-top:2px}.ph.no{color:#B45309}.late{font-size:10.5px;color:#DC2626;font-weight:600;margin-top:2px}' +
    '.sum{margin-top:12px;font-size:12px;color:#334155}.foot{margin-top:20px;font-size:9.5px;color:#94A3B8;text-align:center}' +
    '.btn{margin-top:16px;padding:8px 14px;border:1px solid #172554;background:#172554;color:#fff;border-radius:8px;font:inherit;cursor:pointer}' +
    '@media print{.btn{display:none}tr{page-break-inside:avoid}}</style></head><body>' +
    '<div class="head"><div>' + logo + '<div class="co"><strong>' + esc(co.name || 'Mon entreprise') + '</strong>' +
    (co.website ? '<br/>' + esc(co.website) : '') + '</div></div>' +
    '<div style="text-align:right"><h1>Plan d\u2019appels</h1><div class="co">' + dt(new Date().toISOString()) +
    ' \u00b7 ' + rows.length + ' appel(s)</div></div></div>' +
    '<table><thead><tr><th></th><th>Client</th><th>Devis</th><th class="tr">Montant</th><th class="tr">Sans r\u00e9ponse</th><th>Relance</th><th>Notes</th></tr></thead><tbody>' + body + '</tbody></table>' +
    '<div class="sum"><strong>' + eur2(total) + '</strong> en jeu \u00b7 cochez chaque appel effectu\u00e9 et notez la suite \u00e0 donner.</div>' +
    '<div class="foot">' + esc(co.name || '') + ' \u00b7 document interne, non contractuel</div>' +
    '<button class="btn" onclick="window.print()">Imprimer</button></body></html>';
  var w = window.open('', '_blank');
  if (!w) { toast('Autorisez les fen\u00eatres pop-up pour imprimer le plan d\u2019appels.', true); return; }
  w.document.write(doc);
  w.document.close();
  toast(rows.length + ' appel(s) dans le plan.');
}
window.drPrintCallSheet = drPrintCallSheet;


/* Renvoyer une relance dont l envoi a echoue */
async function drRetryMsg(mid) {
  const m = (S.messages || []).find(x => x.id === mid);
  if (!m) return;
  if (!m.quote_id || !(S.quotes || []).some(q => q.id === m.quote_id)) return toast("Ce message n'est rattaché à aucun devis : renvoyez-le depuis la fiche client.", true);
  if (!confirm("Renvoyer cette relance pour le devis concerné ?")) return;
  await sendNow(m.quote_id);
}
window.drRetryMsg = drRetryMsg;


/* Créer un client sans quitter la saisie du devis */
function drQuickClient(btn) {
  const wrap = btn.closest('.field');
  const existing = document.getElementById('qc-box');
  if (existing) { existing.remove(); return; }
  const box = document.createElement('div');
  box.id = 'qc-box';
  box.style.cssText = 'margin-top:8px;padding:10px;border:1px solid #E2E8F0;border-radius:12px;background:#F8FAFC;display:grid;gap:8px';
  box.innerHTML = '<div class="row2"><div class="field"><label>Prénom</label><input id="qc-first" placeholder="Camille"/></div>' +
    '<div class="field"><label>Nom</label><input id="qc-last"/></div></div>' +
    '<div class="row2"><div class="field"><label>Téléphone</label><input id="qc-phone" placeholder="06 12 34 56 78"/></div>' +
    '<div class="field"><label>E-mail</label><input id="qc-email" type="email"/></div></div>' +
    '<div class="row" style="gap:8px"><button class="btn primary sm" type="button" id="qc-save">Créer et sélectionner</button>' +
    '<button class="btn sm" type="button" id="qc-cancel">Annuler</button></div>';
  wrap.appendChild(box);
  document.getElementById('qc-cancel').addEventListener('click', function () { box.remove(); });
  document.getElementById('qc-save').addEventListener('click', async function () {
    const first = document.getElementById('qc-first').value.trim();
    const phone = document.getElementById('qc-phone').value.trim();
    if (!first || !phone) { toast('Prénom et téléphone sont nécessaires.', true); return; }
    const payload = { company_id: S.company.id, first_name: first, last_name: document.getElementById('qc-last').value.trim() || null, phone: phone, email: document.getElementById('qc-email').value.trim() || null, channel: 'sms' };
    const res = await sb.from('dr_clients').insert(payload).select().single();
    if (res.error) { toast(res.error.message, true); return; }
    const c = res.data;
    S.clients.push(c);
    const sel = document.querySelector('#f-quote select[name=client_id]');
    if (sel) {
      const o = document.createElement('option');
      o.value = c.id;
      o.textContent = (((c.first_name || '') + ' ' + (c.last_name || '')).trim());
      sel.appendChild(o);
      sel.value = c.id;
    }
    box.remove();
    toast('Client créé et sélectionné.');
  });
}
window.drQuickClient = drQuickClient;


/* Rappel d appel personnel sur un devis */
function drCbKey() { return 'dr_cb_' + ((S.company && S.company.id) || 'na'); }
function drCallbacks() { try { const o = JSON.parse(localStorage.getItem(drCbKey()) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function drCallbackOf(qid) { const o = drCallbacks(); return o[qid] || ''; }
function drSaveCallback(qid, dateIso) {
  const o = drCallbacks();
  if (dateIso) o[qid] = dateIso; else delete o[qid];
  try { localStorage.setItem(drCbKey(), JSON.stringify(o)); } catch (e) { toast('Enregistrement impossible sur cet appareil.', true); return; }
  toast(dateIso ? 'Rappel noté pour le ' + dt(dateIso) + '.' : 'Rappel supprimé.');
  closeModal(); renderPage();
}
function drCallbackModal(qid) {
  const q = S.quotes.find(x => x.id === qid); if (!q) return;
  const cur = drCallbackOf(qid);
  const def = cur || (function () { const d = new Date(); d.setDate(d.getDate() + 2); return d.toISOString().slice(0, 10); })();
  modal('Rappel d appel — devis ' + esc(q.number), '<div class="field"><label>Me rappeler ce devis le</label><input type="date" id="cb-date" value="' + def + '"/></div>' +
    '<div class="small muted">Ce rappel est personnel : il apparaît dans le plan d appels à la date choisie. Aucun message n est envoyé au client.</div>',
    '<button class="btn" onclick="closeModal()">Annuler</button>' + (cur ? '<button class="btn danger" onclick="drSaveCallback(\'' + qid + '\',\'\')">Supprimer</button>' : '') + '<button class="btn primary" id="cb-save">Enregistrer</button>');
  document.getElementById('cb-save').addEventListener('click', function () {
    const v = document.getElementById('cb-date').value;
    if (!v) { toast('Choisissez une date.', true); return; }
    drSaveCallback(qid, v);
  });
}
window.drCallbackOf = drCallbackOf;
window.drCallbackModal = drCallbackModal;
window.drSaveCallback = drSaveCallback;

window.drAdminExport = drAdminExport;
window.drAdminCopyEmails = drAdminCopyEmails;
window.drAdminFilter = drAdminFilter;
window.pageAdmin = pageAdmin;
window.drAdminAccess = drAdminAccess;
window.isAdminUser = isAdminUser;
