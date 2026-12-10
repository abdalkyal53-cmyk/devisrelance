
/* ---------- Sequences ---------- */
function drAgenda14() {
  const now = Date.now();
  const key = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const todayK = key(new Date()), tomK = key(new Date(now + 86400000));
  const items = (S.scheduled || []).filter(x => x.send_at && new Date(x.send_at).getTime() >= now && new Date(x.send_at).getTime() <= now + 14 * 86400000).sort((a, b) => String(a.send_at).localeCompare(String(b.send_at)));
  if (!items.length) return `<div class="panel" style="margin-bottom:16px"><div class="panel-head"><h2>Agenda des relances</h2><span class="small muted">14 prochains jours</span></div><div class="empty" style="padding:22px"><h3>Aucune relance programmée</h3><p>Rien à envoyer sur les 14 prochains jours. Ouvrez un devis en cours pour le relancer.</p></div></div>`;
  const days = [];
  items.forEach(x => { const k = key(x.send_at); const last = days[days.length - 1]; if (last && last.k === k) last.rows.push(x); else days.push({ k, rows: [x] }); });
  const todayCount = (days.find(g => g.k === todayK) || { rows: [] }).rows.length;
  return `<div class="panel" style="margin-bottom:16px">
    <div class="panel-head"><h2>Agenda des relances</h2><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><span class="small muted">${items.length} envoi${items.length > 1 ? 's' : ''} sur 14 jours${todayCount ? ' · ' + todayCount + " aujourd'hui" : ''}</span><button class="btn sm" type="button" onclick="drAgendaIcs()" title="Ajouter les relances à votre agenda">Exporter (.ics)</button><button class="btn sm" type="button" onclick="drCopyAgenda14()" title="Copier le planning des relances">Copier</button></div></div>
    <div style="padding:4px 18px 14px">${days.map(g => {
      const d = new Date(g.k + 'T12:00:00');
      const lbl = g.k === todayK ? "Aujourd'hui" : g.k === tomK ? 'Demain' : d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
      const isToday = g.k === todayK;
      return `<div style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #F1F5F9;align-items:flex-start">
        <div style="min-width:92px"><div class="small strong"${isToday ? ' style="color:#B45309"' : ''}>${esc(lbl)}</div><div class="small muted">${g.rows.length} relance${g.rows.length > 1 ? 's' : ''}${(() => { const t = g.rows.reduce((a, x) => { const qq = S.quotes.find(y => y.id === x.quote_id); return a + (qq ? Number(qq.amount_cents) || 0 : 0); }, 0); return t ? ' · ' + eur(t) : ''; })()}</div></div>
        <div style="flex:1;min-width:0;display:grid;gap:6px">${g.rows.map(x => { const q = S.quotes.find(y => y.id === x.quote_id); const hh = new Date(x.send_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return `<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:4px 6px;border-radius:8px;${q ? 'cursor:pointer' : ''}"${q ? ` onclick="openQuote('${q.id}')" title="Ouvrir le devis"` : ''}><span style="min-width:0">${esc(q ? quoteClient(q) : 'Client')}${q ? ` <span class="small muted">· ${esc(q.number)}${q.title ? ' · ' + esc(q.title) : ''}</span>` : ''}</span><span class="small muted" style="white-space:nowrap">${hh} · ${String(x.channel || 'sms').toUpperCase()}${q ? ' · ' + eur2(q.amount_cents) : ''}</span></div>`; }).join('')}</div>
      </div>`;
    }).join('')}</div></div>`;
}

function drIcsEsc(t) { return String(t == null ? '' : t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function drAgendaIcs() {
  const now = Date.now();
  const items = (S.scheduled || []).filter(x => x.send_at && new Date(x.send_at).getTime() >= now && new Date(x.send_at).getTime() <= now + 60 * 86400000).sort((a, b) => String(a.send_at).localeCompare(String(b.send_at)));
  if (!items.length) { toast('Aucune relance programmée à exporter.', true); return; }
  const stamp = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DevisRelance//Relances//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  items.forEach(x => {
    const q = S.quotes.find(y => y.id === x.quote_id);
    const start = stamp(x.send_at);
    const end = stamp(new Date(x.send_at).getTime() + 30 * 60000);
    const who = q ? quoteClient(q) : 'Client';
    const title = 'Relance ' + String(x.channel || 'sms').toUpperCase() + ' - ' + who + (q ? ' (' + q.number + ')' : '');
    const desc = q ? 'Devis ' + q.number + (q.title ? ' - ' + q.title : '') + ' - ' + eur2(q.amount_cents) : 'Relance client';
    lines.push('BEGIN:VEVENT', 'UID:' + x.id + '@devisrelance', 'DTSTAMP:' + stamp(now), 'DTSTART:' + start, 'DTEND:' + end, 'SUMMARY:' + drIcsEsc(title), 'DESCRIPTION:' + drIcsEsc(desc), 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'relances-devisrelance-' + new Date().toISOString().slice(0, 10) + '.ics';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast(items.length + ' relance(s) exportée(s) au format agenda.');
}
function pageSequences() {
  const actSteps = S.steps.filter(s => s.active).map(s => Number(s.delay_days) || 0).sort((a, b) => a - b);
  const seqLine = actSteps.length ? actSteps.length + ' message' + (actSteps.length > 1 ? 's' : '') + ', du J+' + actSteps[0] + ' au J+' + actSteps[actSteps.length - 1] + '. Modifiables à tout moment.' : 'Aucune relance active pour le moment.';
  const vars = ['[Prénom]', '[Nom]', '[Entreprise]', '[Numéro]', '[Montant]', '[Date du devis]', '[Chantier]', '[Signature entreprise]'];
  $('#view').innerHTML = `
  <div class="page-head"><div><h1>Relances automatiques</h1><p>${seqLine}</p></div>
    <button class="btn primary" onclick="stepModal()">＋ Ajouter une étape</button></div>
  <div class="kpi-note" style="margin-bottom:18px">Les relances s'arrêtent automatiquement dès qu'un devis est signé, refusé, expiré, ou dès que le client répond. Les envois respectent vos horaires (${S.settings?.send_from_hour ?? 9}h–${S.settings?.send_to_hour ?? 19}h${S.settings?.skip_weekend ? ', hors week-end' : ''}).</div>
  ${drAgenda14()}
  <div class="panel">
    <div class="panel-head"><h2>Séquence active</h2><span class="small muted">${S.steps.filter(s => s.active).length} étape(s) active(s)</span></div>
    ${S.steps.length ? S.steps.map(st => `
      <div class="seq-item">
        <div class="seq-badge">${st.position}</div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:5px">
            <span class="strong">J+${st.delay_days}</span>
            <span class="tag ${st.channel === 'sms' ? 'attente' : 'interesse'}">${st.channel === 'sms' ? 'SMS' : 'WhatsApp'}</span>
            ${st.active ? '' : '<span class="tag brouillon">Désactivée</span>'}
          </div>
          <div class="small muted" style="line-height:1.5">${esc(st.template)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn sm" type="button" title="Monter cette étape" onclick="drMoveStep('${st.id}',-1)">↑</button>
          <button class="btn sm" type="button" title="Descendre cette étape" onclick="drMoveStep('${st.id}',1)">↓</button>
          <button class="btn sm" onclick="drPreviewStep('${st.id}')">Aperçu</button>
          <button class="btn sm" onclick="stepModal('${st.id}')">Modifier</button>
          <button class="btn sm" onclick="toggleStep('${st.id}')">${st.active ? 'Désactiver' : 'Activer'}</button>
          <button class="btn sm danger" onclick="removeStep('${st.id}')">Supprimer</button>
        </div>
      </div>`).join('') : `<div class="empty"><h3>Aucune étape</h3><p>Ajoutez votre première relance automatique.</p></div>`}
  </div>
  <div class="panel">
    <div class="panel-head"><h2>Variables disponibles</h2></div>
    <div style="padding:16px 18px;display:flex;gap:8px;flex-wrap:wrap">${vars.map(v => `<span class="chip" onclick="navigator.clipboard&&navigator.clipboard.writeText('${v}')">${v}</span>`).join('')}</div>
  </div>`;
}

function drPreviewStep(id) {
  const st = S.steps.find(x => x.id === id);
  if (!st) return;
  const q = S.quotes.filter(x => ['envoye', 'attente', 'relance_programmee', 'interesse'].includes(x.status))[0] || S.quotes[0];
  if (!q) return toast('Ajoutez un devis pour afficher un aperçu.', true);
  const c = S.clients.find(x => x.id === q.client_id) || {};
  const txt = fillTemplate(st.template, q, c, S.company || {});
  modal('Aperçu de la relance J+' + st.delay_days, `<div class="small muted" style="margin-bottom:10px">Exemple avec le devis ${esc(q.number)} — ${esc(quoteClient(q))}</div><div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:14px;white-space:pre-wrap;font-size:13.5px;line-height:1.6">${esc(txt)}</div>`, `<button class="btn primary" onclick="closeModal()">Fermer</button>`);
}

/* ---------- Messages ---------- */
function exportMessagesCsv() {
  const q = String(S.q || '').toLowerCase();
  const stLabel = { programme: 'Programmé', envoye: 'Envoyé', livre: 'Livré', echec: 'Échec', reponse: 'Réponse reçue', non_configure: 'Prestataire non connecté' };
  let list = S.messages.slice();
  if (S.filter !== 'tous') list = list.filter(m => S.filter === 'sms' ? m.channel === 'sms' : S.filter === 'whatsapp' ? m.channel === 'whatsapp' : m.status === S.filter);
  if (q) list = list.filter(m => { const c = S.clients.find(x => x.id === m.client_id); return ((m.body || '') + ' ' + (m.to_number || '') + ' ' + (c ? ((c.first_name || '') + ' ' + (c.last_name || '')) : '')).toLowerCase().includes(q); });
  list = list.slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  const cell = v => { const str = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return /[;"\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str; };
  const rows = [['Client', 'Numéro', 'Canal', 'Devis', 'Message', 'Date', 'Statut']];
  list.forEach(m => {
    const c = S.clients.find(x => x.id === m.client_id);
    const dq = m.quote_id ? S.quotes.find(x => x.id === m.quote_id) : null;
    rows.push([
      c ? (((c.first_name || '') + ' ' + (c.last_name || '')).trim() || c.company || '') : '',
      m.to_number || (c && c.phone) || '',
      String(m.channel || '').toUpperCase(),
      dq ? (dq.number || '') : '',
      m.body || '',
      m.created_at ? dts(m.created_at) : '',
      stLabel[m.status] || m.status || ''
    ]);
  });
  const csv = '\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'messages-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

function drCopyMsg(id) {
  const m = (S.messages || []).find(x => x.id === id);
  if (!m) return;
  const txt = String(m.body || '');
  if (!txt) return toast('Message vide.', true);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => toast('Message copié.')).catch(() => toast('Copie impossible.', true));
  } else {
    toast('Copie non disponible sur ce navigateur.', true);
  }
}

function pageMessages() {
  const q = S.q.toLowerCase();
  let list = S.messages;
  if (S.filter !== 'tous') list = list.filter(m => S.filter === 'sms' ? m.channel === 'sms' : S.filter === 'whatsapp' ? m.channel === 'whatsapp' : S.filter === 'reponses' ? (m.direction === 'in' || m.status === 'reponse') : m.status === S.filter);
  if (q) list = list.filter(m => { const c = S.clients.find(x => x.id === m.client_id); return ((m.body || '') + ' ' + (m.to_number || '') + ' ' + (c ? ((c.first_name || '') + ' ' + (c.last_name || '')) : '')).toLowerCase().includes(q); });
  const stLabel = { programme: 'Programmé', envoye: 'Envoyé', livre: 'Livré', echec: 'Échec', reponse: 'Réponse reçue', non_configure: 'Prestataire non connecté' };
  const msgCount = k => S.messages.filter(m => k === 'tous' ? true : k === 'sms' ? m.channel === 'sms' : k === 'whatsapp' ? m.channel === 'whatsapp' : k === 'reponses' ? (m.direction === 'in' || m.status === 'reponse') : m.status === k).length;
  $('#view').innerHTML = `
  <div class="page-head"><div><h1>Historique des messages</h1><p>${S.messages.length} message(s)${(S.filter !== 'tous' || S.q) ? ' · ' + list.length + ' affiché(s)' : ''}</p></div><div class="row" style="gap:8px;flex-wrap:wrap">${S.messages.length ? `<button class="btn" onclick="exportMessagesCsv()">Exporter en CSV</button>` : ''}</div></div>
  <div class="q-toolbar">
  <div class="filters">${[['tous', 'Tous'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp'], ['reponses', 'Réponses'], ['echec', 'Échecs'], ['programme', 'Programmés']].map(([k, l]) => `<button class="chip ${S.filter === k ? 'on' : ''}" data-filter="${k}">${l}${msgCount(k) ? ' · ' + msgCount(k) : ''}</button>`).join('')}</div>
  <div class="q-search">${I.search}<input id="msg-search" placeholder="Rechercher un message, un numéro, un client" value="${esc(S.q || '')}"/></div>
  </div>
  <div class="panel">
    ${list.length ? `<table class="stack"><thead><tr><th>Client</th><th>Numéro</th><th>Canal</th><th>Message</th><th>Date</th><th>Statut</th><th></th></tr></thead><tbody>
      ${list.map(m => { const c = S.clients.find(x => x.id === m.client_id); const hasQ = m.quote_id && S.quotes.some(x => x.id === m.quote_id); return `<tr style="cursor:pointer" title="${hasQ ? 'Ouvrir le devis' : 'Ouvrir la fiche client'}" onclick="${hasQ ? `openQuote('${m.quote_id}')` : (m.client_id ? `clientDetail('${m.client_id}')` : '')}">
        <td data-l="Client"><span class="strong">${esc(c ? ((c.first_name || '') + ' ' + (c.last_name || '')).trim() : '—')}</span></td>
        <td data-l="Numéro">${esc(m.to_number || (c && c.phone) || '—')}</td>
        <td data-l="Canal"><span class="tag ${m.channel === 'sms' ? 'attente' : 'interesse'}">${m.channel === 'sms' ? 'SMS' : 'WhatsApp'}</span></td>
        <td data-l="Message" style="max-width:420px">${esc((m.body || '').slice(0, 90))}${(m.body || '').length > 90 ? '…' : ''}</td>
        <td data-l="Date">${dts(m.created_at)}</td>
        <td data-l="Statut">${m.status === 'echec' ? `<span class="tag refuse" title="${esc(m.error || '')}">Échec</span>` : `<span class="tag ${m.status === 'envoye' || m.status === 'livre' ? 'signe' : m.status === 'non_configure' ? 'refuse' : 'brouillon'}">${stLabel[m.status] || m.status}</span>`}</td><td data-l="" class="t-right">${(m.status === 'echec' || m.status === 'non_configure') && m.quote_id ? '<button class="btn sm" onclick="event.stopPropagation();drRetryMsg(\'' + m.id + '\')">Renvoyer</button>' : ''}<button class="btn sm" onclick="event.stopPropagation();drCopyMsg('${m.id}')">Copier</button></td></tr>`; }).join('')}
    </tbody></table>` : `<div class="empty"><h3>Aucun message</h3><p>Les SMS et WhatsApp envoyés apparaîtront ici, avec leur statut réel fourni par le prestataire.</p></div>`}
  </div>`;
  $('[data-filter]').forEach(b => b.addEventListener('click', () => { S.filter = b.dataset.filter; renderPage(); }));
  const ms = $('#msg-search');
  if (ms) ms.addEventListener('input', () => { S.q = ms.value; const v = S.q; renderPage(); const el = $('#msg-search'); if (el) { el.focus(); el.value = v; } });
}

/* ---------- Export statistiques ---------- */
function drExportStatsCsv() {
  const rows = [['Mois', 'Devis envoyés', 'Devis signés', 'Taux de signature (%)', 'Montant signé (€)']];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const k = d.toISOString().slice(0, 7);
    const sentN = S.quotes.filter(q => (q.sent_on || q.created_at || '').slice(0, 7) === k).length;
    const sg = S.quotes.filter(q => q.status === 'signe' && (q.signed_at || q.updated_at || '').slice(0, 7) === k);
    const amt = sg.reduce((a, q) => a + Number(q.signed_amount_cents || q.amount_cents || 0), 0);
    rows.push([k, sentN, sg.length, sentN ? Math.round(sg.length / sentN * 100) : 0, (amt / 100).toFixed(2)]);
  }
  const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(';')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'devisrelance-statistiques.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Statistiques exportées.');
}

/* ---------- Stats ---------- */
function pageStats() {
  const s = stats();
  const signedAmount = s.signed.reduce((a, b) => a + Number(b.signed_amount_cents || b.amount_cents || 0), 0);
  const followed = s.q.reduce((a, b) => a + Number(b.amount_cents || 0), 0);
  const relances = S.messages.filter(m => m.direction === 'out').length;
  const PENDING = ['envoye', 'attente', 'relance_programmee', 'interesse'];
  const pendingQuotes = S.quotes.filter(q => PENDING.indexOf(q.status) >= 0);
  const pendingAmount = pendingQuotes.reduce((a, b) => a + Number(b.amount_cents || 0), 0);
  const signedQ = S.quotes.filter(q => q.status === 'signe' && q.sent_on && (q.signed_at || q.updated_at));
  const avgSignDays = signedQ.length ? Math.round(signedQ.reduce((a, q) => a + Math.max(0, (new Date(q.signed_at || q.updated_at) - new Date(q.sent_on)) / 86400000), 0) / signedQ.length) : null;
  const caOf = cid => S.quotes.filter(x => x.client_id === cid && x.status === 'signe').reduce((a, x) => a + Number(x.signed_amount_cents || x.amount_cents || 0), 0);
  const topClients = S.clients.map(c => ({ c: c, ca: caOf(c.id) })).filter(x => x.ca > 0).sort((a, b) => b.ca - a.ca).slice(0, 5);
  const replied = S.quotes.filter(q => S.messages.some(m => m.quote_id === q.id && m.direction === 'in')).length;
  const respRate = s.sent.length ? Math.round(replied / s.sent.length * 100) : 0;
  const repliedQ = S.quotes.filter(q => q.sent_on && S.messages.some(m => m.quote_id === q.id && m.direction === 'in'));
  const avgRespDays = repliedQ.length ? Math.round(repliedQ.reduce((a, q) => { const f = S.messages.filter(m => m.quote_id === q.id && m.direction === 'in').sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)))[0]; return a + Math.max(0, (new Date(f.created_at) - new Date(q.sent_on)) / 86400000); }, 0) / repliedQ.length) : null;
  const max = Math.max(1, ...monthSeries().map(m => Math.max(m.sent, m.signed)));
  const byChan = ['sms', 'whatsapp'].map(ch => ({ ch: ch, out: S.messages.filter(m => m.direction === 'out' && m.channel === ch).length, inb: S.messages.filter(m => m.direction === 'in' && m.channel === ch).length }));
  const chanTotal = byChan.reduce((a, b) => a + b.out, 0);
  const ageBuckets = [['0 à 7 j', 0, 7], ['8 à 14 j', 8, 14], ['15 à 30 j', 15, 30], ['Plus de 30 j', 31, Infinity]].map(([lab, min, max]) => {
    const list = pendingQuotes.filter(q => { if (!q.sent_on) return false; const d = Math.floor((Date.now() - new Date(q.sent_on).getTime()) / 86400000); return d >= min && d <= max; });
    return { lab: lab, n: list.length, amt: list.reduce((a, q) => a + Number(q.amount_cents || 0), 0) };
  });
  const ageMax = Math.max(1, ...ageBuckets.map(b => b.amt));
  const mKeys = []; for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); mKeys.push(d.toISOString().slice(0, 7)); }
  const mRows = mKeys.map(k => {
    const sentN = S.quotes.filter(q => (q.sent_on || q.created_at || '').slice(0, 7) === k).length;
    const sg = S.quotes.filter(q => q.status === 'signe' && (q.signed_at || q.updated_at || '').slice(0, 7) === k);
    const amt = sg.reduce((a, q) => a + Number(q.signed_amount_cents || q.amount_cents || 0), 0);
    const lab = new Date(k + '-01T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const sentAmt = S.quotes.filter(q => (q.sent_on || q.created_at || '').slice(0, 7) === k).reduce((a, q) => a + Number(q.amount_cents || 0), 0);
    return { k, lab, sent: sentN, sentAmt, signed: sg.length, rate: sentN ? Math.round(sg.length / sentN * 100) : 0, amt };
  });
  const mTot = mRows.reduce((a, m) => ({ sent: a.sent + m.sent, signed: a.signed + m.signed, sentAmt: a.sentAmt + m.sentAmt, amt: a.amt + m.amt }), { sent: 0, signed: 0, sentAmt: 0, amt: 0 });
  $('#view').innerHTML = `
  <div class="page-head"><div><h1>Statistiques</h1><p>Ce que vos relances rapportent réellement.</p></div><div class="row" style="gap:8px"><button class="btn" onclick="drExportStatsCsv()">Exporter le détail mensuel</button></div></div>
  <div class="kpi-note" style="margin-bottom:18px">Votre abonnement DevisRelance vous a permis de suivre <strong>${eur(followed)}</strong> de devis et de récupérer <strong>${eur(s.recovered)}</strong> de chantiers signés après relance. L'attribution retenue est stricte : seuls les devis signés ayant reçu au moins une relance envoyée sont comptés comme récupérés.</div>
  <div class="stats">
    <div class="stat"><div class="lbl">${I.quote} Devis envoyés</div><div class="val">${s.sent.length}</div></div>
    <div class="stat"><div class="lbl">${I.send} Relances effectuées</div><div class="val">${relances}</div></div>
    <div class="stat"><div class="lbl">${I.check} Taux de transformation</div><div class="val">${s.conv} %</div></div>
    <div class="stat"><div class="lbl">${I.chart} Montant signé</div><div class="val">${eur(signedAmount)}</div>${s.signed.length ? `<div class="small muted" style="margin-top:2px">${eur(Math.round(signedAmount / s.signed.length))} en moyenne par devis signé</div>` : ''}</div>
  </div>
  <div class="panel">
    <div class="panel-head"><h2>Devis envoyés et signés</h2><div class="row" style="gap:14px;align-items:center;flex-wrap:wrap"><span class="small muted" style="display:inline-flex;align-items:center;gap:6px"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:linear-gradient(180deg,#FF7A66,#F0473A)"></i>Envoyés</span><span class="small muted" style="display:inline-flex;align-items:center;gap:6px"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(255,255,255,.32)"></i>Signés</span><span class="small muted">6 derniers mois</span></div></div>
    <div class="bar-chart" style="height:220px">
      ${monthSeries().map(m => `<div class="bar-wrap"><div style="display:flex;gap:4px;align-items:flex-end;height:100%;width:100%;justify-content:center">
        <div class="bar" style="height:${Math.round(m.sent / max * 100)}%"></div>
        <div class="bar alt" style="height:${Math.round(m.signed / max * 100)}%"></div></div>
        <span class="bar-lab">${m.lab}</span></div>`).join('')}
    </div>
  </div>
  <div class="panel">
    <div class="panel-head"><h2>Détail mensuel</h2><span class="small muted">devis envoyés, signés et montants</span></div>
    <table><thead><tr><th>Mois</th><th class="t-right">Envoyés</th><th class="t-right">Signés</th><th class="t-right">Taux</th><th class="t-right">Montant envoyé</th><th class="t-right">Montant signé</th></tr></thead><tbody>
      ${mRows.map(m => `<tr><td>${esc(m.lab)}</td><td class="t-right">${m.sent}</td><td class="t-right">${m.signed}</td><td class="t-right">${m.sent ? m.rate + ' %' : '—'}</td><td class="t-right">${m.sentAmt ? eur(m.sentAmt) : '—'}</td><td class="t-right strong" style="color:${m.amt ? '#16A34A' : 'inherit'}">${m.amt ? eur(m.amt) : '—'}</td></tr>`).join('')}
    </tbody>
    <tfoot><tr style="border-top:2px solid rgba(0,0,0,0.18);background:rgba(0,0,0,0.03)"><td class="strong">Total 6 mois</td><td class="t-right strong">${mTot.sent}</td><td class="t-right strong">${mTot.signed}</td><td class="t-right strong">${mTot.sent ? Math.round(mTot.signed / mTot.sent * 100) + ' %' : '—'}</td><td class="t-right strong">${mTot.sentAmt ? eur(mTot.sentAmt) : '—'}</td><td class="t-right strong" style="color:${mTot.amt ? '#16A34A' : 'inherit'}">${mTot.amt ? eur(mTot.amt) : '—'}</td></tr></tfoot>
    </table>
    <p class="small muted" style="margin:12px 0 0">Mois en cours inclus. Les montants signés utilisent le montant signé du devis, sinon son montant initial.</p>
  </div>
  <div class="panel">
    <div class="panel-head"><h2>Encours par ancienneté</h2><span class="small muted">devis sans réponse, selon la date d'envoi</span></div>
    <table><tbody>
      ${ageBuckets.map(b => `<tr><td>${b.lab}</td><td class="t-right">${b.n}</td><td class="t-right strong">${b.amt ? eur2(b.amt) + ' <span class="small muted">· ' + Math.round(b.amt / Math.max(1, pendingAmount) * 100) + ' %</span>' : '—'}</td><td style="width:34%"><div style="height:8px;border-radius:99px;background:#EEF2F7;overflow:hidden"><div style="height:100%;width:${Math.round(b.amt / ageMax * 100)}%;background:${b.lab === 'Plus de 30 j' ? '#DC2626' : '#3B82F6'}"></div></div></td></tr>`).join('')}
    </tbody></table>
    <p class="small muted" style="margin:12px 0 0">Total en attente : <strong>${eur(pendingAmount)}</strong> sur ${pendingQuotes.length} devis. Les devis sans date d'envoi ne sont pas comptés dans les tranches.</p>
  </div>
  ${chanTotal ? `<div class="panel"><div class="panel-head"><h2>Relances par canal</h2><span class="small muted">${chanTotal} relance(s) envoyée(s)</span></div><table><tbody>${byChan.map(x => `<tr><td><span class="tag ${x.ch === 'sms' ? 'attente' : 'interesse'}">${x.ch === 'sms' ? 'SMS' : 'WhatsApp'}</span></td><td class="t-right strong">${x.out}</td><td class="t-right small muted">${x.inb} réponse(s)</td><td style="width:36%"><div style="height:8px;border-radius:99px;background:#EEF2F7;overflow:hidden"><div style="height:100%;width:${Math.round(x.out / chanTotal * 100)}%;background:${x.ch === 'sms' ? '#3B82F6' : '#16A34A'}"></div></div></td></tr>`).join('')}</tbody></table><p class="small muted" style="margin:12px 0 0">Part des relances envoyées par canal, sur tout l'historique. Les réponses reçues sont celles enregistrées pour le même canal.</p></div>` : ''}
  ${topClients.length ? `<div class="panel"><div class="panel-head"><h2>Meilleurs clients</h2><span class="small muted">CA signé</span></div><table><tbody>${topClients.map(x => `<tr onclick="clientDetail('${x.c.id}')" style="cursor:pointer"><td><span class="strong">${esc(((x.c.first_name || '') + ' ' + (x.c.last_name || '')).trim() || x.c.company || 'Client')}</span>${x.c.company && (x.c.first_name || x.c.last_name) ? ` <span class="small muted">${esc(x.c.company)}</span>` : ''}</td><td class="t-right strong" style="color:#16A34A">${eur2(x.ca)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <div class="panel">
    <div class="panel-head"><h2>Détail par statut</h2></div>
    <table><tbody>
      ${Object.keys(STATUS_LABEL).map(k => { const n = S.quotes.filter(q => q.status === k).length; return n ? `<tr><td>${STATUS_LABEL[k]}</td><td class="t-right strong">${n}</td></tr>` : ''; }).join('')}
    </tbody></table>
    <p class="small muted" style="margin:12px 0 0">Montant en attente de réponse : <strong>${eur(pendingAmount)}</strong> · ${pendingQuotes.length} devis</p>
    <p class="small muted" style="margin:6px 0 0">Taux de réponse : <strong>${respRate} %</strong> · ${replied} devis sur ${s.sent.length} ont reçu une réponse</p>
    <p class="small muted" style="margin:6px 0 0">Délai moyen de réponse client : <strong>${avgRespDays === null ? '—' : avgRespDays + ' jour(s)'}</strong>${repliedQ.length ? ' · ' + repliedQ.length + ' devis avec réponse datée' : ''}</p>
    <p class="small muted" style="margin:6px 0 0">Délai moyen de signature : <strong>${avgSignDays === null ? '—' : avgSignDays + ' jour(s)'}</strong></p>
    <p class="small muted" style="margin:6px 0 0">Panier moyen signé : <strong>${s.signed.length ? eur2(Math.round(signedAmount / s.signed.length)) : '—'}</strong>${s.signed.length ? ' · ' + s.signed.length + ' devis signé(s)' : ''}</p>
    <p class="small muted" style="margin:6px 0 0">${(() => { const decided = S.quotes.filter(q => q.status === 'signe' || q.status === 'refuse').length; const w = S.quotes.filter(q => q.status === 'signe').length; return 'Taux d’acceptation : <strong>' + (decided ? Math.round(w / decided * 100) + ' %' : '—') + '</strong>' + (decided ? ' · ' + w + ' signé(s) sur ' + decided + ' décision(s)' : ' · aucune décision enregistrée'); })()}</p>
  </div>`;
}

/* ---------- Style des boutons flottants ---------- */
function fbStyle() { try { return [1, 2, 3].includes(Number(localStorage.getItem('dr_fb'))) ? Number(localStorage.getItem('dr_fb')) : 1; } catch (e) { return 1; } }
function applyFbStyle(n) { n = [1, 2, 3].includes(Number(n)) ? Number(n) : 1; try { localStorage.setItem('dr_fb', String(n)); } catch (e) { } document.documentElement.setAttribute('data-fb', String(n)); }

/* ---------- Settings ---------- */
function exportBackupJson() {
  const data = {
    app: 'DevisRelance',
    exported_at: new Date().toISOString(),
    company: S.company || null,
    settings: S.settings || null,
    clients: S.clients || [],
    quotes: S.quotes || [],
    steps: S.steps || [],
    messages: S.messages || []
  };
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'devisrelance-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('Sauvegarde téléchargée.');
  } catch (e) { toast('Sauvegarde impossible sur cet appareil.', true); }
}

function pageSettings(tab) {
  tab = tab || 'profil';
  const m = S.session.user.user_metadata || {};
  const co = S.company || {};
  const st = S.settings || {};
  const tabs = [['profil', 'Profil'], ['entreprise', 'Entreprise'], ['connex', 'Connexions'], ['auto', 'Automatisations'], ['notif', 'Notifications'], ['affichage', 'Affichage'], ['integr', 'Intégrations']];
  const body = {
    profil: `<form id="f-profil"><div class="row2"><div class="field"><label>Prénom</label><input name="first_name" value="${esc(m.first_name || '')}"/></div><div class="field"><label>Nom</label><input name="last_name" value="${esc(m.last_name || '')}"/></div></div>
      <div class="field"><label>E-mail</label><input value="${esc(S.session.user.email)}" disabled/></div>
      <div class="field"><label>Téléphone</label><input name="phone" value="${esc(m.phone || '')}"/></div>
      <button class="btn primary">Enregistrer</button></form>`,
    entreprise: `<form id="f-company"><div class="row2"><div class="field"><label>Nom de l'entreprise</label><input name="name" value="${esc(co.name || '')}" required/></div>
      <div class="field"><label>SIRET</label><input name="siret" value="${esc(co.siret || '')}" placeholder="14 chiffres"/></div></div>
      <div class="field"><label>Adresse</label><input name="address" value="${esc(co.address || '')}"/></div>
      <div class="row2"><div class="field"><label>Téléphone</label><input name="phone" value="${esc(co.phone || '')}"/></div><div class="field"><label>E-mail</label><input name="email" value="${esc(co.email || '')}"/></div></div>
      <div class="row2"><div class="field"><label>Site ou lien de l'entreprise</label><input name="website" value="${esc(co.website || '')}" placeholder="www.mon-entreprise.fr"/></div><div class="field"><label>WhatsApp</label><input name="whatsapp" value="${esc(co.whatsapp || '')}" placeholder="06 12 34 56 78"/></div></div>
      <div class="field"><label>Description (facultatif)</label><textarea name="description" rows="2" placeholder="Ce que vous faites, en une phrase.">${esc(co.description || '')}</textarea></div>
      <div class="field"><label>Logo de l'entreprise</label>
        <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
          <div style="width:78px;height:78px;border:1px solid #E2E8F0;border-radius:12px;background:#fff;display:grid;place-items:center;overflow:hidden">
            ${co.logo_url ? `<img src="${esc(co.logo_url)}" style="max-width:100%;max-height:100%"/>` : '<span class="small muted">Aucun</span>'}
          </div>
          <div>
            <input type="file" id="logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" style="max-width:220px"/>
            ${co.logo_url ? '<div style="margin-top:8px"><button type="button" class="btn" onclick="drLogoRemove()">Retirer le logo</button></div>' : ''}
            <p class="small muted" style="margin:6px 0 0">PNG ou JPG, 2 Mo maximum. Il apparaît en haut de chaque devis.</p>
          </div>
        </div>
      </div>
      <div class="field"><label>Signature des messages</label><textarea name="signature" placeholder="Benali Rénovation — 06 12 34 56 78">${esc(co.signature || '')}</textarea></div>
      <button class="btn primary">Enregistrer</button></form>`,
    connex: `<form id="f-connex">
      <p class="small muted" style="margin:0 0 18px">Reliez vos canaux une seule fois : les relances partiront de votre WhatsApp, de votre numéro ou de votre adresse, selon ce que le client a laissé.</p>
      <div class="connex-grid">
        <div class="connex-card ${co.whatsapp && st.whatsapp_enabled !== false ? 'on' : ''}">
          <div class="connex-head"><span class="connex-ico">WA</span><div><strong>WhatsApp</strong><span>${co.whatsapp && st.whatsapp_enabled !== false ? 'Connecté' : 'Non connecté'}</span></div></div>
          <div class="field"><label>Numéro WhatsApp</label><input name="whatsapp" value="${esc(co.whatsapp || co.phone || '')}" placeholder="06 12 34 56 78"/></div>
          <label class="switch"><input type="checkbox" name="whatsapp_enabled" ${st.whatsapp_enabled !== false ? 'checked' : ''}/> Recevoir et envoyer les relances sur WhatsApp</label>
        </div>
        <div class="connex-card ${co.phone && st.sms_enabled !== false ? 'on' : ''}">
          <div class="connex-head"><span class="connex-ico sms">SMS</span><div><strong>Téléphone</strong><span>${co.phone ? 'Numéro enregistré' : 'Aucun numéro'}</span></div></div>
          <div class="field"><label>Numéro de téléphone</label><input name="phone" value="${esc(co.phone || '')}" placeholder="06 12 34 56 78"/></div>
          <label class="switch"><input type="checkbox" name="sms_enabled" ${st.sms_enabled !== false ? 'checked' : ''}/> Autoriser les relances par SMS</label>
        </div>
        <div class="connex-card ${co.email ? 'on' : ''}">
          <div class="connex-head"><span class="connex-ico mail">@</span><div><strong>E-mail</strong><span>${co.email ? esc(co.email) : 'Non renseigné'}</span></div></div>
          <div class="field"><label>Adresse e-mail de l'entreprise</label><input name="email" value="${esc(co.email || '')}" placeholder="contact@mon-entreprise.fr"/></div>
          <label class="switch"><input type="checkbox" name="notify_email" ${st.notify_email !== false ? 'checked' : ''}/> Recevoir les alertes par e-mail</label>
        </div>
      </div>
      <button class="btn primary" style="margin-top:6px">Enregistrer mes connexions</button>
      <p class="small muted" style="margin-top:12px">Les envois réels nécessitent l'activation du fournisseur (Twilio / Meta) côté serveur. Vos coordonnées restent privées et ne sont jamais partagées.</p></form>`,
    auto: `<form id="f-auto">
      <div class="field"><label><input type="checkbox" name="autopilot" ${st.autopilot !== false ? 'checked' : ''}/> Activer les relances automatiques</label></div>
      <div class="field"><label><input type="checkbox" name="sms_enabled" ${st.sms_enabled !== false ? 'checked' : ''}/> Canal SMS</label></div>
      <div class="field"><label><input type="checkbox" name="whatsapp_enabled" ${st.whatsapp_enabled !== false ? 'checked' : ''}/> Canal WhatsApp</label></div>
      <div class="row2"><div class="field"><label>Heure d'envoi — début</label><input type="number" min="0" max="23" name="send_from_hour" value="${st.send_from_hour ?? 9}"/></div>
      <div class="field"><label>Heure d'envoi — fin</label><input type="number" min="0" max="23" name="send_to_hour" value="${st.send_to_hour ?? 19}"/></div></div>
      <div class="field"><label><input type="checkbox" name="skip_weekend" ${st.skip_weekend !== false ? 'checked' : ''}/> Ne pas envoyer le samedi et le dimanche</label></div>
      <button class="btn primary">Enregistrer</button></form>`,
    notif: `<form id="f-notif">
      ${[['notify_email', 'Notifications par e-mail'], ['notify_reply', 'Réponses des clients'], ['notify_signed', 'Alertes de signature'], ['notify_failure', "Échecs d'envoi"]].map(([k, l]) => `<div class="field"><label><input type="checkbox" name="${k}" ${st[k] !== false ? 'checked' : ''}/> ${l}</label></div>`).join('')}
      <button class="btn primary">Enregistrer</button></form>`,
    affichage: `<p class="small muted" style="margin:0 0 16px">Choisissez le style des boutons flottants : la barre du bas et le bouton « + ». Le choix est conservé sur cet appareil.</p>
      <div class="fb-picker">
        ${[[1, 'Pilule en verre', 'Une barre flottante en verre, l\'onglet actif passe en corail.'],
           [2, 'Pastilles séparées', 'Chaque onglet devient une pastille flottante ; l\'actif se soulève.'],
           [3, 'Contour noir', 'Barre noire nette au contour appuyé, onglet actif plein.']]
          .map(([n, t, d]) => `<button type="button" class="fb-tile ${fbStyle() === n ? 'on' : ''}" data-fb="${n}">
            <span class="fb-prev fb-prev-${n}"><i></i><i></i><i></i><i></i><i></i></span>
            <strong>${t}</strong><span>${d}</span></button>`).join('')}
      </div>`,
    integr: `<div class="panel" style="box-shadow:none;margin:0"><div class="panel-head"><h2>Fournisseur SMS — Twilio</h2><span class="tag ${'brouillon'}">À connecter</span></div>
      <div style="padding:16px 18px" class="small muted">Renseignez les variables d'environnement TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN et TWILIO_FROM_NUMBER sur le serveur. Aucun message n'est envoyé tant que ces clés ne sont pas en place.</div></div>
      <div class="panel" style="box-shadow:none;margin:16px 0"><div class="panel-head"><h2>WhatsApp Business Cloud API</h2><span class="tag brouillon">À connecter</span></div>
      <div style="padding:16px 18px" class="small muted">Variables WHATSAPP_TOKEN et WHATSAPP_PHONE_ID. Les modèles de messages doivent être validés par Meta avant tout envoi hors fenêtre de 24 h.</div></div>
      <div class="panel" style="box-shadow:none;margin:0"><div class="panel-head"><h2>Stripe Billing</h2><span class="tag ${S.sub && S.sub.status === 'active' ? 'signe' : 'brouillon'}">${S.sub && S.sub.status === 'active' ? 'Actif' : 'À connecter'}</span></div>
      <div style="padding:16px 18px" class="small muted">Clés STRIPE_SECRET_KEY et STRIPE_WEBHOOK_SECRET côté serveur, offre unique à 39 €/mois.</div></div>`
  }[tab];

  $('#view').innerHTML = `
  <div class="page-head"><div><h1>Paramètres</h1><p>Compte, entreprise, automatisations et intégrations.</p></div></div>
  <div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
  <div class="panel"><div style="padding:20px">${body}</div></div>
  <div class="panel" style="margin-top:16px"><div class="panel-head"><h2>Compte</h2></div>
    <div style="padding:16px 18px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div class="small muted">Connecté en tant que ${esc(S.session.user.email || '')}<br/><span style="font-size:12px">Sauvegarde : un fichier JSON avec l'entreprise, les clients, les devis et les relances.</span></div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" onclick="exportBackupJson()">Télécharger ma sauvegarde</button><button class="btn danger" onclick="drLogoutNow()">Se déconnecter</button></div>
    </div>
  </div>`;
  $$('[data-tab]').forEach(b => b.addEventListener('click', () => pageSettings(b.dataset.tab)));
  $$('.fb-tile').forEach(b => b.addEventListener('click', () => { applyFbStyle(b.dataset.fb); pageSettings('affichage'); toast('Style de boutons appliqué.'); }));
  bindSettingsForms(tab);
}

/* ---------- Billing ---------- */
function pageBilling() {
  const sub = S.sub || { status: 'trialing' };
  const active = sub.status === 'active';
  const trialLeft = sub.trial_end ? Math.max(0, Math.ceil((new Date(sub.trial_end) - new Date()) / 86400000)) : 0;
  $('#view').innerHTML = `
  <div class="page-head"><div><h1>Mon abonnement</h1><p>Offre unique, sans engagement.</p></div></div>
  <div class="split">
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
        <div><span class="pill">DevisRelance Pro</span><div class="price" style="margin:12px 0 2px">39 € <span style="font-size:15px;color:#64748B;font-weight:500">/ mois</span></div></div>
        <span class="tag ${active ? 'signe' : sub.status === 'past_due' ? 'refuse' : 'attente'}">${active ? 'Actif' : sub.status === 'past_due' ? 'Paiement en échec' : sub.status === 'canceled' ? 'Résilié' : 'Essai gratuit'}</span>
      </div>
      <p class="small muted" style="margin:14px 0">${active ? `Prochaine échéance le ${dt(sub.current_period_end)}.` : trialLeft ? `Il vous reste ${trialLeft} jour(s) d'essai.` : 'Votre essai est terminé.'}</p>
      <ul style="list-style:none;padding:0;margin:0 0 18px;display:grid;gap:8px;font-size:13.5px">
        <li>✓ Devis et clients illimités</li><li>✓ Relances SMS et WhatsApp</li><li>✓ Messages personnalisables</li><li>✓ Statistiques et historique</li>
      </ul>
      ${active
        ? `<button class="btn" onclick="billingPortal()">Gérer mon abonnement</button>`
        : `<button class="btn primary" onclick="billingCheckout()">Activer mon abonnement — 39 €/mois</button>`}
      <p class="small muted" style="margin-top:12px">Paiement sécurisé par Stripe. Factures téléchargeables depuis le portail client.</p>
    </div>
    <div class="panel"><div class="panel-head"><h2>Factures</h2></div>
      <div class="empty"><p>${active ? 'Vos factures apparaîtront ici dès le premier paiement.' : "Aucune facture pour l'instant."}</p></div>
    </div>
  </div>`;
}


/* Deconnexion depuis les Reglages */
async function drLogoutNow() {
  if (!confirm('Se déconnecter de DevisRelance ?')) return;
  try { await sb.auth.signOut(); } catch (e) {}
  location.hash = '#/login';
  location.reload();
}
window.drLogoutNow = drLogoutNow;
