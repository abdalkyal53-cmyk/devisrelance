
/* ---------- Shell ---------- */
const NAV = [
  ['dashboard', 'Tableau de bord', 'dash'],
  ['quotes', 'Mes devis', 'quote'],
  ['clients', 'Clients', 'users'],
  ['sequences', 'Relances automatiques', 'zap'],
  ['messages', 'Historique des messages', 'chat'],
  ['stats', 'Statistiques', 'chart'],
  ['settings', 'Paramètres', 'cog'],
  ['billing', 'Abonnement', 'card']
];

function shell() {
  const u = S.session.user;
  const dueCount = (S.quotes || []).filter(relanceDue).length;
  const co = S.company || { name: 'Mon entreprise' };
  const meta = u.user_metadata || {};
  const full = ((meta.first_name || '') + ' ' + (meta.last_name || '')).trim() || u.email;
  $('#root').innerHTML = `
  <div class="scene3d" aria-hidden="true">
    <span class="obj obj-sphere"></span>
    <span class="obj obj-cube"><i></i><i></i><i></i><i></i><i></i><i></i></span>
    <span class="obj obj-ring"></span>
    <span class="obj obj-pearl"></span>
    <span class="obj obj-sphere2"></span>
    <span class="obj obj-ring2"></span>
  </div>
  <div class="shell">
    <aside class="sidebar" id="sidebar">
      <div class="brand" style="padding:4px 6px"><span class="logo" style="background:transparent;padding:0;overflow:hidden;box-shadow:0 6px 16px rgba(30,58,138,.35)"><img src="icon-32.png" alt="DevisRelance" style="width:100%;height:100%;border-radius:9px;display:block;object-fit:cover"/></span> DevisRelance</div>
      <nav class="side-nav">
        ${[['Pilotage', ['dashboard', 'quotes', 'clients']], ['Relances', ['sequences', 'messages']], ['Analyse', ['stats']], ['Compte', ['settings', 'billing']]]
          .map(([label, keys]) => `<div class="side-label">${label}</div>` + keys.map(k => { const row = NAV.find(n => n[0] === k); const nb = (k === 'quotes' && dueCount) ? `<span class="nav-badge" title="${dueCount} relance${dueCount > 1 ? 's' : ''} due${dueCount > 1 ? 's' : ''}">${dueCount}</span>` : ''; return `<a class="side-link ${S.page === k ? 'on' : ''}" href="#/${k}">${I[row[2]]}<span>${row[1]}</span>${nb}</a>`; }).join('')).join('')}
        ${isAdminUser() ? `<div class="side-label">Administration</div><a class="side-link ${S.page === 'admin' ? 'on' : ''}" href="#/admin">${I.shield || I.cog}<span>Administrateur</span></a>` : ''}
      </nav>
      <div class="side-foot">
        <div class="user-chip" id="user-chip">
          <div class="avatar">${esc(initials(meta.first_name, meta.last_name))}</div>
          <div style="min-width:0">
            <div style="font-size:13px;font-weight:600;color:#172554;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(co.name)}</div>
            <div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(full)}</div>
          </div>
        </div>
        <a class="side-link" id="logout" href="#">${I.logout}<span>Déconnexion</span></a>
      </div>
    </aside>
    <div class="main">
      <header class="topbar">
        <button class="icon-btn burger" id="burger">${I.menu}</button>
        <div class="top-title"><span class="tt-name">${S.page === 'admin' ? 'Administrateur' : (NAV.find(n => n[0] === S.page) || ['', 'Tableau de bord'])[1]}</span><span class="tt-date">${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
        <div class="search">${I.search}<input id="global-search" placeholder="Rechercher un devis, un client…" value="${esc(S.q)}"/></div>
        <button class="icon-btn quick" id="fab" title="Actions rapides" aria-label="Actions rapides">${I.plus}</button>
        <button class="icon-btn" id="dr-sync" aria-label="Actualiser les données" title="Dernière synchro : ${S.lastSync ? new Date(S.lastSync).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}) : '—'} · Cliquer pour actualiser"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3.2-6.9"/><path d="M21 3v6h-6"/></svg></button>
        <button class="icon-btn" id="bell" title="Notifications">${I.bell}${S.activities.length ? '<span class="dot"></span>' : ''}</button>
        <a class="btn primary" href="#/quotes" id="new-quote-top" style="white-space:nowrap">＋ Nouveau devis</a>
        <div class="avatar" title="${esc(full)}">${esc(initials(meta.first_name, meta.last_name))}</div>
      </header>
      <div class="content" id="view"></div>
    </div>
  </div>
  <div class="quick-menu hide" id="fab-menu">
    <button data-act="quote"><i>${I.quote}</i><span>Devis</span></button>
    <button data-act="client"><i>${I.users}</i><span>Client</span></button>
    <button data-act="relance"><i>${I.send}</i><span>Relance</span></button>
    <button data-act="note"><i>${I.note}</i><span>Note</span></button>
  </div>
  <nav class="mobile-bar">
    ${[['dashboard','Accueil',I.dash],['quotes','Devis',I.quote],['clients','Clients',I.users],['sequences','Relances',I.send],['messages','Historique',I.chat]].map(([k,l,ic]) => `<button class="${S.page === k ? 'on' : ''}" data-nav="${k}"><i>${ic}</i><span>${l}${k === 'quotes' && dueCount ? ' · ' + dueCount : ''}</span></button>`).join('')}
  </nav>`;

  $('#logout').addEventListener('click', async (e) => { e.preventDefault(); await sb.auth.signOut(); location.hash = '#/login'; location.reload(); });
  $('#burger').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#bell').addEventListener('click', showActivity);
  const sy = $('#dr-sync'); if (sy) sy.addEventListener('click', function () { drManualSync(); });
  $('#fab').addEventListener('click', () => $('#fab-menu').classList.toggle('hide'));
  $$('#fab-menu button').forEach(b => b.addEventListener('click', () => { $('#fab-menu').classList.add('hide'); fabAction(b.dataset.act); }));
  $$('[data-nav]').forEach(b => b.addEventListener('click', () => { location.hash = '#/' + b.dataset.nav; }));
  $('#new-quote-top').addEventListener('click', (e) => { e.preventDefault(); quoteModal(); });
  const gs = $('#global-search');
  gs.addEventListener('input', () => { S.q = gs.value; if (S.page !== 'quotes' && S.page !== 'clients') location.hash = '#/quotes'; else renderPage(); });
  renderPage();
}

/* ---------- Dashboard ---------- */
function stats() {
  const q = S.quotes.filter(x => x.status !== 'archive');
  const sent = q.filter(x => x.status !== 'brouillon');
  const pending = q.filter(x => ['envoye', 'attente', 'relance_programmee', 'interesse'].includes(x.status));
  const signed = q.filter(x => x.status === 'signe');
  const recovered = signed.filter(x => x.relance_attributed).reduce((a, b) => a + Number(b.signed_amount_cents || 0), 0);
  const sentAmount = pending.reduce((a, b) => a + Number(b.amount_cents || 0), 0);
  const conv = sent.length ? Math.round(signed.length / sent.length * 100) : 0;
  return { q, sent, pending, signed, recovered, sentAmount, conv };
}

function monthSeries() {
  const out = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const key = d.toISOString().slice(0, 7);
    const lab = d.toLocaleDateString('fr-FR', { month: 'short' });
    const sent = S.quotes.filter(q => (q.sent_on || q.created_at || '').slice(0, 7) === key).length;
    const signed = S.quotes.filter(q => q.status === 'signe' && (q.signed_at || '').slice(0, 7) === key).length;
    out.push({ lab, sent, signed });
  }
  return out;
}

function drGoalKey() { return 'dr_goal_' + ((S.company && S.company.id) || 'na'); }
function drGetGoal() { try { const v = Math.round(Number(localStorage.getItem(drGoalKey()))); return v > 0 ? v : 0; } catch (e) { return 0; } }
function drGoalModal() {
  const g = drGetGoal();
  const note = g ? '<p class="small muted" style="margin:8px 0 0">Laissez vide ou 0 pour retirer l\u2019objectif.</p>' : '';
  modal('Objectif de CA mensuel',
    '<p class="small muted" style="margin:0 0 14px">Fixez le montant de devis sign\u00e9s que vous visez ce mois-ci. La progression se met \u00e0 jour \u00e0 chaque signature, sur cet appareil.</p>' +
    '<div class="field"><label>Objectif du mois (\u20ac)</label><input id="goal-input" type="number" min="0" step="100" inputmode="numeric" value="' + (g ? Math.round(g / 100) : '') + '" placeholder="Ex. 15000"/></div>' + note,
    '<button class="btn" type="button" onclick="closeModal()">Annuler</button><button class="btn primary" type="button" onclick="drSaveGoal()">Enregistrer</button>');
  setTimeout(function () { const el = $('#goal-input'); if (el) { el.focus(); el.select(); } }, 60);
}
function drSaveGoal() {
  const el = $('#goal-input'); if (!el) return;
  const v = Math.max(0, Math.round(Number(String(el.value).replace(',', '.')) || 0));
  try { if (v > 0) localStorage.setItem(drGoalKey(), String(v * 100)); else localStorage.removeItem(drGoalKey()); } catch (e) { }
  closeModal(); renderPage(); toast(v > 0 ? 'Objectif enregistr\u00e9.' : 'Objectif retir\u00e9.');
}
function drCopyDaily() {
  const s = stats();
  const liste = s.pending.slice().sort((a, b) => String(a.sent_on || '').localeCompare(String(b.sent_on || ''))).slice(0, 8);
  const lines = ['Point devis — ' + new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), s.pending.length + ' devis sans réponse · ' + eur(s.sentAmount) + ' en jeu', 'À relancer :'];
  liste.forEach(q => { const d = q.sent_on ? Math.max(0, Math.floor((Date.now() - new Date(q.sent_on).getTime()) / 86400000)) : null; lines.push('• ' + quoteClient(q) + ' — ' + q.number + ' — ' + eur2(q.amount_cents) + (d !== null ? ' — ' + d + ' j sans réponse' : '')); });
  const txt = lines.join('\n');
  const done = () => toast('Résumé du jour copié.');
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback); else fallback();
}
window.drCopyDaily = drCopyDaily;
function drCopyAgenda14() {
  const now = Date.now();
  const key = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const items = (S.scheduled || []).filter(x => x.send_at && new Date(x.send_at).getTime() >= now && new Date(x.send_at).getTime() <= now + 14 * 86400000).sort((a, b) => String(a.send_at).localeCompare(String(b.send_at)));
  if (!items.length) { toast('Aucune relance programmee sur 14 jours.', true); return; }
  const days = [];
  items.forEach(x => { const k = key(x.send_at); const last = days[days.length - 1]; if (last && last.k === k) last.rows.push(x); else days.push({ k: k, rows: [x] }); });
  const lines = ['Agenda des relances - 14 prochains jours', items.length + ' envoi' + (items.length > 1 ? 's' : '') + ' programme' + (items.length > 1 ? 's' : '')];
  days.forEach(g => {
    const d = new Date(g.k + 'T12:00:00');
    lines.push('');
    lines.push(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' - ' + g.rows.length + ' envoi' + (g.rows.length > 1 ? 's' : ''));
    g.rows.forEach(x => {
      const q = (S.quotes || []).find(y => y.id === x.quote_id);
      const h = new Date(x.send_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      lines.push('- ' + h + ' : ' + (q ? quoteClient(q) + ' (' + q.number + ')' : 'Devis') + ' - ' + String(x.channel || '').toUpperCase());
    });
  });
  drCopyText(lines.join('\n'), 'Agenda des 14 jours copie.');
}

function drCopyWeek() {
  const now = new Date();
  const from = new Date(now.getTime() - 6 * 86400000); from.setHours(0, 0, 0, 0);
  const inWeek = (v) => { if (!v) return false; const d = new Date(v); return d >= from && d <= now; };
  const created = (S.quotes || []).filter(q => inWeek(q.created_at || q.sent_on));
  const signed = (S.quotes || []).filter(q => q.status === 'signe' && inWeek(q.signed_at || q.updated_at));
  const createdAmt = created.reduce((a, q) => a + Number(q.amount_cents || 0), 0);
  const signedAmt = signed.reduce((a, q) => a + Number(q.signed_amount_cents || q.amount_cents || 0), 0);
  const late = (S.scheduled || []).filter(x => new Date(x.send_at).getTime() < Date.now()).length;
  const taux = created.length ? Math.round((signed.length / created.length) * 100) : 0;
  const fmt = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const lines = ['Point de la semaine — du ' + fmt(from) + ' au ' + fmt(now)];
  lines.push('Devis créés : ' + created.length + ' · ' + eur(createdAmt));
  lines.push('Devis signés : ' + signed.length + ' · ' + eur(signedAmt));
  lines.push('Taux de signature : ' + taux + ' %');
  if (late) lines.push('Relances en retard : ' + late);
  const txt = lines.join('\n');
  const done = () => toast('Point de la semaine copié.');
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback); else fallback();
}

function drCopyMonth() {
  const now = new Date();
  const mk = now.toISOString().slice(0, 7);
  const monthLabel = now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const created = S.quotes.filter(q => String(q.created_at || q.sent_on || '').slice(0, 7) === mk);
  const signed = S.quotes.filter(q => q.status === 'signe' && String(q.signed_at || q.updated_at || '').slice(0, 7) === mk);
  const signedAmt = signed.reduce((a, q) => a + Number(q.signed_amount_cents || q.amount_cents || 0), 0);
  const sentAmt = created.reduce((a, q) => a + Number(q.amount_cents || 0), 0);
  const goal = drGetGoal();
  const taux = created.length ? Math.round((signed.length / created.length) * 100) : 0;
  const lines = ['Point du mois — ' + monthLabel];
  lines.push('Devis créés : ' + created.length + ' · ' + eur(sentAmt));
  lines.push('Devis signés : ' + signed.length + ' · ' + eur(signedAmt));
  lines.push('Taux de signature : ' + taux + ' %');
  if (goal) lines.push('Objectif : ' + Math.min(100, Math.round((signedAmt / goal) * 100)) + ' % (' + eur(signedAmt) + ' sur ' + eur(goal) + ')');
  const txt = lines.join('\n');
  const done = () => toast('Point du mois copié.');
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback); else fallback();
}
window.drCopyMonth = drCopyMonth;
window.drCopyWeek = drCopyWeek;
window.drCopyAgenda14 = drCopyAgenda14;
function copyCallbackList() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const list = (S.quotes || []).filter(q => !['signe', 'refuse', 'archive'].includes(q.status) && drCallbackOf(q.id) && drCallbackOf(q.id) <= todayIso)
    .sort((a, b) => String(drCallbackOf(a.id)).localeCompare(String(drCallbackOf(b.id))));
  if (!list.length) { toast('Aucun rappel d\'appel à traiter.', true); return; }
  const lines = list.map(q => {
    const c = (S.clients || []).find(x => x.id === q.client_id) || {};
    return '• ' + quoteClient(q) + (c.phone ? ' · ' + c.phone : '') + ' — ' + (q.number || '') + ' — ' + eur2(q.amount_cents || 0) + ' — rappel prévu le ' + dt(drCallbackOf(q.id));
  });
  const txt = 'Rappels d\'appel à traiter (' + list.length + ')\n' + lines.join('\n');
  const done = () => toast(list.length + ' rappel(s) copié(s).');
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback); else fallback();
}
window.copyCallbackList = copyCallbackList;



function drPrintWeekly() {
  var co = S.company || {};
  var now = new Date();
  var start = new Date(now.getTime() - 6 * 86400000); start.setHours(0, 0, 0, 0);
  var inWk = function (d) { return d ? new Date(d).getTime() >= start.getTime() : false; };
  var rel = S.messages.filter(function (m) { return m.direction === 'out' && inWk(m.created_at); });
  var rep = S.messages.filter(function (m) { return m.direction === 'in' && inWk(m.created_at); });
  var signed = S.quotes.filter(function (q) { return q.status === 'signe' && inWk(q.signed_at || q.updated_at); });
  var amt = signed.reduce(function (a, q) { return a + Number(q.signed_amount_cents || q.amount_cents || 0); }, 0);
  var PENDING = ['envoye', 'attente', 'relance_programmee', 'interesse'];
  var pend = S.quotes.filter(function (q) { return PENDING.indexOf(q.status) >= 0; });
  var pendAmt = pend.reduce(function (a, q) { return a + Number(q.amount_cents || 0); }, 0);
  var prio = pend.slice().sort(function (a, b) { return String(a.sent_on || '9999').localeCompare(String(b.sent_on || '9999')); }).slice(0, 8);
  var logo = co.logo_url ? '<img src="' + co.logo_url + '" alt="logo"/>' : '';
  var rows = prio.map(function (q) {
    var d = q.sent_on ? Math.max(0, Math.floor((Date.now() - new Date(q.sent_on).getTime()) / 86400000)) : null;
    var n = nextScheduled(q.id);
    return '<tr><td>' + esc(quoteClient(q)) + '</td><td>' + esc(q.number || '') + '</td><td class="tr">' + eur2(q.amount_cents) + '</td><td class="tr">' + (d === null ? '\u2014' : d + ' j') + '</td><td>' + (n ? dts(n.send_at) + ' \u00b7 ' + String(n.channel || '').toUpperCase() : '\u2014') + '</td></tr>';
  }).join('');
  var doc = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"/><title>Rapport de la semaine</title>' +
    '<style>@page{size:A4;margin:16mm}body{font-family:Inter,Arial,Helvetica,sans-serif;color:#0F172A;margin:0;font-size:13px}' +
    '.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding-bottom:14px;border-bottom:2px solid #172554}' +
    '.head img{max-height:70px;max-width:200px;object-fit:contain}.co{font-size:12px;color:#475569;margin-top:6px}' +
    'h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{padding:7px 8px;border-bottom:1px solid #E2E8F0;text-align:left;font-size:12px}' +
    'th{color:#64748B;font-weight:600;text-transform:uppercase;font-size:10px;letter-spacing:.04em}.tr{text-align:right}' +
    '.kpis{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}.kpi{flex:1;min-width:110px;border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px}' +
    '.kpi span{display:block;font-size:11px;color:#64748B}.kpi strong{font-size:17px;display:block;margin-top:3px}' +
    '.foot{margin-top:22px;font-size:10px;color:#8a8a8a;text-align:center}' +
    '.btn{margin-top:18px;padding:8px 14px;border:1px solid #172554;background:#172554;color:#fff;border-radius:8px;font:inherit;cursor:pointer}' +
    '@media print{.btn{display:none}}</style></head><body>' +
    '<div class="head"><div>' + logo + '<div class="co"><strong>' + esc(co.name || 'Mon entreprise') + '</strong><br/>' + esc(co.website || '') + '</div></div>' +
    '<div style="text-align:right"><h1>Rapport de la semaine</h1><div class="co">du ' + dt(start.toISOString()) + ' au ' + dt(now.toISOString()) + '</div></div></div>' +
    '<div class="kpis">' +
    '<div class="kpi"><span>Relances envoy\u00e9es</span><strong>' + rel.length + '</strong></div>' +
    '<div class="kpi"><span>R\u00e9ponses re\u00e7ues</span><strong>' + rep.length + '</strong></div>' +
    '<div class="kpi"><span>Devis sign\u00e9s</span><strong>' + signed.length + '</strong></div>' +
    '<div class="kpi"><span>Montant sign\u00e9</span><strong>' + eur(amt) + '</strong></div>' +
    '<div class="kpi"><span>En attente</span><strong>' + pend.length + '</strong></div>' +
    '</div>' +
    '<p style="margin-top:14px;color:#475569">' + eur(pendAmt) + ' de devis attendent encore une r\u00e9ponse.</p>' +
    '<h2 style="font-size:14px;margin:18px 0 0">\u00c0 relancer en priorit\u00e9</h2>' +
    (prio.length ? '<table><thead><tr><th>Client</th><th>N\u00b0</th><th class="tr">Montant</th><th class="tr">D\u00e9lai</th><th>Prochaine relance</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p style="color:#64748B">Aucun devis en attente.</p>') +
    '<div class="foot">Rapport g\u00e9n\u00e9r\u00e9 le ' + dt(now.toISOString()) + ' \u00b7 DevisRelance</div>' +
    '<button class="btn" onclick="window.print()">Imprimer / PDF</button>' +
    '</body></html>';
  var w = window.open('', '_blank');
  if (!w) return toast('Autorisez les fen\u00eatres pop-up pour g\u00e9n\u00e9rer le rapport.', true);
  w.document.open(); w.document.write(doc); w.document.close();
}
window.drPrintWeekly = drPrintWeekly;

/* Relance : copier le message prêt à envoyer */
function drScheduledStep(s2) {
  const steps = (S.steps || []).filter(x => x && x.template);
  if (!steps.length) return null;
  if (s2 && s2.step_id) { const byId = steps.find(x => x.id === s2.step_id); if (byId) return byId; }
  const q = s2 ? S.quotes.find(x => x.id === s2.quote_id) : null;
  if (q && q.sent_on && s2 && s2.send_at) {
    const days = Math.round((new Date(s2.send_at).getTime() - new Date(q.sent_on).getTime()) / 86400000);
    let best = null, bestGap = Infinity;
    steps.forEach(st => { const gap = Math.abs((Number(st.delay_days) || 0) - days); if (gap < bestGap) { bestGap = gap; best = st; } });
    if (best && bestGap <= 3) return best;
  }
  return steps.slice().sort((a, b) => (Number(a.delay_days) || 0) - (Number(b.delay_days) || 0))[0];
}
function drScheduledText(s2) {
  if (!s2) return '';
  const q = S.quotes.find(x => x.id === s2.quote_id);
  if (!q) return '';
  let tpl = s2.body || s2.template || s2.message || '';
  if (!tpl) { const st = drScheduledStep(s2); tpl = st ? st.template : ''; }
  if (!tpl) tpl = 'Bonjour [Prénom], je reviens vers vous au sujet du devis [Numéro] du [Date du devis] ([Montant]) pour [Chantier]. Avez-vous pu en prendre connaissance ?';
  return fillTemplate(tpl, q, S.clients.find(x => x.id === q.client_id) || {}, S.company || {});
}
function drCopyTextFallback(txt, done) {
  try {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done();
  } catch (e) { toast('Copie impossible sur ce navigateur.', true); }
}
function drCopyText(txt, okMsg) {
  const done = () => toast(okMsg || 'Copié.');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(() => drCopyTextFallback(txt, done));
  } else drCopyTextFallback(txt, done);
}
window.drCopyLastMessage = function (qid) {
  const m = (S.messages || []).filter(x => x.quote_id === qid).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))[0];
  if (!m) return toast('Aucune relance enregistrée pour ce devis.', true);
  const txt = String(m.body || '');
  if (!txt) return toast('Message vide.', true);
  drCopyText(txt, 'Dernière relance copiée.');
};
window.drCopyScheduled = function (id) {
  const s2 = (S.scheduled || []).find(x => x.id === id);
  const txt = drScheduledText(s2);
  if (!txt) return toast('Aucun message à copier pour cette relance.', true);
  drCopyText(txt, 'Message de relance copié.');
};

function drTodayScheduled() {
  const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
  return (S.scheduled || []).filter(x => x.send_at && new Date(x.send_at).getTime() <= endOfDay.getTime())
    .sort((a, b) => String(a.send_at).localeCompare(String(b.send_at)));
}
window.drCopyTodayScheduled = function () {
  const items = drTodayScheduled();
  if (!items.length) return toast("Aucune relance à traiter aujourd'hui.", true);
  const parts = items.map(s2 => {
    const q = S.quotes.find(x => x.id === s2.quote_id);
    const who = q ? quoteClient(q) : 'Client';
    const txt = drScheduledText(s2);
    if (!txt) return '';
    return who + ' — ' + String(s2.channel || 'sms').toUpperCase() + '\n' + txt;
  }).filter(Boolean);
  if (!parts.length) return toast('Aucun message à copier pour ces relances.', true);
  drCopyText(parts.join('\n\n---\n\n'), parts.length + ' message(s) de relance copié(s).');
};

function pageDashboard() {
  const s = stats();
  const follow = s.pending.slice(0, 6);
  const max = Math.max(1, ...monthSeries().map(m => Math.max(m.sent, m.signed)));
  const now = new Date();
  const monthKey = now.toISOString().slice(0, 7);
  const signedMonth = S.quotes.filter(q => q.status === 'signe' && (q.signed_at || '').slice(0, 7) === monthKey).reduce((a, b) => a + Number(b.signed_amount_cents || b.amount_cents || 0), 0);
  const avgSigned = s.signed.length ? Math.round(s.signed.reduce((a, b) => a + Number(b.signed_amount_cents || b.amount_cents || 0), 0) / s.signed.length) : 0;
  const prevMonthKey = (() => { const d = new Date(now.getFullYear(), now.getMonth() - 1, 1); return d.toISOString().slice(0, 7); })();
  const signedPrevMonth = S.quotes.filter(q => q.status === 'signe' && (q.signed_at || '').slice(0, 7) === prevMonthKey).reduce((a, b) => a + Number(b.signed_amount_cents || b.amount_cents || 0), 0);
  const signedDeltaPct = signedPrevMonth > 0 ? Math.round(((signedMonth - signedPrevMonth) / signedPrevMonth) * 100) : 0;
  const signedDeltaHtml = signedPrevMonth > 0 ? '<span class="goal-hint" style="color:' + (signedDeltaPct >= 0 ? '#16A34A' : '#DC2626') + '">' + (signedDeltaPct >= 0 ? '\u25B2 +' : '\u25BC ') + signedDeltaPct + ' % vs mois dernier</span>' : '';
  const goal = drGetGoal();
  const goalPct = goal ? Math.min(100, Math.round(signedMonth / goal * 100)) : 0;
  const goalRest = goal ? Math.max(0, goal - signedMonth) : 0;
  const goalHtml = '<div class="dh-kpi dh-goal"><span>Objectif du mois' + (goal ? ' <button class="linkbtn" type="button" onclick="drGoalModal()">modifier</button>' : '') + '</span><strong>' + (goal ? goalPct + ' %' : 'Non d\u00e9fini') + '</strong>' + (goal ? '<div class="goal-bar"><i style="width:' + goalPct + '%"></i></div><span class="goal-hint">' + eur(signedMonth) + ' sign\u00e9s sur ' + eur(goal) + (goalRest > 0 ? ' \u00b7 ' + eur(goalRest) + ' restants' : ' \u00b7 objectif atteint') + '</span>' : '<button class="btn sm" type="button" style="margin-top:8px" onclick="drGoalModal()">D\u00e9finir un objectif</button>') + '</div>';
  const dateLong = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const late = S.quotes.filter(q => ['envoye', 'attente', 'relance_programmee'].includes(q.status) && q.sent_on && (Date.now() - new Date(q.sent_on).getTime()) > 7 * 86400000);
  const firstName = (S.session.user.user_metadata.first_name || '').trim();
  const wkStart = new Date(); wkStart.setHours(0, 0, 0, 0); wkStart.setDate(wkStart.getDate() - 6);
  const wk = (d) => d ? new Date(d).getTime() >= wkStart.getTime() : false;
  const wkRel = S.messages.filter(m => m.direction === 'out' && wk(m.created_at)).length;
  const wkRep = S.messages.filter(m => m.direction === 'in' && wk(m.created_at)).length;
  const wkSigned = S.quotes.filter(q => q.status === 'signe' && wk(q.signed_at || q.updated_at));
  const wkAmt = wkSigned.reduce((a, b) => a + Number(b.signed_amount_cents || b.amount_cents || 0), 0);
  const prevStart = new Date(wkStart.getTime() - 7 * 86400000);
  const wkPrev = (d) => { if (!d) return false; const t = new Date(d).getTime(); return t >= prevStart.getTime() && t < wkStart.getTime(); };
  const prevRel = S.messages.filter(m => m.direction === 'out' && wkPrev(m.created_at)).length;
  const prevRep = S.messages.filter(m => m.direction === 'in' && wkPrev(m.created_at)).length;
  const prevSigned = S.quotes.filter(q => q.status === 'signe' && wkPrev(q.signed_at || q.updated_at));
  const prevAmt = prevSigned.reduce((a, b) => a + Number(b.signed_amount_cents || b.amount_cents || 0), 0);
  const drDelta = (cur, prev) => { if (!prev) return cur ? '<span class="small" style="color:#16A34A;white-space:nowrap">nouveau</span>' : '<span class="small muted">\u2014</span>'; const diff = cur - prev; if (!diff) return '<span class="small muted">stable</span>'; const col = diff > 0 ? '#16A34A' : '#DC2626'; return '<span class="small" style="color:' + col + ';white-space:nowrap" title="Semaine précédente : ' + prev + '">' + (diff > 0 ? '\u25B2 +' : '\u25BC ') + diff + '</span>'; };
  const drDeltaAmt = (cur, prev) => { if (!prev) return cur ? '<span class="small" style="color:#16A34A;white-space:nowrap">nouveau</span>' : '<span class="small muted">\u2014</span>'; const diff = cur - prev; if (!diff) return '<span class="small muted">stable</span>'; const col = diff > 0 ? '#16A34A' : '#DC2626'; return '<span class="small" style="color:' + col + ';white-space:nowrap">' + (diff > 0 ? '\u25B2 +' : '\u25BC \u2212') + eur(Math.abs(diff)) + '</span>'; };
  $('#view').innerHTML = `
  <section class="dash-hero">
    <div class="dh-main">
      <div class="dh-co">${S.company && S.company.logo_url ? `<img src="${esc(S.company.logo_url)}" alt="logo"/>` : '<span class="dh-co-fallback">' + esc((S.company && S.company.name || 'DR').slice(0,2).toUpperCase()) + '</span>'}<div class="dh-co-txt"><strong>${esc((S.company && S.company.name) || 'Mon entreprise')}</strong>${S.company && S.company.website ? `<a href="${esc(S.company.website)}" target="_blank" rel="noopener">${esc(S.company.website)}</a>` : `<span>${esc((S.company && S.company.description) || '')}</span>`}</div></div>
      <span class="dh-eyebrow">${esc(dateLong)}</span>
      <h1>Bonjour ${esc(firstName || 'à vous')}, on relance aujourd'hui ?</h1>
      <p>${s.pending.length} devis sans réponse · ${eur(s.sentAmount)} en jeu · ${s.signed.length} signés</p>
      <div class="dh-actions">
        <button class="btn dh-cta" onclick="quoteModal()">＋ Nouveau devis</button>
        <a class="btn dh-ghost" href="#/sequences">Voir les relances</a>
        <button class="btn dh-ghost" onclick="drCopyDaily()">Copier le résumé</button><button class="btn dh-ghost" onclick="drCopyMonth()">Copier le point du mois</button><button class="btn dh-ghost" onclick="drCopyWeek()">Copier la semaine</button>
        <button class="btn dh-ghost" onclick="drPrintWeekly()">Rapport de la semaine</button>
      </div>
    </div>
    <div class="dh-side">
      <div class="dh-kpi"><span>Signé ce mois</span><strong>${eur(signedMonth)}</strong>${signedDeltaHtml}</div>
      <div class="dh-kpi"><span>Taux de conversion</span><strong>${s.conv} %</strong></div>
      <div class="dh-kpi"><span>Panier moyen signé</span><strong>${eur(avgSigned)}</strong></div>
      ${goalHtml}
    </div>
  </section>
  ${late.length ? `<div class="kpi-note" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-left:3px solid #DC2626"><span><strong>${late.length}</strong> devis ${late.length > 1 ? 'dépassent' : 'dépasse'} 7 jours sans réponse.</span><a class="btn sm" href="#/quotes" onclick="S.filter='retard'">Voir la liste</a></div>` : ''}
  ${(() => { const nn = S.quotes.filter(q => ['envoye', 'attente', 'relance_programmee'].includes(q.status) && !nextScheduled(q.id)); return nn.length ? `<div class="kpi-note" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-left:3px solid #F59E0B"><span><strong>${nn.length}</strong> devis ${nn.length > 1 ? 'attendent' : 'attend'} une réponse sans relance programmée.</span><a class="btn sm" href="#/quotes" onclick="S.filter='sansrelance'">Voir ces devis</a></div>` : ''; })()}
  ${(() => { const dleft = q => Math.ceil((new Date(q.valid_until).getTime() - Date.now()) / 86400000); const soon = S.quotes.filter(q => ['envoye', 'attente', 'relance_programmee'].includes(q.status) && q.valid_until && Number.isFinite(dleft(q)) && dleft(q) >= 0 && dleft(q) <= 7); return soon.length ? `<div class="kpi-note" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-left:3px solid #B45309"><span><strong>${soon.length}</strong> devis ${soon.length > 1 ? 'arrivent' : 'arrive'} à expiration sous 7 jours.</span><a class="btn sm" href="#/quotes" onclick="S.filter='bientot'">Voir la liste</a></div>` : ''; })()}
  ${(() => { const dep = q => Math.floor((Date.now() - new Date(q.valid_until).getTime()) / 86400000); const ex = S.quotes.filter(q => ['envoye', 'attente', 'relance_programmee'].includes(q.status) && q.valid_until && Number.isFinite(dep(q)) && dep(q) > 0); if (!ex.length) return ''; const amt = ex.reduce((t, q) => t + Number(q.amount_cents || 0), 0); return `<div class="kpi-note" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-left:3px solid #DC2626"><span><strong>${ex.length}</strong> devis ${ex.length > 1 ? 'ont' : 'a'} dépassé la date de validité${amt ? ' · ' + eur2(amt) + ' en jeu' : ''}.</span><a class="btn sm" href="#/quotes" onclick="S.filter='expire'">Voir la liste</a></div>`; })()}
  ${(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const cbs = (S.quotes || []).filter(q => !['signe', 'refuse', 'archive'].includes(q.status) && drCallbackOf(q.id) && drCallbackOf(q.id) <= todayIso);
    if (!cbs.length) return '';
    return '<div class="kpi-note" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-left:3px solid #7C3AED"><span><strong>' + cbs.length + '</strong> rappel(s) d\'appel \u00e0 traiter aujourd\'hui.</span><button class="btn sm" type="button" onclick="drPrintCallSheet()">Ouvrir le plan d\'appels</button><button class="btn sm" type="button" onclick="copyCallbackList()">Copier la liste</button></div>';
  })()}
  ${(() => { const dr = S.quotes.filter(q => q.status === 'brouillon' && q.created_at && (Date.now() - new Date(q.created_at).getTime()) > 7 * 86400000); if (!dr.length) return ''; const amt = dr.reduce((t, q) => t + Number(q.amount_cents || 0), 0); return '<div class="kpi-note" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-left:3px solid #64748B"><span><strong>' + dr.length + '</strong> brouillon' + (dr.length > 1 ? 's' : '') + ' jamais envoyé' + (dr.length > 1 ? 's' : '') + ' depuis plus de 7 jours' + (amt ? ' · ' + eur2(amt) : '') + '.</span><a class="btn sm" href="#/quotes" onclick="S.filter=\'brouillon\'">Voir ces devis</a></div>'; })()}
  <div class="stats">
    <div class="stat"><div class="lbl"><span class="stat-ico">${I.quote}</span> Devis envoyés</div><div class="val">${s.sent.length}</div><span class="trend flat">${s.q.filter(q => q.status === 'brouillon').length} brouillon(s)</span></div>
    <div class="stat"><div class="lbl"><span class="stat-ico">${I.chart}</span> En attente</div><div class="val">${eur(s.sentAmount)}</div><span class="trend" style="color:#B45309">${s.pending.length} devis à suivre</span></div>
    <div class="stat"><div class="lbl"><span class="stat-ico ok">${I.check}</span> Devis signés</div><div class="val">${s.signed.length}</div><span class="trend up">Taux de conversion ${s.conv} %</span></div>
    <div class="stat"><div class="lbl"><span class="stat-ico acc">${I.zap}</span> CA récupéré</div><div class="val">${eur(s.recovered)}</div><span class="trend up">devis signés après relance</span></div>
  </div>
  <div class="split">
    <div>
      <div class="panel">
        <div class="panel-head"><h2>Vos devis à suivre</h2><a class="small" href="#/quotes" style="color:#3B82F6;font-weight:600">Tout voir</a></div>
        ${follow.length ? `<table class="stack"><thead><tr><th>Client</th><th>Devis</th><th>Montant</th><th>Délai</th><th>Prochaine relance</th><th>Statut</th><th></th></tr></thead><tbody>
          ${follow.map(q => { const n = nextScheduled(q.id); return `<tr onclick="openQuote('${q.id}')">
            <td data-l="Client"><span class="strong">${esc(quoteClient(q))}</span></td>
            <td data-l="Devis">${esc(q.number)}</td>
            <td data-l="Montant">${eur2(q.amount_cents)}</td>
            <td data-l="Délai">${(() => { if (!q.sent_on) return '<span class="muted">—</span>'; const d = Math.max(0, Math.floor((Date.now() - new Date(q.sent_on).getTime()) / 86400000)); return `<span class="tag ${d >= 14 ? 'refuse' : d >= 7 ? 'attente' : 'brouillon'}">${d} j</span>`; })()}</td>
            <td data-l="Relance">${n ? `<span style="color:#B45309;font-weight:600">${dts(n.send_at)} · ${n.channel.toUpperCase()}</span>` : '<span class="muted">—</span>'}</td>
            <td data-l="Statut">${tag(q.status)}</td><td data-l="" class="t-right">${relanceDue(q) ? `<button class="btn sm primary" type="button" onclick="event.stopPropagation();sendNow('${q.id}')">Relancer</button>` : ''}</td></tr>`; }).join('')}
        </tbody></table>` : `<div class="empty"><h3>Aucun devis à suivre</h3><p>Ajoutez un devis, activez les relances, et il apparaîtra ici.</p><button class="btn primary" style="margin-top:14px" onclick="quoteModal()">Ajouter un devis</button></div>`}
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Performance des relances</h2><span class="small muted">6 derniers mois</span></div>
        <div class="bar-chart">
          ${monthSeries().map(m => `<div class="bar-wrap"><div style="display:flex;gap:3px;align-items:flex-end;height:100%;width:100%;justify-content:center">
            <div class="bar" style="height:${Math.round(m.sent / max * 100)}%" title="${m.sent} devis envoyés"></div>
            <div class="bar alt" style="height:${Math.round(m.signed / max * 100)}%" title="${m.signed} devis signés"></div></div>
            <span class="bar-lab">${m.lab}</span></div>`).join('')}
        </div>
        <div style="display:flex;gap:16px;padding:0 18px 16px;font-size:12px;color:#64748B">
          <span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#3B82F6;margin-right:6px"></span>Envoyés</span>
          <span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#16A34A;margin-right:6px"></span>Signés</span>
        </div>
      </div>
    </div>
    <div>
      <div class="panel">
        <div class="panel-head"><h2>Cette semaine</h2><span class="small muted">7 derniers jours vs les 7 précédents</span></div>
        <table><tbody>
          <tr><td>Relances envoyées</td><td class="t-right strong">${wkRel}</td><td class="t-right">${drDelta(wkRel, prevRel)}</td></tr>
          <tr><td>Réponses reçues</td><td class="t-right strong">${wkRep}</td><td class="t-right">${drDelta(wkRep, prevRep)}</td></tr>
          <tr><td>Devis signés</td><td class="t-right strong">${wkSigned.length}</td><td class="t-right">${drDelta(wkSigned.length, prevSigned.length)}</td></tr>
          <tr><td>Montant signé</td><td class="t-right strong" style="color:#16A34A">${eur(wkAmt)}</td><td class="t-right">${drDeltaAmt(wkAmt, prevAmt)}</td></tr>
        </tbody></table>
        <p class="small muted" style="margin:0;padding:0 18px 14px">Écart avec la semaine précédente.</p>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Activité récente</h2></div>
        ${S.activities.length ? `<ul class="timeline">${S.activities.slice(0, 8).map(a => `<li><span class="tl-dot"></span><div><div style="font-weight:500">${esc(a.label)}</div><div class="small muted">${dts(a.created_at)}</div></div></li>`).join('')}</ul>` : `<div class="empty"><p>Les envois, réponses et signatures apparaîtront ici.</p></div>`}
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Prochaines relances</h2><button class="btn sm" type="button" onclick="drCopyTodayScheduled()" title="Copier tous les messages des relances du jour">Copier celles du jour</button></div>
        ${(() => { const up = (S.scheduled || []).slice().sort((a, b) => String(a.send_at).localeCompare(String(b.send_at))); if (!up.length) return `<div class="empty"><p>Aucune relance programmée.</p></div>`; return `<ul class="timeline">${up.slice(0, 5).map(s2 => { const q = S.quotes.find(x => x.id === s2.quote_id); const late = new Date(s2.send_at).getTime() < Date.now(); return `<li style="cursor:pointer" title="Ouvrir le devis" onclick="${q ? `openQuote('${q.id}')` : ''}"><span class="tl-dot" style="background:${late ? '#DC2626' : '#F59E0B'}"></span><div><div style="font-weight:500">${esc(q ? quoteClient(q) : 'Client')} · ${s2.channel.toUpperCase()}</div><div class="small ${late ? '' : 'muted'}"${late ? ' style="color:#DC2626"' : ''}>${dts(s2.send_at)}${late ? ' · en retard' : ''}</div></div><button class="btn sm" type="button" style="margin-left:auto;white-space:nowrap" title="Copier le message de relance" onclick="event.stopPropagation();drCopyScheduled('${s2.id}')">Copier</button></li>`; }).join('')}</ul>${up.length > 5 ? `<div class="small muted" style="padding:8px 18px">+ ${up.length - 5} autre(s) relance(s) programmée(s)</div>` : ''}`; })()}
      </div>
    </div>
  </div>`;
}

/* ---------- Quotes ---------- */
function exportQuotesCsv() {
  const q = String(S.q || '').toLowerCase();
  const attente = x => ['envoye', 'attente', 'relance_programmee'].includes(x.status);
  const retard = x => attente(x) && x.sent_on && (Date.now() - new Date(x.sent_on).getTime()) > 7 * 86400000;
  const sansRelance = x => attente(x) && !nextScheduled(x.id);
  const avecReponse = x => (S.messages || []).some(m => m.quote_id === x.id && m.direction === 'in');
  const bientot = x => { if (!attente(x) || !x.valid_until) return false; const d = Math.ceil((new Date(x.valid_until).getTime() - Date.now()) / 86400000); return isFinite(d) && d >= 0 && d <= 7; };
  const expire = x => attente(x) && !!x.valid_until && (Date.now() - new Date(x.valid_until).getTime()) > 0;
  const stale14 = x => attente(x) && x.sent_on && (Date.now() - new Date(x.sent_on).getTime()) > 14 * 86400000;
  const cbDue = x => { const d = drCallbackOf(x.id); return !!d && d <= new Date().toISOString().slice(0, 10); };
  let list = S.quotes.filter(x => S.filter === 'archive' ? x.status === 'archive' : x.status !== 'archive');
  if (S.filter !== 'tous' && S.filter !== 'archive') list = list.filter(x => S.filter === 'attente' ? attente(x) : S.filter === 'retard' ? retard(x) : S.filter === 'sansrelance' ? sansRelance(x) : S.filter === 'relancedue' ? relanceDue(x) : S.filter === 'repondu' ? avecReponse(x) : S.filter === 'bientot' ? bientot(x) : S.filter === 'expire' ? expire(x) : S.filter === 'inactif' ? stale14(x) : S.filter === 'cb' ? cbDue(x) : x.status === S.filter);
  if (q) list = list.filter(x => { if (((x.number || '') + ' ' + (x.title || '') + ' ' + quoteClient(x)).toLowerCase().includes(q)) return true; const qd = q.replace(/[^0-9]/g, ''); if (qd.length < 2) return false; const amt = ((Number(x.amount_cents) || 0) / 100).toFixed(2).replace('.', ','); return amt.replace(/[^0-9]/g, '').includes(qd); });
  const inPeriod = x => { if (S.period === 'mois') return (x.created_at || x.sent_on || '').slice(0, 7) === new Date().toISOString().slice(0, 7); if (S.period === '30j') { const t = new Date(x.created_at || x.sent_on || 0).getTime(); return t >= Date.now() - 30 * 86400000; } if (S.period === 'annee') return (x.created_at || x.sent_on || '').slice(0, 4) === String(new Date().getFullYear()); return true; };
  if (S.period && S.period !== 'tout') list = list.filter(inPeriod);
  const cell = v => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [['Client', 'Numéro', 'Chantier', 'Montant (EUR)', 'Envoyé le', 'Valable jusqu\'au', 'Dernière relance', 'Prochaine relance', 'Statut']];
  list.forEach(x => { const last = S.messages.filter(m => m.quote_id === x.id && m.direction === 'out').sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))[0]; const nxt = nextScheduled(x.id); rows.push([
    quoteClient(x),
    x.number || '',
    x.title || '',
    ((Number(x.amount_cents) || 0) / 100).toFixed(2).replace('.', ','),
    x.sent_on ? dt(x.sent_on) : '',
    x.valid_until ? dt(x.valid_until) : '',
    last ? dts(last.created_at) : '',
    nxt ? dts(nxt.send_at) + ' (' + String(nxt.channel || '').toUpperCase() + ')' : '',
    x.status || ''
  ]); });
  const csv = '\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'devis-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

function exportDueFollowupsCsv() {
  const list = (S.quotes || []).filter(relanceDue);
  if (!list.length) { toast('Aucune relance due à exporter.', true); return; }
  const cell = v => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const rows = [['Client', 'Téléphone', 'E-mail', 'Devis', 'Chantier', 'Montant (EUR)', 'Envoyé le', 'Relance prévue', 'Jours de retard']];
  list.forEach(q => {
    const c = (S.clients || []).find(x => x.id === q.client_id) || {};
    const n = nextScheduled(q.id);
    const late = n ? Math.max(0, Math.floor((Date.now() - new Date(n.send_at).getTime()) / 86400000)) : 0;
    rows.push([
      quoteClient(q),
      c.phone || '',
      c.email || '',
      q.number || '',
      q.title || '',
      ((Number(q.amount_cents) || 0) / 100).toFixed(2).replace('.', ','),
      q.sent_on ? dt(q.sent_on) : '',
      n ? dts(n.send_at) + ' (' + String(n.channel || '').toUpperCase() + ')' : '',
      late
    ]);
  });
  const csv = '\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'relances-dues-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast(list.length + ' relance(s) due(s) exportée(s).');
}
window.exportDueFollowupsCsv = exportDueFollowupsCsv;

function exportScheduledCsv() {
  const items = (S.scheduled || []).slice().sort((a, b) => String(a.send_at).localeCompare(String(b.send_at)));
  if (!items.length) { toast('Aucune relance programmée à exporter.', true); return; }
  const cell = v => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const rows = [['Date prévue', 'Heure', 'Client', 'Devis', 'Chantier', 'Montant (EUR)', 'Canal']];
  items.forEach(x => {
    const q = S.quotes.find(y => y.id === x.quote_id);
    const d = new Date(x.send_at);
    rows.push([
      d.toLocaleDateString('fr-FR'),
      d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      q ? quoteClient(q) : 'Client',
      q ? (q.number || '') : '',
      q ? (q.title || '') : '',
      q ? ((Number(q.amount_cents) || 0) / 100).toFixed(2).replace('.', ',') : '',
      String(x.channel || 'sms').toUpperCase()
    ]);
  });
  const csv = '\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'relances-programmees-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast(items.length + ' relance(s) programmée(s) exportée(s).');
}
window.exportScheduledCsv = exportScheduledCsv;



function copyPendingPhones() {
  const list = drQuotesForAction().filter(q => ['envoye', 'attente', 'relance_programmee'].includes(q.status));
  const phones = list.map(q => { const c = (S.clients || []).find(x => x.id === q.client_id); return c && c.phone ? c.phone.trim() : ''; }).filter(Boolean);
  if (!phones.length) { toast('Aucun numéro dans cette sélection.', true); return; }
  const unique = phones.filter((p, i) => phones.indexOf(p) === i);
  const text = unique.join('; ');
  const ok = function () { toast(unique.length + ' numéro(s) copié(s) (filtres appliqués).'); };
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

function drQuotesForAction() {
  const q = String(S.q || '').toLowerCase();
  const attente = x => ['envoye', 'attente', 'relance_programmee'].includes(x.status);
  const retard = x => attente(x) && x.sent_on && (Date.now() - new Date(x.sent_on).getTime()) > 7 * 86400000;
  const sansRelance = x => attente(x) && !nextScheduled(x.id);
  const avecReponse = x => (S.messages || []).some(m => m.quote_id === x.id && m.direction === 'in');
  const bientot = x => { if (!attente(x) || !x.valid_until) return false; const d = Math.ceil((new Date(x.valid_until).getTime() - Date.now()) / 86400000); return isFinite(d) && d >= 0 && d <= 7; };
  const expire = x => attente(x) && !!x.valid_until && (Date.now() - new Date(x.valid_until).getTime()) > 0;
  const stale14 = x => attente(x) && x.sent_on && (Date.now() - new Date(x.sent_on).getTime()) > 14 * 86400000;
  let list = S.quotes.filter(x => S.filter === 'archive' ? x.status === 'archive' : x.status !== 'archive');
  if (S.filter !== 'tous') list = list.filter(x => S.filter === 'attente' ? attente(x) : S.filter === 'retard' ? retard(x) : S.filter === 'sansrelance' ? sansRelance(x) : S.filter === 'relancedue' ? relanceDue(x) : S.filter === 'repondu' ? avecReponse(x) : S.filter === 'bientot' ? bientot(x) : S.filter === 'expire' ? expire(x) : S.filter === 'inactif' ? stale14(x) : x.status === S.filter);
  if (q) list = list.filter(x => { if (((x.number || '') + ' ' + (x.title || '') + ' ' + quoteClient(x)).toLowerCase().includes(q)) return true; const qd = q.replace(/[^0-9]/g, ''); if (qd.length < 2) return false; const amt = ((Number(x.amount_cents) || 0) / 100).toFixed(2).replace('.', ','); return amt.replace(/[^0-9]/g, '').includes(qd); });
  if (S.period && S.period !== 'tout') {
    list = list.filter(x => { if (S.period === 'mois') return (x.created_at || x.sent_on || '').slice(0, 7) === new Date().toISOString().slice(0, 7); if (S.period === '30j') return new Date(x.created_at || x.sent_on || 0).getTime() >= Date.now() - 30 * 86400000; if (S.period === 'annee') return (x.created_at || x.sent_on || '').slice(0, 4) === String(new Date().getFullYear()); return true; });
  }
  return list;
}

function copyPendingQuotes() {
  const list = drQuotesForAction().filter(q => ['envoye', 'attente', 'relance_programmee'].includes(q.status));
  if (!list.length) { toast('Aucun devis en attente dans cette sélection.', true); return; }
  const text = list.map(q => (q.number || '') + ' — ' + quoteClient(q) + ' — ' + eur2(q.amount_cents || 0) + ' — envoyé le ' + (q.sent_on ? dt(q.sent_on) : 'n/a')).join('\n');
  const ok = function () { toast(list.length + ' devis copié(s) (filtres appliqués).'); };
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

function copyExpiringQuotes() {
  const open = ['envoye', 'attente', 'relance_programmee', 'interesse'];
  const rows = (S.quotes || []).filter(q => open.includes(q.status) && q.valid_until)
    .map(q => ({ q: q, d: Math.ceil((new Date(q.valid_until).getTime() - Date.now()) / 86400000) }))
    .filter(x => Number.isFinite(x.d) && x.d >= 0 && x.d <= 7)
    .sort((a, b) => a.d - b.d);
  if (!rows.length) { toast('Aucun devis n\'expire dans les 7 jours.', true); return; }
  const lines = rows.map(x => '• ' + quoteClient(x.q) + ' — ' + (x.q.number || '') + ' — ' + eur2(x.q.amount_cents || 0) + ' — expire le ' + dt(x.q.valid_until) + ' (' + (x.d === 0 ? 'aujourd\'hui' : 'dans ' + x.d + ' j') + ')');
  const txt = 'Devis expirant sous 7 jours (' + rows.length + ')\n' + lines.join('\n');
  const done = () => toast(rows.length + ' devis expirant bientôt copié(s).');
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback); else fallback();
}

function copyDraftQuotes() {
  const rows = (S.quotes || []).filter(q => q.status === 'brouillon')
    .sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
  if (!rows.length) { toast('Aucun devis en brouillon.', true); return; }
  const lines = rows.map(q => '• ' + quoteClient(q) + ' — ' + (q.number || '') + ' — ' + eur2(q.amount_cents || 0) + (q.title ? ' — ' + q.title : '') + (q.created_at ? ' — créé le ' + dt(q.created_at) : ''));
  const total = rows.reduce((a, q) => a + Number(q.amount_cents || 0), 0);
  const txt = 'Devis en brouillon (' + rows.length + ') · ' + eur2(total) + '\n' + lines.join('\n');
  const done = () => toast(rows.length + ' brouillon(s) copié(s).');
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback); else fallback();
}
window.copyDraftQuotes = copyDraftQuotes;
function copySignedMonth() {
  const mk = new Date().toISOString().slice(0, 7);
  const rows = (S.quotes || []).filter(q => q.status === 'signe' && String(q.signed_at || q.updated_at || '').slice(0, 7) === mk)
    .sort((a, b) => String(a.signed_at || '').localeCompare(String(b.signed_at || '')));
  if (!rows.length) { toast('Aucun devis signé ce mois.', true); return; }
  const lines = rows.map(q => '• ' + quoteClient(q) + ' — ' + (q.number || '') + ' — ' + eur2(q.signed_amount_cents || q.amount_cents || 0) + (q.signed_at ? ' — signé le ' + dt(q.signed_at) : ''));
  const total = rows.reduce((a, q) => a + Number(q.signed_amount_cents || q.amount_cents || 0), 0);
  const txt = 'Devis signés ' + mk + ' : ' + rows.length + ' · ' + eur2(total) + '\n' + lines.join('\n');
  const done = () => toast(rows.length + ' devis signé(s) copié(s).');
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback); else fallback();
}
window.copySignedMonth = copySignedMonth;
function copyExpiredQuotes() {
  const open = ['envoye', 'attente', 'relance_programmee', 'interesse'];
  const phoneOf = q => { const c = (S.clients || []).find(x => x.id === q.client_id); return c && c.phone ? ' — ' + c.phone : ''; };
  const rows = (S.quotes || []).filter(q => open.includes(q.status) && q.valid_until)
    .map(q => ({ q: q, d: Math.floor((Date.now() - new Date(q.valid_until).getTime()) / 86400000) }))
    .filter(x => Number.isFinite(x.d) && x.d > 0)
    .sort((a, b) => b.d - a.d);
  if (!rows.length) { toast('Aucun devis expiré.', true); return; }
  const lines = rows.map(x => '• ' + quoteClient(x.q) + phoneOf(x.q) + ' — ' + (x.q.number || '') + ' — ' + eur2(x.q.amount_cents || 0) + ' — validité dépassée depuis ' + x.d + ' j (' + dt(x.q.valid_until) + ')');
  const txt = 'Devis expirés (' + rows.length + ')\n' + lines.join('\n');
  const done = () => toast(rows.length + ' devis expiré(s) copié(s).');
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback); else fallback();
}

function copyFilteredQuotes() {
  const list = drQuotesForAction();
  if (!list.length) { toast('Aucun devis dans cette sélection.', true); return; }
  const total = list.reduce((a, b) => a + (Number(b.amount_cents) || 0), 0);
  const text = list.map(q => (q.number || '') + ' — ' + quoteClient(q) + ' — ' + eur2(q.amount_cents || 0) + ' — ' + (STATUS_LABEL[q.status] || q.status || '') + (q.sent_on ? ' — envoyé le ' + dt(q.sent_on) : '')).join('\n');
  const ok = function () { toast(list.length + ' devis copié(s) · total ' + eur2(total) + '.'); };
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

function pageQuotes() {
  if (!window.__quoteSearchKey) {
    window.__quoteSearchKey = true;
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target || {};
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || t.isContentEditable) return;
      const f = document.getElementById('quote-search');
      if (f) { e.preventDefault(); f.focus(); }
    });
  }

  const q = S.q.toLowerCase();
  let list = S.quotes.filter(x => S.filter === 'archive' ? x.status === 'archive' : x.status !== 'archive');
  const attente = x => ['envoye', 'attente', 'relance_programmee'].includes(x.status);
  const retard = x => attente(x) && x.sent_on && (Date.now() - new Date(x.sent_on).getTime()) > 7 * 86400000;
  const sansRelance = x => attente(x) && !nextScheduled(x.id);
  const avecReponse = x => (S.messages || []).some(m => m.quote_id === x.id && m.direction === 'in');
  const bientot = x => { if (!attente(x) || !x.valid_until) return false; const d = Math.ceil((new Date(x.valid_until).getTime() - Date.now()) / 86400000); return isFinite(d) && d >= 0 && d <= 7; };
  const expire = x => attente(x) && !!x.valid_until && (Date.now() - new Date(x.valid_until).getTime()) > 0;
  const stale14 = x => attente(x) && x.sent_on && (Date.now() - new Date(x.sent_on).getTime()) > 14 * 86400000;
  const sansRappel = x => attente(x) && !drCallbackOf(x.id);
  if (S.filter !== 'tous') list = list.filter(x => S.filter === 'attente' ? attente(x) : S.filter === 'retard' ? retard(x) : S.filter === 'sansrelance' ? sansRelance(x) : S.filter === 'sansrappel' ? sansRappel(x) : S.filter === 'relancedue' ? relanceDue(x) : S.filter === 'repondu' ? avecReponse(x) : S.filter === 'bientot' ? bientot(x) : S.filter === 'expire' ? expire(x) : S.filter === 'inactif' ? stale14(x) : x.status === S.filter);
  if (q) list = list.filter(x => {
    const c = (S.clients || []).find(cl => cl.id === x.client_id) || {};
    const base = ((x.number || '') + ' ' + (x.title || '') + ' ' + quoteClient(x) + ' ' + (c.email || '')).toLowerCase();
    if (base.includes(q)) return true;
    const qd = q.replace(/[^0-9]/g, '');
    if (qd.length < 2) return false;
    const tel = String(c.phone || '').replace(/[^0-9]/g, '');
    if (tel && tel.includes(qd)) return true;
    const amt = ((Number(x.amount_cents) || 0) / 100).toFixed(2).replace('.', ',');
    return amt.replace(/[^0-9]/g, '').includes(qd);
  });
  const inPeriod = x => { if (S.period === 'mois') return (x.created_at || x.sent_on || '').slice(0, 7) === new Date().toISOString().slice(0, 7); if (S.period === '30j') { const t = new Date(x.created_at || x.sent_on || 0).getTime(); return t >= Date.now() - 30 * 86400000; } if (S.period === 'annee') return (x.created_at || x.sent_on || '').slice(0, 4) === String(new Date().getFullYear()); return true; };
  if (S.period && S.period !== 'tout') list = list.filter(inPeriod);
  const sk = S.sort || 'recent';
  list = list.slice().sort((a, b) => {
    if (sk === 'montant') return (Number(b.amount_cents) || 0) - (Number(a.amount_cents) || 0);
    if (sk === 'client') return quoteClient(a).localeCompare(quoteClient(b), 'fr');
    if (sk === 'validite') {
      const va = a.valid_until ? new Date(a.valid_until).getTime() : Number.MAX_SAFE_INTEGER;
      const vb = b.valid_until ? new Date(b.valid_until).getTime() : Number.MAX_SAFE_INTEGER;
      return va - vb;
    }
    if (sk === 'delai') {
      const ta = a.sent_on ? new Date(a.sent_on).getTime() : Number.MAX_SAFE_INTEGER;
      const tb = b.sent_on ? new Date(b.sent_on).getTime() : Number.MAX_SAFE_INTEGER;
      return ta - tb;
    }
    return String(b.created_at || b.sent_on || '').localeCompare(String(a.created_at || a.sent_on || ''));
  });
  const totalSel = list.reduce((s, x) => s + (Number(x.amount_cents) || 0), 0);
  const pendingSel = list.filter(x => ['envoye', 'attente', 'relance_programmee'].includes(x.status)).reduce((s, x) => s + (Number(x.amount_cents) || 0), 0);
  const drHasFilters = (S.filter && S.filter !== 'tous') || String(S.q || '').trim() !== '' || (S.period && S.period !== 'tout');
  const filters = [['tous', 'Tous'], ['attente', 'En cours'], ['interesse', 'Intéressés'], ['repondu', 'Avec réponse'], ['retard', 'À relancer'], ['sansrelance', 'Sans relance'], ['relancedue', 'Relance due'], ['cb', 'Rappel dû'], ['sansrappel', 'Sans rappel'], ['bientot', 'Expire bientôt'], ['inactif', 'Sans réponse 14 j+'], ['signe', 'Signés'], ['refuse', 'Refusés'], ['brouillon', 'Brouillons'], ['expire', 'Expirés']].concat(S.quotes.some(x => x.status === 'archive') ? [['archive', 'Archivés']] : []);
  const countFor = k => S.quotes.filter(x => k === 'archive' ? x.status === 'archive' : x.status !== 'archive').filter(x => k === 'tous' || k === 'archive' ? true : k === 'attente' ? attente(x) : k === 'retard' ? retard(x) : k === 'sansrelance' ? sansRelance(x) : k === 'relancedue' ? relanceDue(x) : k === 'repondu' ? avecReponse(x) : k === 'bientot' ? bientot(x) : k === 'expire' ? expire(x) : k === 'inactif' ? stale14(x) : k === 'cb' ? cbDue(x) : k === 'sansrappel' ? sansRappel(x) : x.status === k).length;
  window.__drQuoteList = list;
  $('#view').innerHTML = `
  <div class="page-head"><div><h1>Mes devis</h1><p>${list.length} devis affichés sur ${S.quotes.length} enregistrés${(() => { const enCours = S.quotes.filter(x => x.status !== 'archive' && ['envoye','attente','relance_programmee'].includes(x.status)); const total = enCours.reduce((s, x) => s + (Number(x.amount_cents) || 0), 0); return enCours.length ? ` · ${eur2(total)} en attente de réponse` : ''; })()}${(() => { const ds = S.quotes.filter(q => q.status === 'signe' && q.sent_on && q.signed_at).map(q => (new Date(q.signed_at) - new Date(q.sent_on)) / 86400000).filter(d => d >= 0); if (!ds.length) return ''; const moy = Math.round(ds.reduce((a, b) => a + b, 0) / ds.length); return ` · délai moyen de signature : ${moy} j`; })()}${(() => { const ex = (S.quotes || []).filter(q => ['envoye','attente','relance_programmee','interesse'].includes(q.status) && q.valid_until && (Date.now() - new Date(q.valid_until).getTime()) > 0); if (!ex.length) return ''; const amt = ex.reduce((t, q) => t + (Number(q.amount_cents) || 0), 0); return ' · ' + ex.length + ' expiré(s) pour ' + eur2(amt); })()}${(() => { const closed = (S.quotes || []).filter(q => ['signe', 'refuse'].includes(q.status)); if (!closed.length) return ''; const signed = closed.filter(q => q.status === 'signe').length; return ' · taux de signature : ' + Math.round((signed / closed.length) * 100) + ' % (' + signed + '/' + closed.length + ')'; })()}${(() => { const now = new Date(); const mk = now.toISOString().slice(0, 7); const prevD = new Date(now.getFullYear(), now.getMonth() - 1, 1); const pk = prevD.toISOString().slice(0, 7); const cur = (S.quotes || []).filter(q => String(q.created_at || q.sent_on || '').slice(0, 7) === mk).length; const old = (S.quotes || []).filter(q => String(q.created_at || q.sent_on || '').slice(0, 7) === pk).length; if (!cur && !old) return ''; const diff = old ? Math.round(((cur - old) / old) * 100) : null; return ' · ' + cur + ' devis ce mois' + (diff === null ? '' : ' (' + (diff >= 0 ? '+' : '') + diff + ' %)'); })()}</p></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" onclick="copyPendingQuotes()">Copier les devis à relancer</button><button class="btn" onclick="copyFilteredQuotes()" title="Copier tous les devis de la liste affichée (filtres, recherche et période appliqués)">Copier la liste affichée</button><button class="btn" onclick="copyExpiringQuotes()" title="Copier les devis qui expirent dans les 7 jours">Copier les expirations</button><button class="btn" onclick="copyExpiredQuotes()" title="Copier les devis dont la validité est dépassée, avec les téléphones">Copier les expirés</button><button class="btn" onclick="copySignedMonth()" title="Copier les devis signés du mois avec les montants">Copier les signés du mois</button><button class="btn" onclick="copyDraftQuotes()" title="Copier les devis encore en brouillon">Copier les brouillons</button><button class="btn" onclick="drExtendExpired(30)" title="Prolonger de 30 jours la validité de tous les devis expirés">Prolonger les expirés</button><button class="btn" onclick="copyPendingPhones()">Copier les numéros</button><button class="btn" onclick="exportQuotesCsv()">Exporter en CSV</button><button class="btn" onclick="exportScheduledCsv()" title="Exporter les relances programmées">Relances (.csv)</button><button class="btn" onclick="exportDueFollowupsCsv()" title="Exporter les relances échues avec les coordonnées des clients">Relances dues (.csv)</button><button class="btn" onclick="drPrintCallSheet()" title="Fiche imprimable des devis à appeler, avec téléphones et colonne de notes">Plan d'appels</button><button class="btn primary" onclick="quoteModal()">＋ Nouveau devis</button><button class="btn" onclick="drShortcutsModal()" title="Raccourcis clavier">Raccourcis</button></div></div>
  ${(() => { const due = S.quotes.filter(relanceDue).length; if (!due) return ''; return `<div class="panel" style="margin-bottom:14px;border-color:rgba(245,158,11,.45)"><div class="row between" style="gap:12px;flex-wrap:wrap;align-items:center"><div><div style="font-weight:600">${due} devis avec une relance échue</div><div class="small muted">Ils attendent une relance : ouvre la liste pour les traiter.</div></div><button class="btn" onclick="document.querySelector('[data-filter=relancedue]').click()">Voir la liste</button></div></div>`; })()}
  ${(() => { const stale = S.quotes.filter(x => ['envoye','attente','relance_programmee'].includes(x.status) && x.sent_on && (Date.now() - new Date(x.sent_on).getTime()) > 14 * 86400000); if (!stale.length) return ''; const amt = stale.reduce((t, x) => t + (Number(x.amount_cents) || 0), 0); return `<div class="panel" style="margin-bottom:14px"><div class="row between" style="gap:12px;flex-wrap:wrap;align-items:center"><div><div style="font-weight:600">${stale.length} devis sans réponse depuis plus de 14 jours</div><div class="small muted">${eur2(amt)} en jeu — un rappel ferme aide à débloquer la décision.</div></div><button class="btn" data-filter="inactif">Voir ces devis</button></div></div>`; })()}
  <div class="q-toolbar">
    <div class="filters">${drHasFilters ? '<button class="chip" type="button" onclick="drResetQuoteFilters()" title="Effacer la recherche, le filtre et la période">Réinitialiser</button>' : ''}${filters.map(([k, l]) => `<button class="chip ${S.filter === k ? 'on' : ''}" data-filter="${k}">${l} · ${countFor(k)}</button>`).join('')}</div>
    <div class="q-search">${I.search}<input id="quote-search" placeholder="Filtrer par client, numéro, chantier, téléphone ou montant" value="${esc(S.q)}"/></div>
    ${list.length ? '<button class="chip" type="button" onclick="drCopyQuoteList()" title="Copier les devis affichés (client, numéro, montant, chantier)">Copier la liste</button>' : ''}
    <select class="q-sort" id="quote-period" aria-label="Période">
      <option value="tout"${(S.period || 'tout') === 'tout' ? ' selected' : ''}>Toutes les périodes</option>
      <option value="mois"${S.period === 'mois' ? ' selected' : ''}>Ce mois</option>
      <option value="30j"${S.period === '30j' ? ' selected' : ''}>30 derniers jours</option>
      <option value="annee"${S.period === 'annee' ? ' selected' : ''}>Cette année</option>
    </select>
    <select class="q-sort" id="quote-sort" aria-label="Trier les devis">
      <option value="recent"${(S.sort || 'recent') === 'recent' ? ' selected' : ''}>Plus récents</option>
      <option value="delai"${S.sort === 'delai' ? ' selected' : ''}>À relancer en premier</option>
      <option value="validite"${S.sort === 'validite' ? ' selected' : ''}>Validité la plus proche</option>
      <option value="montant"${S.sort === 'montant' ? ' selected' : ''}>Montant décroissant</option>
      <option value="client"${S.sort === 'client' ? ' selected' : ''}>Nom du client</option>
    </select>
  </div>
  <p class="small muted" style="margin:0 2px 10px">${list.length} client(s) affiché(s) sur ${S.clients.length}</p>
  <div class="panel">
    ${list.length ? `<table class="stack"><thead><tr><th>Client</th><th>N°</th><th>Chantier</th><th>Montant</th><th>Envoyé le</th><th>Validité</th><th>Dernière relance</th><th>Délai</th><th>Statut</th></tr></thead><tbody>
      ${list.map(x => { const last = S.messages.filter(m => m.quote_id === x.id && m.direction === 'out').sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))[0]; const nxt = nextScheduled(x.id);
        return `<tr onclick="openQuote('${x.id}')">
        <td data-l="Client"><span class="strong">${esc(quoteClient(x))}</span></td>
        <td data-l="N°">${esc(x.number)}</td>
        <td data-l="Chantier">${esc(x.title || '—')}</td>
        <td data-l="Montant">${eur2(x.amount_cents)}</td>
        <td data-l="Envoyé">${x.sent_on ? dt(x.sent_on) : '—'}</td>
        <td data-l="Validité">${(() => { if (!x.valid_until) return '<span class="muted">—</span>'; const dd = Math.ceil((new Date(x.valid_until).getTime() - Date.now()) / 86400000); const ouvert = ['envoye','attente','relance_programmee','interesse'].includes(x.status); if (!ouvert || !isFinite(dd)) return dt(x.valid_until); if (dd < 0) return `<span style="color:#DC2626;font-weight:600" title="Validité dépassée">${dt(x.valid_until)}</span>`; if (dd <= 7) return `<span style="color:#B45309;font-weight:600" title="Expire dans ${dd} jour(s)">${dt(x.valid_until)}</span>`; return dt(x.valid_until); })()}</td>
        <td data-l="Relance">${last ? dts(last.created_at) : '<span class="muted">—</span>'}${(function () { const r = (S.messages || []).filter(m => m.quote_id === x.id && m.direction === 'in').sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))[0]; return r ? '<div class="small" style="color:#16A34A;font-weight:600;margin-top:2px" title="Dernière réponse reçue du client">Réponse client : ' + dts(r.created_at) + '</div>' : ''; })()}${nxt ? `<div class="small muted" style="margin-top:2px">Prochaine : ${dts(nxt.send_at)}</div>` : ''}${relanceDue(x) ? '<div class="small" style="color:#DC2626;font-weight:600;margin-top:2px">Relance due</div><button class="btn sm" type="button" style="margin-top:4px" onclick="event.stopPropagation();sendNow(\'' + x.id + '\')">Relancer</button>' : ''}${(function () { const cb = drCallbackOf(x.id); if (!cb) return ''; const late = cb <= new Date().toISOString().slice(0, 10); return '<div class="small" style="margin-top:2px;color:' + (late ? '#DC2626' : '#B45309') + ';font-weight:600">Rappel : ' + dt(cb) + '</div>'; })()}</td>
        <td data-l="Délai">${(() => { if (!x.sent_on || !['envoye','attente','relance_programmee'].includes(x.status)) return '<span class="muted">—</span>'; const d = Math.max(0, Math.floor((Date.now() - new Date(x.sent_on).getTime()) / 86400000)); return `<span class="tag ${d >= 14 ? 'refuse' : d >= 7 ? 'attente' : 'brouillon'}">${d} j</span>`; })()}</td>
        <td data-l="Statut">${tag(x.status)}</td></tr>`; }).join('')}
    </tbody></table><div class="q-sum"><span><strong>${list.length}</strong> devis affichés</span><span>Total : <strong>${eur2(totalSel)}</strong></span>${pendingSel ? `<span>En attente : <strong>${eur2(pendingSel)}</strong></span>` : ''}</div>` : `<div class="empty"><h3>Aucun devis ici</h3><p>Ajoutez votre premier devis : client, montant, date d'envoi. Les relances démarrent ensuite.</p><button class="btn primary" style="margin-top:14px" onclick="quoteModal()">Ajouter un devis</button></div>`}
  </div>`;
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => { S.filter = b.dataset.filter; renderPage(); }));
  const ps = $('#quote-period');
  if (ps) ps.addEventListener('change', () => { S.period = ps.value; renderPage(); });
  const so = $('#quote-sort');
  if (so) so.addEventListener('change', () => { S.sort = so.value; try { localStorage.setItem('dr_sort', so.value); } catch (e) { } renderPage(); });
  const qs = $('#quote-search');
  if (qs) qs.addEventListener('input', () => { S.q = qs.value; const v = S.q; renderPage(); const el = $('#quote-search'); if (el) { el.focus(); el.value = v; } });
}

/* ---------- Clients ---------- */
function drClientsForAction() {
  const q = String(S.cq || '').toLowerCase();
  let list = (S.clients || []).slice();
  if (q) list = list.filter(c => (((c.first_name || '') + ' ' + (c.last_name || '') + ' ' + (c.company || '') + ' ' + (c.phone || '') + ' ' + (c.email || '')).toLowerCase().indexOf(q) > -1));
  if (S.onlyNoPhone) list = list.filter(c => !c.phone || !String(c.phone).trim());
  if (S.noQuote) list = list.filter(c => !(S.quotes || []).some(x => x.client_id === c.id));
  if (S.newOnly) list = list.filter(c => c.created_at && (Date.now() - new Date(c.created_at).getTime()) <= 30 * 86400000);
  if (S.newOnly) list = list.filter(c => c.created_at && (Date.now() - new Date(c.created_at).getTime()) <= 30 * 86400000);
  if (S.recontactOnly) list = list.filter(c => { const ds = S.quotes.filter(x => x.client_id === c.id && x.sent_on).map(x => x.sent_on).sort(); if (!ds.length) return false; return (Date.now() - new Date(ds[ds.length - 1]).getTime()) > 30 * 86400000; });
  if (S.dupOnly) {
    const key = c => { const dg = String(c.phone || '').replace(/[^0-9]/g, ''); return dg.length >= 9 ? dg.slice(-9) : ''; };
    const counts = {};
    (S.clients || []).forEach(c => { const k = key(c); if (k) counts[k] = (counts[k] || 0) + 1; });
    list = list.filter(c => { const k = key(c); return !!k && counts[k] > 1; });
  }
  return list;
}

function exportClientsCsv() {
  let list = drClientsForAction();
  const cell = v => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [['Nom', 'Entreprise', 'Téléphone', 'E-mail', 'Canal', 'Devis', 'Devis signés', 'Dernier devis', 'CA signé (EUR)', 'En attente (EUR)']];
  list.forEach(c => rows.push([
    ((c.first_name || '') + ' ' + (c.last_name || '')).trim(),
    c.company || '',
    c.phone || '',
    c.email || '',
    (c.channel || '').toUpperCase(),
    S.quotes.filter(x => x.client_id === c.id).length,
    S.quotes.filter(x => x.client_id === c.id && x.status === 'signe').length,
    (() => { const ds = S.quotes.filter(x => x.client_id === c.id && x.sent_on).map(x => x.sent_on).sort(); return ds.length ? dt(ds[ds.length - 1]) : ''; })(),
    (S.quotes.filter(x => x.client_id === c.id && x.status === 'signe').reduce((a, x) => a + Number(x.signed_amount_cents || x.amount_cents || 0), 0) / 100).toFixed(2).replace('.', ','),
    (S.quotes.filter(x => x.client_id === c.id && ['envoye', 'attente', 'relance_programmee'].includes(x.status)).reduce((a, x) => a + Number(x.amount_cents || 0), 0) / 100).toFixed(2).replace('.', ',')
  ]));
  const csv = '\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'clients-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}


function copyClientsEmails() {
  let list = drClientsForAction();
  const emails = list.map(c => c.email).filter(Boolean);
  if (!emails.length) { toast('Aucune adresse à copier.', true); return; }
  const text = emails.join('; ');
  const ok = function () { toast(emails.length + ' e-mail(s) copié(s).'); };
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


function copyClientPhones() {
  let list = drClientsForAction();
  const phones = list.map(c => (c.phone || "").trim()).filter(Boolean);
  if (!phones.length) { toast('Aucun numéro à copier.', true); return; }
  const text = phones.join('; ');
  const ok = function () { toast(phones.length + ' numéro(s) copié(s).'); };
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

function copyClientsList() {
  const list = drClientsForAction();
  if (!list.length) { toast('Aucun client à copier.', true); return; }
  const line = function (c) {
    const name = (((c.first_name || '') + ' ' + (c.last_name || '')).trim()) || c.company || 'Client';
    const extra = [];
    if (c.company && String(c.company).trim() && String(c.company).trim() !== name) extra.push(String(c.company).trim());
    if (c.phone && String(c.phone).trim()) extra.push(String(c.phone).trim());
    if (c.email && String(c.email).trim()) extra.push(String(c.email).trim());
    return name + (extra.length ? ' — ' + extra.join(' · ') : '');
  };
  const text = list.map(line).join('\n');
  const ok = function () { toast(list.length + ' client(s) copié(s).'); };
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
function copyClientWaLinks() {
  const list = typeof drClientsForAction === 'function' ? drClientsForAction() : (S.clients || []);
  const rows = list.map(function (c) {
    let tel = String(c.phone || '').replace(/[^0-9]/g, '');
    if (!tel) return null;
    if (tel.charAt(0) === '0') tel = '33' + tel.slice(1);
    const name = (((c.first_name || '') + ' ' + (c.last_name || '')).trim()) || c.company || 'Client';
    return name + ' — https://wa.me/' + tel;
  }).filter(Boolean);
  if (!rows.length) { toast('Aucun numéro WhatsApp à copier.', true); return; }
  const text = rows.join('\n');
  const ok = function () { toast(rows.length + ' lien(s) WhatsApp copié(s).'); };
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
function copyRecontactClients() {
  const list = (S.clients || []).map(function (c) {
    const qs = (S.quotes || []).filter(function (q) { return q.client_id === c.id && q.sent_on; });
    if (!qs.length) return null;
    const last = qs.map(function (q) { return new Date(q.sent_on).getTime(); }).sort(function (a, b) { return b - a; })[0];
    const jours = Math.floor((Date.now() - last) / 86400000);
    if (!(jours > 30)) return null;
    const name = (((c.first_name || '') + ' ' + (c.last_name || '')).trim()) || c.company || 'Client';
    return name + (c.phone ? ' — ' + c.phone : '') + ' — dernier devis il y a ' + jours + ' j';
  }).filter(Boolean);
  if (!list.length) { toast('Aucun client à recontacter.', true); return; }
  const text = list.join('\n');
  const ok = function () { toast(list.length + ' client(s) à recontacter copié(s).'); };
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
function copyNoQuoteClients() {
  const list = (S.clients || []).filter(function (c) {
    return !(S.quotes || []).some(function (q) { return q.client_id === c.id; });
  });
  if (!list.length) { toast('Aucun client sans devis.', true); return; }
  const text = list.map(function (c) {
    const name = (((c.first_name || '') + ' ' + (c.last_name || '')).trim()) || c.company || 'Client';
    const extra = [];
    if (c.company && String(c.company).trim() && String(c.company).trim() !== name) extra.push(String(c.company).trim());
    if (c.phone && String(c.phone).trim()) extra.push(String(c.phone).trim());
    return name + (extra.length ? ' — ' + extra.join(' · ') : '');
  }).join('\n');
  const ok = function () { toast(list.length + ' client(s) sans devis copié(s).'); };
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
window.copyNoQuoteClients = copyNoQuoteClients;
window.copyRecontactClients = copyRecontactClients;
window.copyClientWaLinks = copyClientWaLinks;
window.copyClientsList = copyClientsList;

function drResetQuoteFilters() {
  S.filter = 'tous';
  S.q = '';
  S.period = 'tout';
  const gs = document.getElementById('global-search');
  if (gs) gs.value = '';
  renderPage();
}
window.drResetQuoteFilters = drResetQuoteFilters;
function drResetClientFilters() {
  S.cq = '';
  S.onlyNoPhone = false;
  S.recontactOnly = false;
  S.onlyNoEmail = false;
  S.dupOnly = false;
  S.noQuote = false;
  S.newOnly = false;
  S.recentReply = false;
  renderPage();
}
window.drResetClientFilters = drResetClientFilters;
function drToggleNoPhone() { S.onlyNoPhone = !S.onlyNoPhone; renderPage(); }
function drToggleNoEmail() { S.onlyNoEmail = !S.onlyNoEmail; renderPage(); }
function drToggleRecontact() { S.recontactOnly = !S.recontactOnly; renderPage(); }
function drToggleDup() { S.dupOnly = !S.dupOnly; renderPage(); }
function drToggleNoQuote() { S.noQuote = !S.noQuote; renderPage(); }
window.drToggleNoQuote = drToggleNoQuote;
function drToggleNew() { S.newOnly = !S.newOnly; renderPage(); }
window.drToggleNew = drToggleNew;
function drToggleRecentReply() { S.recentReply = !S.recentReply; renderPage(); }
window.drToggleRecentReply = drToggleRecentReply;
window.drToggleNoPhone = drToggleNoPhone;
window.drToggleNoEmail = drToggleNoEmail;
function pageClients() {
  if (!window.__clientSearchKey) {
    window.__clientSearchKey = true;
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target || {};
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || t.isContentEditable) return;
      const f = document.getElementById('client-search');
      if (f) { e.preventDefault(); f.focus(); }
    });
  }
  const q = (S.cq || '').toLowerCase();
  const telHref = (p) => String(p == null ? '' : p).replace(/[^0-9+]/g, '');
  const caSigne = cid => S.quotes.filter(x => x.client_id === cid && x.status === 'signe').reduce((a, x) => a + Number(x.signed_amount_cents || x.amount_cents || 0), 0);
  const caTotal = S.clients.reduce((a, c) => a + caSigne(c.id), 0);
  const caAttente = cid => S.quotes.filter(x => x.client_id === cid && ['envoye', 'attente', 'relance_programmee'].includes(x.status)).reduce((a, x) => a + Number(x.amount_cents || 0), 0);
  const attenteTotal = S.clients.reduce((a, c) => a + caAttente(c.id), 0);
  const clast = cid => { const ds = S.quotes.filter(x => x.client_id === cid && x.sent_on).map(x => x.sent_on).sort(); return ds.length ? ds[ds.length - 1] : ''; };
  const lastRep = cid => { const m = (S.messages || []).filter(x => x.client_id === cid && x.direction === 'in').sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))[0]; return m ? m.created_at : ''; };
  let csort = 'nom'; try { csort = localStorage.getItem('dr_csort') || 'nom'; } catch (e) { }
  let list = S.clients;
  if (q) list = list.filter(c => ((c.first_name || '') + ' ' + (c.last_name || '') + ' ' + (c.company || '') + ' ' + (c.phone || '') + ' ' + (c.email || '')).toLowerCase().includes(q));
  if (S.onlyNoPhone) list = list.filter(c => !c.phone || !String(c.phone).trim());
  if (S.onlyNoEmail) list = list.filter(c => !c.email || !String(c.email).trim());
  if (S.noQuote) list = list.filter(c => !(S.quotes || []).some(x => x.client_id === c.id));
  const recontact = c => { const ds = S.quotes.filter(x => x.client_id === c.id && x.sent_on).map(x => x.sent_on).sort(); if (!ds.length) return false; return (Date.now() - new Date(ds[ds.length - 1]).getTime()) > 30 * 86400000; };
  if (S.recontactOnly) list = list.filter(recontact);
  const replied7 = c => { const r = lastRep(c.id); return !!r && (Date.now() - new Date(r).getTime()) <= 7 * 86400000; };
  if (S.recentReply) list = list.filter(replied7);
  const phoneKey = c => { const dg = String(c.phone || '').replace(/[^0-9]/g, ''); return dg.length >= 9 ? dg.slice(-9) : ''; };
  const phoneCount = {}; S.clients.forEach(c => { const k = phoneKey(c); if (k) phoneCount[k] = (phoneCount[k] || 0) + 1; });
  const isDup = c => { const k = phoneKey(c); return !!k && phoneCount[k] > 1; };
  const dupCount = S.clients.filter(isDup).length;
  if (S.dupOnly) list = list.filter(isDup);
  list = list.slice().sort((a, b) => {
    if (csort === 'attente') return caAttente(b.id) - caAttente(a.id);
    if (csort === 'ca') return caSigne(b.id) - caSigne(a.id);
    if (csort === 'recent') return String(clast(b.id)).localeCompare(String(clast(a.id)));
    if (csort === 'ancien') return (clast(a.id) || '9999-12-31').localeCompare(clast(b.id) || '9999-12-31');
    return (((a.last_name || '') + ' ' + (a.first_name || '') + ' ' + (a.company || '')).trim()).localeCompare((((b.last_name || '') + ' ' + (b.first_name || '') + ' ' + (b.company || '')).trim()), 'fr');
  });
  $('#view').innerHTML = `
  <div class="page-head"><div><h1>Clients</h1><p>${S.clients.length} client(s) enregistré(s)${S.clients.filter(c => !c.phone || !String(c.phone).trim()).length ? ' · ' + S.clients.filter(c => !c.phone || !String(c.phone).trim()).length + ' sans téléphone' : ''}${caTotal ? ` · ${eur2(caTotal)} de CA signé` : ''}${attenteTotal ? ` · ${eur2(attenteTotal)} en attente de réponse` : ''}</p>${(() => { const n = S.clients.filter(c => !c.phone || !String(c.phone).trim()).length; return n ? `<button class="chip ${S.onlyNoPhone ? 'on' : ''}" type="button" onclick="drToggleNoPhone()" style="margin-top:8px" title="Afficher uniquement les fiches sans numéro">Sans téléphone · ${n}</button>` : ''; })()}${(() => { const n = S.clients.filter(recontact).length; return n ? `<button class="chip ${S.recontactOnly ? 'on' : ''}" type="button" onclick="drToggleRecontact()" style="margin-top:8px;margin-left:8px" title="Clients dont le dernier devis envoyé date de plus de 30 jours">À recontacter · ${n}</button>` : ''; })()}${(() => { const n = S.clients.filter(c => !c.email || !String(c.email).trim()).length; return n ? `<button class="chip ${S.onlyNoEmail ? 'on' : ''}" type="button" onclick="drToggleNoEmail()" style="margin-top:8px;margin-left:8px" title="Afficher uniquement les fiches sans e-mail">Sans e-mail · ${n}</button>` : ''; })()}${dupCount ? `<button class="chip ${S.dupOnly ? 'on' : ''}" type="button" onclick="drToggleDup()" style="margin-top:8px;margin-left:8px" title="Clients partageant le même numéro de téléphone">Doublons · ${dupCount}</button>` : ''}${(() => { const n = S.clients.filter(c => !(S.quotes || []).some(x => x.client_id === c.id)).length; return n ? `<button class="chip ${S.noQuote ? 'on' : ''}" type="button" onclick="drToggleNoQuote()" style="margin-top:8px;margin-left:8px" title="Clients sans aucun devis">Sans devis · ${n}</button>` : ''; })()}${(() => { const n = S.clients.filter(c => c.created_at && (Date.now() - new Date(c.created_at).getTime()) <= 30 * 86400000).length; return n ? `<button class="chip ${S.newOnly ? 'on' : ''}" type="button" onclick="drToggleNew()" style="margin-top:8px;margin-left:8px" title="Clients créés ces 30 derniers jours">Nouveaux · ${n}</button>` : ''; })()}${(() => { const n = S.clients.filter(replied7).length; return n ? `<button class="chip ${S.recentReply ? 'on' : ''}" type="button" onclick="drToggleRecentReply()" style="margin-top:8px;margin-left:8px" title="Clients qui ont répondu dans les 7 derniers jours">Réponse 7 j · ${n}</button>` : ''; })()}</div><div class="q-search" style="margin-right:auto">${I.search}<input id="client-search" placeholder="Filtrer par nom, entreprise, téléphone, e-mail" value="${esc(S.cq || '')}"/></div>${((S.cq || '').trim() || S.onlyNoPhone || S.recontactOnly || S.onlyNoEmail || S.dupOnly || S.recentReply) ? '<button class="btn" type="button" onclick="drResetClientFilters()" title="Effacer la recherche et les filtres clients">Réinitialiser</button>' : ''}<div class="row" style="gap:8px;flex-wrap:wrap"><select class="q-sort" id="client-sort" aria-label="Trier les clients" onchange="try{localStorage.setItem('dr_csort',this.value)}catch(e){};renderPage()"><option value="nom"${csort === 'nom' ? ' selected' : ''}>Nom (A-Z)</option><option value="attente"${csort === 'attente' ? ' selected' : ''}>Montant en attente</option><option value="ca"${csort === 'ca' ? ' selected' : ''}>CA signé décroissant</option><option value="recent"${csort === 'recent' ? ' selected' : ''}>Dernier devis</option><option value="ancien"${csort === 'ancien' ? ' selected' : ''}>Relance (plus ancien devis)</option></select><button class="btn" onclick="copyClientsList()" title="Copier nom, entreprise, téléphone et e-mail des clients affichés">Copier la liste affichée</button><button class="btn" onclick="copyClientsEmails()">Copier les e-mails</button><button class="btn" onclick="copyClientPhones()">Copier les téléphones</button><button class="btn" onclick="copyClientWaLinks()" title="Copier un lien WhatsApp prêt à ouvrir pour chaque numéro">Copier les liens WhatsApp</button><button class="btn" onclick="copyRecontactClients()" title="Clients dont le dernier devis envoyé date de plus de 30 jours">Copier à recontacter</button><button class="btn" onclick="copyNoQuoteClients()" title="Clients qui n'ont encore aucun devis">Copier sans devis</button><button class="btn" onclick="exportClientsCsv()">Exporter en CSV</button><button class="btn" onclick="drImportClients()" title="Importer des clients depuis une liste collée">Importer</button><button class="btn primary" onclick="clientModal()">＋ Nouveau client</button><button class="btn" onclick="drShortcutsModal()" title="Raccourcis clavier">Raccourcis</button></div></div>
  <div class="panel">
    ${list.length ? `<table class="stack"><thead><tr><th>Nom</th><th>Entreprise</th><th>Téléphone</th><th>E-mail</th><th>Canal</th><th>Devis</th><th>Dernier devis</th><th>Réponse</th><th>CA signé</th><th>En attente</th><th></th></tr></thead><tbody>
      ${list.map(c => { const n = S.quotes.filter(x => x.client_id === c.id).length;
        return `<tr onclick="clientDetail('${c.id}')">
        <td data-l="Nom"><span class="strong">${esc(((c.first_name || '') + ' ' + (c.last_name || '')).trim())}</span>${c.blocked ? ' <span class="tag refuse">Bloqué</span>' : ''}${isDup(c) ? ' <span class="tag refuse" title="Même numéro qu’un autre client">Doublon</span>' : ''}</td>
        <td data-l="Entreprise">${esc(c.company || '—')}</td>
        <td data-l="Téléphone">${String(c.phone || '').trim() ? `<a href="tel:${esc(telHref(c.phone))}" onclick="event.stopPropagation()" title="Appeler ce client" style="color:inherit;text-decoration:underline dotted;text-underline-offset:3px">${esc(c.phone)}</a>` : '—'}</td>
        <td data-l="E-mail">${String(c.email || '').trim() ? `<a href="mailto:${esc(String(c.email).trim())}" onclick="event.stopPropagation()" title="Écrire à ce client" style="color:inherit;text-decoration:underline dotted;text-underline-offset:3px">${esc(c.email)}</a>` : '—'}</td>
        <td data-l="Canal"><span class="tag interesse">${c.channel.toUpperCase()}</span></td>
        <td data-l="Devis">${n}</td>
        <td data-l="Dernier devis">${(() => { const ds = S.quotes.filter(x => x.client_id === c.id && x.sent_on).map(x => x.sent_on).sort(); if (!ds.length) return '<span class="muted">—</span>'; const last = ds[ds.length - 1]; const d = Math.max(0, Math.floor((Date.now() - new Date(last).getTime()) / 86400000)); return dt(last) + ' <span class="tag ' + (d >= 30 ? 'refuse' : d >= 7 ? 'attente' : 'brouillon') + '" title="Dernier devis envoyé il y a ' + d + ' jour' + (d > 1 ? 's' : '') + '">' + d + ' j</span>'; })()}</td>
        <td data-l="Réponse">${(() => { const r = lastRep(c.id); return r ? '<span style="color:#16A34A;font-weight:600" title="Dernière réponse reçue">' + dts(r) + '</span>' : '<span class="muted">—</span>'; })()}</td><td data-l="CA signé">${caSigne(c.id) ? `<span class="strong" style="color:#16A34A">${eur2(caSigne(c.id))}</span>` : '<span class="muted">—</span>'}</td>
        <td data-l="En attente">${caAttente(c.id) ? `<span class="strong" style="color:#B45309">${eur2(caAttente(c.id))}</span>` : '<span class="muted">—</span>'}</td>
        <td class="t-right" style="white-space:nowrap"><button class="btn sm" title="Créer un devis pour ce client" onclick="event.stopPropagation();quoteModal(null,'${c.id}')">＋ Devis</button> <button class="btn sm" onclick="event.stopPropagation();clientModal('${c.id}')">Modifier</button></td></tr>`; }).join('')}
    </tbody></table>` : `<div class="empty"><h3>Aucun client</h3><p>Ajoutez un client pour pouvoir lui envoyer un devis et le relancer.</p><button class="btn primary" style="margin-top:14px" onclick="clientModal()">Ajouter un client</button></div>`}
  </div>`;
  const cq = $('#client-search');
  if (cq) cq.addEventListener('input', () => { S.cq = cq.value; const v = S.cq; renderPage(); const el = $('#client-search'); if (el) { el.focus(); el.value = v; } });
}

window.copyClientsEmails = copyClientsEmails;
