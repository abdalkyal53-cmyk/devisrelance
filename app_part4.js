
/* ---------- Router ---------- */
function renderPage() {
  const map = { dashboard: pageDashboard, quotes: pageQuotes, clients: pageClients, sequences: pageSequences, messages: pageMessages, stats: pageStats, billing: pageBilling, admin: pageAdmin };
  if (S.page === 'settings') return pageSettings(S.settingsTab);
  (map[S.page] || pageDashboard)();
}
function route() {
  const h = (location.hash || '#/dashboard').replace('#/', '');
  if (['login', 'signup', 'reset'].includes(h)) { authScreen(h === 'reset' ? 'login' : h); if (h === 'reset') resetScreen(); return; }
  if (!S.session) { authScreen('login'); return; }
  S.page = ['dashboard', 'quotes', 'clients', 'sequences', 'messages', 'stats', 'settings', 'billing', 'admin'].includes(h) ? h : 'dashboard';
  if (S.page === 'settings') S.settingsTab = S.settingsTab || 'profil';
  shell();
}

/* ---------- Templates ---------- */
function fillTemplate(tpl, quote, client, company) {
  if (!quote) return tpl;
  const c = client || S.clients.find(x => x.id === quote.client_id) || {};
  const co = company || S.company || {};
  return String(tpl)
    .replace(/\[Prénom\]/g, c.first_name || '')
    .replace(/\[Nom\]/g, c.last_name || '')
    .replace(/\[Entreprise\]/g, c.company || c.first_name || '')
    .replace(/\[Numéro\]/g, quote.number || '')
    .replace(/\[Montant\]/g, eur2(quote.amount_cents))
    .replace(/\[Date du devis\]/g, quote.sent_on ? dt(quote.sent_on) : '')
    .replace(/\[Chantier\]/g, quote.title || '')
    .replace(/\[Signature entreprise\]/g, (S.settings && S.settings.signature) || co.signature || co.name || '');
}

/* ---------- Modals ---------- */
function modal(title, body, foot) {
  $('#modal-root').innerHTML = `<div class="overlay" id="ov"><div class="modal">
    <div class="modal-head"><h2>${title}</h2><button class="icon-btn" onclick="closeModal()">${I.x}</button></div>
    <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div></div>`;
  $('#ov').addEventListener('click', (e) => { if (e.target.id === 'ov') closeModal(); });
  return $('#modal-root');
}
function closeModal() { $('#modal-root').innerHTML = ''; }

function drQuoteNumberTaken(num, exceptId) {
  const n = String(num || '').trim().toLowerCase();
  if (!n) return false;
  return S.quotes.some(x => x.id !== exceptId && String(x.number || '').trim().toLowerCase() === n);
}

function drNextQuoteNumber() {
  let i = 1000 + S.quotes.length + 1;
  let num = 'D-' + i;
  let guard = 0;
  while (drQuoteNumberTaken(num) && guard < 900) { i++; num = 'D-' + i; guard++; }
  return num;
}


/* ---------- Modèles de devis ---------- */
function drModelsKey() { return 'dr_models_' + ((S.company && S.company.id) || 'na'); }
function drModels() { try { const a = JSON.parse(localStorage.getItem(drModelsKey()) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function drSaveModels(list) { try { localStorage.setItem(drModelsKey(), JSON.stringify(list)); } catch (e) { } }

function quoteModal(id, presetClientId) {
  const q = id ? S.quotes.find(x => x.id === id) : null;
  const num = q ? q.number : drNextQuoteNumber();
  modal(q ? 'Modifier le devis' : 'Nouveau devis', `
    <form id="f-quote">
      <div class="row2">
        <div class="field"><label>Client</label><select name="client_id" required>${S.clients.map(c => `<option value="${c.id}" ${(q && q.client_id === c.id) || (!q && presetClientId === c.id) ? 'selected' : ''}>${esc(((c.first_name || '') + ' ' + (c.last_name || '')).trim())}${c.company ? ' — ' + esc(c.company) : ''}</option>`).join('')}</select><button class="btn sm" type="button" style="margin-top:6px" onclick="drQuickClient(this)">＋ Nouveau client</button>
          ${S.clients.length ? '' : '<div class="small" style="color:#B45309;margin-top:4px">Aucun client : créez-en un juste au-dessus.</div>'}</div>
        <div class="field"><label>Numéro du devis</label><input name="number" value="${esc(num)}" required/></div>
      </div>
      <div class="field"><label>Chantier / objet</label><input name="title" value="${esc(q ? q.title || '' : '')}" placeholder="Rénovation salle de bain"/></div>
      <div class="row2">
        <div class="field"><label>Montant (€)</label><input type="number" step="0.01" min="0" name="amount" value="${q ? (q.amount_cents / 100) : ''}" required/></div>
        <div class="field"><label>Date d'envoi</label><input type="date" name="sent_on" value="${q && q.sent_on ? q.sent_on : today()}"/></div>
      </div>
      <div class="row2">
        <div class="field"><label>Valable jusqu'au</label><input type="date" name="valid_until" value="${q && q.valid_until ? q.valid_until : addDays(30)}"/></div>
        <div class="field"><label>Lien du PDF</label><input name="pdf_url" value="${esc(q ? q.pdf_url || '' : '')}" placeholder="https://…"/></div>
      </div>
      <div class="field"><label>Description</label><textarea name="description" placeholder="Travaux prévus, détails utiles…">${esc(q ? q.description || '' : '')}</textarea></div>
      ${q ? '' : `<div class="field"><label><input type="checkbox" name="autopilot" checked/> Programmer automatiquement les relances</label></div>`}
    </form>`,
    `<button class="btn" onclick="closeModal()">Annuler</button>
     ${q ? '' : '<button class="btn" id="save-model" title="Réutiliser ces informations pour un prochain devis">Enregistrer comme modèle</button>'}
     <button class="btn primary" id="save-quote">${q ? 'Enregistrer' : 'Créer le devis'}</button>`);

  if (!q) {
    const models = drModels();
    const form = $('#f-quote');
    if (form) {
      const bar = document.createElement('div');
      bar.className = 'field';
      bar.innerHTML = '<label>Partir d\'un modèle' + (models.length ? ' <button type="button" class="linkbtn" id="q-model-del" style="display:none">supprimer ce modèle</button>' : '') + '</label><select id="q-model"><option value="">— Aucun modèle —</option>' + models.map(function (m) { return '<option value="' + m.id + '">' + esc(m.name) + '</option>'; }).join('') + '</select>';
      form.insertBefore(bar, form.firstChild);
      const sel = $('#q-model');
      const delBtn = $('#q-model-del');
      if (sel) sel.addEventListener('change', function () {
        const m = models.filter(function (x) { return x.id === sel.value; })[0];
        if (delBtn) delBtn.style.display = m ? 'inline' : 'none';
        if (!m) return;
        const tI = form.querySelector('[name=title]');
        const dI = form.querySelector('[name=description]');
        const aI = form.querySelector('[name=amount]');
        if (tI) tI.value = m.title || '';
        if (dI) dI.value = m.description || '';
        if (aI && m.amount_cents) aI.value = (Number(m.amount_cents) / 100);
      });
      if (delBtn) delBtn.addEventListener('click', function () {
        const m = models.filter(function (x) { return x.id === sel.value; })[0];
        if (!m) return;
        drSaveModels(models.filter(function (x) { return x.id !== m.id; }));
        toast('Modèle « ' + m.name + ' » supprimé.');
        closeModal();
        quoteModal(id, presetClientId);
      });
    }
    const sm = $('#save-model');
    if (sm) sm.addEventListener('click', function () {
      const tI = form.querySelector('[name=title]');
      const dI = form.querySelector('[name=description]');
      const aI = form.querySelector('[name=amount]');
      const title = tI ? tI.value.trim() : '';
      const desc = dI ? dI.value.trim() : '';
      const amount = aI ? Math.round(Number(aI.value || 0) * 100) : 0;
      if (!title && !desc) return toast('Renseignez un chantier ou une description avant d\'enregistrer un modèle.', true);
      modal('Nouveau modèle', '<div class="field"><label>Nom du modèle</label><input id="m-name" placeholder="Ex. Rénovation salle de bain T3" value="' + esc(title || '') + '"/></div><p class="small muted" style="margin:0">Le modèle reprend le chantier, la description et le montant. Le client et le numéro restent propres à chaque devis.</p>', '<button class="btn" onclick="closeModal()">Annuler</button><button class="btn primary" id="m-save">Enregistrer</button>');
      const nm = $('#m-name');
      if (nm) nm.focus();
      $('#m-save').addEventListener('click', function () {
        const name = (($('#m-name') && $('#m-name').value) || '').trim();
        if (!name) return toast('Donnez un nom au modèle.', true);
        const list = drModels();
        list.push({ id: 'm' + Date.now().toString(36), name: name, title: title, description: desc, amount_cents: amount, created_at: new Date().toISOString() });
        drSaveModels(list);
        closeModal();
        toast('Modèle « ' + name + ' » enregistré.');
        quoteModal(id, presetClientId);
      });
    });
  }
  $('#save-quote').addEventListener('click', async () => {
    const f = new FormData($('#f-quote'));
    if (!f.get('client_id')) return toast('Créez d\'abord un client.', true);
    const payload = {
      company_id: S.company.id,
      client_id: f.get('client_id'),
      number: f.get('number').trim(),
      title: f.get('title') || null,
      description: f.get('description') || null,
      amount_cents: Math.round(Number(f.get('amount') || 0) * 100),
      sent_on: f.get('sent_on') || null,
      valid_until: f.get('valid_until') || null,
      pdf_url: f.get('pdf_url') || null
    };
    if (!payload.number) return toast('Indiquez un numéro de devis.', true);
    if (drQuoteNumberTaken(payload.number, id || null)) return toast('Le numéro ' + payload.number + ' est déjà utilisé par un autre devis. Choisissez un numéro différent.', true);
    let qid = id;
    if (id) {
      const { error } = await sb.from('dr_quotes').update(payload).eq('id', id);
      if (error) return toast(error.message, true);
    } else {
      payload.status = f.get('autopilot') ? 'envoye' : 'brouillon';
      const { data, error } = await sb.from('dr_quotes').insert(payload).select().single();
      if (error) return toast(error.message, true);
      qid = data.id;
    }
    if (!id && f.get('autopilot')) {
      const { error } = await sb.rpc('dr_schedule_quote', { p_quote: qid });
      if (error) toast('Devis créé, mais relances non programmées : ' + error.message, true);
      else toast('Devis créé, 4 relances programmées.');
    } else toast('Devis enregistré.');
    closeModal(); await loadContext(); renderPage();
  });
}

function clientModal(id) {
  const c = id ? S.clients.find(x => x.id === id) : null;
  modal(c ? 'Modifier le client' : 'Nouveau client', `
    <form id="f-client">
      <div class="row2"><div class="field"><label>Prénom</label><input name="first_name" value="${esc(c ? c.first_name || '' : '')}" required/></div>
      <div class="field"><label>Nom</label><input name="last_name" value="${esc(c ? c.last_name || '' : '')}"/></div></div>
      <div class="field"><label>Entreprise</label><input name="company" value="${esc(c ? c.company || '' : '')}"/></div>
      <div class="row2"><div class="field"><label>Téléphone</label><input name="phone" value="${esc(c ? c.phone || '' : '')}" placeholder="06 12 34 56 78" required/></div>
      <div class="field"><label>E-mail</label><input type="email" name="email" value="${esc(c ? c.email || '' : '')}"/></div></div>
      <div class="field"><label>Adresse</label><input name="address" value="${esc(c ? c.address || '' : '')}"/></div>
      <div class="field"><label>Préférence de communication</label><select name="channel">
        <option value="sms" ${c && c.channel === 'sms' ? 'selected' : ''}>SMS</option>
        <option value="whatsapp" ${c && c.channel === 'whatsapp' ? 'selected' : ''}>WhatsApp</option>
        <option value="email" ${c && c.channel === 'email' ? 'selected' : ''}>E-mail</option></select></div>
      <div class="field"><label>Notes internes</label><textarea name="notes">${esc(c ? c.notes || '' : '')}</textarea></div>
    </form>`,
    `<button class="btn" onclick="closeModal()">Annuler</button><button class="btn primary" id="save-client">${c ? 'Enregistrer' : 'Créer le client'}</button>`);
  $('#save-client').addEventListener('click', async () => {
    const f = new FormData($('#f-client'));
    const payload = { company_id: S.company.id, first_name: f.get('first_name').trim(), last_name: f.get('last_name') || null, company: f.get('company') || null, phone: f.get('phone').trim(), email: f.get('email') || null, address: f.get('address') || null, channel: f.get('channel'), notes: f.get('notes') || null };
    const telNorm = String(payload.phone || '').replace(/[^0-9]/g, '');
    if (!id && telNorm) {
      const dup = (S.clients || []).find(c => String(c.phone || '').replace(/[^0-9]/g, '') === telNorm);
      if (dup && !confirm('Un client utilise déjà ce numéro : ' + (((dup.first_name || '') + ' ' + (dup.last_name || '')).trim() || dup.company || 'sans nom') + '. Créer quand même ?')) return;
    }
    const res = id ? await sb.from('dr_clients').update(payload).eq('id', id) : await sb.from('dr_clients').insert(payload);
    if (res.error) return toast(res.error.message, true);
    toast(id ? 'Client mis à jour.' : 'Client créé.'); closeModal(); await loadContext(); renderPage();
  });
}

function drImportClients() {
  modal('Importer des clients', '<p class="small muted" style="margin-top:0">Un client par ligne : nom ; téléphone ; e-mail ; entreprise (facultatif).</p><textarea id="imp-clients" rows="8" placeholder="Jean Dupont;06 12 34 56 78;jean@exemple.fr&#10;SARL Toiture Martin;07 98 76 54 32;;Toiture Martin" style="width:100%;font-family:inherit"></textarea>', '<button class="btn" onclick="closeModal()">Annuler</button><button class="btn primary" id="imp-go">Importer</button>');
  document.getElementById('imp-go').addEventListener('click', async () => {
    const raw = document.getElementById('imp-clients').value || '';
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const rows = [];
    lines.forEach((l, n) => {
      const parts = l.split(/[;\t]/).map(x => x.trim());
      if (n === 0 && /^(nom|name)/i.test(parts[0] || '')) return;
      const name = parts[0] || ''; if (!name) return;
      const bits = name.split(/\s+/);
      const first = bits.shift() || '';
      const last = bits.join(' ') || null;
      rows.push({ company_id: S.company.id, first_name: first, last_name: last, phone: (parts[1] || '').trim(), email: (parts[2] || '').trim() || null, company: (parts[3] || '').trim() || null, channel: 'sms' });
    });
    if (!rows.length) return toast('Aucune ligne valide à importer.', true);
    const { error } = await sb.from('dr_clients').insert(rows);
    if (error) return toast(error.message, true);
    toast(rows.length + ' client(s) importé(s).');
    closeModal(); await loadContext(); renderPage();
  });
}

function drCopyClientInfo(id) {
  const c = S.clients.find(x => x.id === id); if (!c) return;
  const name = ((c.first_name || '') + ' ' + (c.last_name || '')).trim() || c.company || '';
  const lines = [name, c.company && c.company !== name ? c.company : '', c.phone ? 'Tél : ' + c.phone : '', c.email ? 'E-mail : ' + c.email : '', c.address ? 'Adresse : ' + c.address : ''].filter(Boolean);
  drCopyText(lines.join('\n'), 'Coordonnées copiées');
}
window.drCopyClientInfo = drCopyClientInfo;

function drCopyClientHistory(id) {
  const c = S.clients.find(x => x.id === id); if (!c) return;
  const qs = S.quotes.filter(q => q.client_id === id).sort((a, b) => String(b.created_at || b.sent_on || '').localeCompare(String(a.created_at || a.sent_on || '')));
  if (!qs.length) { toast('Aucun devis pour ce client.', true); return; }
  const name = ((c.first_name || '') + ' ' + (c.last_name || '')).trim() || c.company || 'Client';
  const st = (q) => q.status === 'signe' ? 'signe' : q.status === 'refuse' ? 'refuse' : q.status === 'brouillon' ? 'brouillon' : q.status === 'archive' ? 'archive' : 'en cours';
  const lines = ['Historique devis - ' + name];
  qs.forEach(q => {
    const d = q.sent_on || q.created_at;
    lines.push('- ' + q.number + ' - ' + eur2(q.amount_cents) + ' - ' + st(q) + (d ? ' - ' + new Date(d).toLocaleDateString('fr-FR') : '') + (q.title ? ' - ' + q.title : ''));
  });
  const total = qs.reduce((a, q) => a + Number(q.amount_cents || 0), 0);
  lines.push('Total : ' + qs.length + ' devis - ' + eur2(total));
  drCopyText(lines.join('\n'), 'Historique client copie');
}
window.drCopyClientHistory = drCopyClientHistory;


function clientDetail(id) {
  const c = S.clients.find(x => x.id === id); if (!c) return;
  const qs = S.quotes.filter(q => q.client_id === id);
  const msgs = S.messages.filter(m => m.client_id === id);
  const enCours = qs.filter(q => ['envoye', 'attente', 'relance_programmee'].includes(q.status));
  const caSigne = qs.filter(q => q.status === 'signe').reduce((a, q) => a + Number(q.signed_amount_cents || q.amount_cents || 0), 0);
  const caAttente = enCours.reduce((a, q) => a + Number(q.amount_cents || 0), 0);
  const nextRel = (S.scheduled || []).filter(x => qs.some(q => q.id === x.quote_id)).sort((a, b) => a.send_at.localeCompare(b.send_at))[0];
  const lastIn = msgs.filter(m => m.direction === 'in').sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))[0];
  modal(esc(((c.first_name || '') + ' ' + (c.last_name || '')).trim()), `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-bottom:14px">
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:9px 11px"><div class="small muted">CA signé</div><div class="strong" style="color:#16A34A">${caSigne ? eur2(caSigne) : '—'}</div></div>
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:9px 11px"><div class="small muted">En attente (${enCours.length})</div><div class="strong" style="color:#B45309">${caAttente ? eur2(caAttente) : '—'}</div></div>
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:9px 11px"><div class="small muted">Prochaine relance</div><div class="strong">${nextRel ? dts(nextRel.send_at) : '—'}</div></div><div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:9px 11px"><div class="small muted">Dernière réponse</div><div class="strong" style="color:${lastIn ? '#16A34A' : 'inherit'}">${lastIn ? dts(lastIn.created_at) : '—'}</div></div>
    </div>
    <div style="display:grid;gap:8px;font-size:13.5px;margin-bottom:16px">
      <div><span class="muted">Entreprise :</span> ${esc(c.company || '—')}</div>
      <div><span class="muted">Téléphone :</span> ${esc(c.phone || '—')}</div>
      <div><span class="muted">E-mail :</span> ${esc(c.email || '—')}</div>
      <div><span class="muted">Adresse :</span> ${esc(c.address || '—')}</div>
      <div><span class="muted">Canal préféré :</span> ${c.channel.toUpperCase()}</div>
      ${c.notes ? `<div><span class="muted">Notes :</span> ${esc(c.notes)}</div>` : ''}
    </div>
    <h3 style="margin-bottom:8px">Devis (${qs.length})</h3>
    ${qs.length ? `<table><tbody>${qs.map(q => `<tr onclick="openQuote('${q.id}')"><td>${esc(q.number)}</td><td>${eur2(q.amount_cents)}</td><td class="t-right">${tag(q.status)}</td></tr>`).join('')}</tbody></table>` : '<p class="small muted">Aucun devis.</p>'}
    <h3 style="margin:18px 0 8px">Messages (${msgs.length})</h3>
    ${msgs.length ? msgs.slice(0, 5).map(m => `<div class="small" style="padding:8px 0;border-bottom:1px solid #F1F5F9"><strong>${m.channel.toUpperCase()}</strong> · ${dts(m.created_at)}<br/><span class="muted">${esc((m.body || '').slice(0, 120))}</span></div>`).join('') : '<p class="small muted">Aucun message.</p>'}
    `, `<button class="btn" onclick="drCopyClientInfo('${id}')">Copier les coordonnées</button><button class="btn" onclick="drCopyClientHistory('${id}')">Copier l’historique</button>
        <button class="btn danger" onclick="deleteClient('${id}')">Supprimer</button>
        <button class="btn" onclick="toggleBlock('${id}')">${c.blocked ? 'Débloquer' : 'Ne plus contacter'}</button>
        <button class="btn primary" onclick="clientModal('${id}')">Modifier</button>
        <button class="btn" onclick="drPrintClient('${id}')">Relevé client</button>
        <button class="btn primary" onclick="quoteModal(null,'${id}')">Nouveau devis</button>`);
}

async function drPostponeRelance(qid, days) {
  const n = nextScheduled(qid);
  if (!n) { toast('Aucune relance programmée pour ce devis.', true); return; }
  const base = Math.max(new Date(n.send_at).getTime() || 0, Date.now());
  const next = new Date(base + Number(days) * 86400000);
  const iso = next.toISOString();
  const { error } = await sb.from('dr_scheduled').update({ send_at: iso }).eq('id', n.id);
  if (error) return toast(error.message, true);
  const q = S.quotes.find(x => x.id === qid);
  try {
    await sb.from('dr_activities').insert({ company_id: S.company.id, client_id: q ? q.client_id : null, type: 'note', label: 'Relance reportée au ' + dt(iso) + (q ? ' (' + q.number + ')' : '') });
  } catch (e) { }
  toast('Relance reportée au ' + dt(iso) + '.');
  closeModal();
  await loadContext();
  renderPage();
}

async function drExtendValidity(qid, days) {
  const q = S.quotes.find(x => x.id === qid); if (!q) return;
  const base = q.valid_until ? new Date(q.valid_until).getTime() : 0;
  const from = Math.max(isFinite(base) ? base : 0, Date.now());
  const nextIso = new Date(from + Number(days) * 86400000).toISOString().slice(0, 10);
  const { error } = await sb.from('dr_quotes').update({ valid_until: nextIso }).eq('id', qid);
  if (error) return toast(error.message, true);
  try {
    await sb.from('dr_activities').insert({ company_id: S.company.id, client_id: q.client_id, type: 'note', label: 'Validité prolongée au ' + dt(nextIso) + ' (' + q.number + ')' });
  } catch (e) { }
  toast('Devis ' + q.number + ' valable jusqu\'au ' + dt(nextIso) + '.');
  closeModal();
  await loadContext();
  renderPage();
}

async function drExtendExpired(days) {
  const open = ['envoye', 'attente', 'relance_programmee', 'interesse'];
  const n = Number(days) || 30;
  const list = (S.quotes || []).filter(q => open.includes(q.status) && q.valid_until && new Date(q.valid_until).getTime() < Date.now());
  if (!list.length) { toast('Aucun devis expiré à prolonger.'); return; }
  if (!confirm('Prolonger de ' + n + ' jours la validité de ' + list.length + ' devis expiré' + (list.length > 1 ? 's' : '') + ' ?')) return;
  let ok = 0, ko = 0, total = 0;
  for (const q of list) {
    const base = Math.max(new Date(q.valid_until).getTime() || 0, Date.now());
    const nextIso = new Date(base + n * 86400000).toISOString().slice(0, 10);
    const { error } = await sb.from('dr_quotes').update({ valid_until: nextIso }).eq('id', q.id);
    if (error) { ko++; continue; }
    ok++; total += Number(q.amount_cents) || 0;
    try { await sb.from('dr_activities').insert({ company_id: S.company.id, client_id: q.client_id, type: 'note', label: 'Validité prolongée au ' + dt(nextIso) + ' (' + (q.number || '') + ')' }); } catch (e) { }
  }
  toast(ok + ' devis prolongé' + (ok > 1 ? 's' : '') + ' de ' + n + ' j' + (ko ? ' · ' + ko + ' échec(s)' : '') + (ok ? ' · ' + eur2(total) + ' toujours en jeu' : '') + '.');
  await loadContext();
  renderPage();
}

function openQuote(id) {
  const q = S.quotes.find(x => x.id === id); if (!q) return;
  const c = S.clients.find(x => x.id === q.client_id) || {};
  const msgs = S.messages.filter(m => m.quote_id === id).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const next = nextScheduled(id);
  modal(`Devis ${esc(q.number)}`, `
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;margin-bottom:16px">
      <div><div class="strong" style="font-size:17px">${esc(quoteClient(q))}</div><div class="small muted">${esc(q.title || 'Sans objet')}</div></div>
      <div style="text-align:right"><div class="strong" style="font-size:20px">${eur2(q.amount_cents)}</div>${tag(q.status)}</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px;margin-bottom:16px">
      <div><span class="muted">Envoyé le</span><br/>${q.sent_on ? dt(q.sent_on) : '—'}${(() => { if (!q.sent_on || q.status === 'signe' || q.status === 'refuse') return ''; const d = Math.floor((Date.now() - new Date(q.sent_on).getTime()) / 86400000); if (d < 0) return ''; return ` · <span style="color:${d > 7 ? '#DC2626' : '#B45309'};font-weight:600">${d} j sans réponse</span>`; })()}</div>
      <div><span class="muted">Valable jusqu'au</span><br/>${q.valid_until ? dt(q.valid_until) + (() => { if (['signe', 'refuse', 'archive'].includes(q.status)) return ''; const d = Math.ceil((new Date(q.valid_until).getTime() - Date.now()) / 86400000); if (!isFinite(d)) return ''; if (d < 0) return ` · <span style="color:#DC2626;font-weight:600">expiré depuis ${-d} j</span>`; if (d <= 7) return ` · <span style="color:#B45309;font-weight:600">expire dans ${d} j</span>`; return ''; })() : '—'}</div>
      <div><span class="muted">Téléphone</span><br/>${c.phone ? `<a href="tel:${String(c.phone).replace(/\s+/g, '')}">${esc(c.phone)}</a>` : '—'}</div>
      <div><span class="muted">E-mail</span><br/>${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '<span class="muted">—</span>'}</div>
      ${q.status === 'signe' ? `<div><span class="muted">Signé le</span><br/>${q.signed_at ? dt(q.signed_at) : dt(q.updated_at)}</div>` : ''}
      <div><span class="muted">Prochaine relance</span><br/>${next ? dts(next.send_at) + ' · ' + next.channel.toUpperCase() + ` <span style="display:inline-flex;gap:4px;margin-left:6px"><button class="btn sm" type="button" onclick="drPostponeRelance('${id}',3)" title="Reporter de 3 jours">+3 j</button><button class="btn sm" type="button" onclick="drPostponeRelance('${id}',7)" title="Reporter de 7 jours">+7 j</button></span>` : '—'}</div><div><span class="muted">Dernière réponse</span><br/>${(() => { const r = msgs.filter(m => m.direction === 'in')[0]; return r ? '<span style="color:#16A34A;font-weight:600">' + dts(r.created_at) + '</span>' : '<span class="muted">Aucune</span>'; })()}</div>
    </div>
    ${(() => { const notes = (S.activities || []).filter(a => a.type === 'note' && (a.client_id === q.client_id || a.quote_id === q.id)).slice(0, 3); const cn = c.notes ? `<div class="small" style="margin-top:6px"><strong>Fiche client :</strong> ${esc(c.notes)}</div>` : ''; return `<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:14px"><div class="small strong" style="margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Notes internes</span><button class="btn sm" type="button" onclick="drQuickNote('${id}')" title="Ajouter une note interne à ce devis">＋ Note</button></div>${cn}${notes.length ? notes.map(n => `<div class="small muted" style="margin-top:4px">• ${esc(n.label)} <span style="opacity:.7">· ${dts(n.created_at)}</span></div>`).join('') : '<div class="small muted" style="margin-top:4px">Aucune note pour l\'instant.</div>'}</div>`; })()}
    ${q.pdf_url ? `<a class="btn" href="${esc(q.pdf_url)}" target="_blank" rel="noopener" style="display:inline-block;margin-bottom:14px">Ouvrir le devis PDF</a>` : ''}
    <h3 style="margin:6px 0 8px">Historique des relances</h3>
    ${msgs.length ? `<div style="max-height:220px;overflow:auto">${msgs.map(m => `<div style="padding:9px 0;border-bottom:1px solid #F1F5F9"><div class="small"><strong>${m.channel.toUpperCase()}</strong> · ${dts(m.created_at)} · <span class="muted">${m.status}</span></div><div class="small muted" style="margin-top:3px">${esc(m.body)}</div><div style="margin-top:4px"><button class="btn sm" type="button" onclick="drCopyMsg('${m.id}')" title="Copier ce message">Copier</button></div></div>`).join('')}</div>` : '<p class="small muted">Aucune relance envoyée pour l\'instant.</p>'}
    `, `${q.status === 'archive' ? `<button class="btn" onclick="restoreQuote('${id}')">Restaurer</button>` : `<button class="btn" onclick="archiveQuote('${id}')">Archiver</button>`}
        <button class="btn danger" onclick="deleteQuote('${id}')">Supprimer</button>
        ${q.client_id ? `<button class="btn" onclick="clientDetail('${q.client_id}')">Fiche client</button>` : ''}
        ${q.client_id ? `<button class="btn" onclick="drCopyClientInfo('${q.client_id}')">Coordonnées client</button>` : ''}
        <button class="btn" onclick="quoteModal('${id}')">Modifier</button>
        <button class="btn" onclick="drQuoteImage('${id}')">Devis en image</button>
        <button class="btn" onclick="drCopyQuoteRecap('${id}')">Copier le récapitulatif</button>
        <button class="btn" onclick="drCopyQuoteNumber('${id}')" title="Copier uniquement le numéro du devis">Copier le n°</button>
        <button class="btn" onclick="drCopyLastMessage('${id}')" title="Copier le texte de la dernière relance envoyée">Copier la dernière relance</button>
        <button class="btn" onclick="drCallbackModal('${id}')">${drCallbackOf(id) ? 'Rappel : ' + dt(drCallbackOf(id)) : 'Me rappeler'}</button>
        <button class="btn" onclick="drDuplicateQuote('${id}')">Dupliquer</button>
        <button class="btn" onclick="drShareQuote('${id}','wa')">WhatsApp</button><button class="btn" onclick="drCopyQuoteMessage('${id}')">Copier le message</button>
        <button class="btn" onclick="drShareQuote('${id}','mail')">E-mail</button>
        <button class="btn" onclick="drPrintQuote('${id}')">Aperçu du devis</button>
        ${["signe","refuse","archive"].includes(q.status) ? '' : `<button class="btn" onclick="drExtendValidity('${id}',30)" title="Reporter la date de validité de 30 jours">Prolonger +30 j</button>`}
        ${['signe','refuse','expire','archive'].includes(q.status) ? '' : `<button class="btn" onclick="stopQuote('${id}')">Arrêter les relances</button>`}
        ${q.status === 'brouillon' ? `<button class="btn primary" onclick="drStartQuote('${id}')">Démarrer les relances</button>` : ''}
        ${['signe', 'refuse', 'archive', 'interesse', 'brouillon'].includes(q.status) ? '' : `<button class="btn" onclick="markInterested('${id}')">Marquer comme intéressé</button>`}
        ${q.status !== 'signe' ? `<button class="btn" onclick="markRefused('${id}')">Marquer comme refusé</button>
        <button class="btn primary" onclick="markSigned('${id}')">Marquer comme signé</button>` : ''}
        ${['signe','refuse','expire','archive'].includes(q.status) ? '' : `<button class="btn primary" onclick="sendNow('${id}')">Relancer maintenant</button>`}`);
}

function stepModal(id) {
  const st = id ? S.steps.find(x => x.id === id) : null;
  modal(st ? 'Modifier l\'étape' : 'Nouvelle étape', `
    <form id="f-step">
      <div class="row2"><div class="field"><label>Délai (jours après envoi)</label><input type="number" min="0" name="delay_days" value="${st ? st.delay_days : 2}" required/></div>
      <div class="field"><label>Canal</label><select name="channel"><option value="sms" ${st && st.channel === 'sms' ? 'selected' : ''}>SMS</option><option value="whatsapp" ${st && st.channel === 'whatsapp' ? 'selected' : ''}>WhatsApp</option></select></div></div>
      <div class="field"><label>Message</label><textarea name="template" style="min-height:130px" required>${esc(st ? st.template : 'Bonjour [Prénom], je reviens vers vous concernant le devis [Numéro]. Avez-vous pu l\'étudier ? [Signature entreprise]')}</textarea></div>
      <div class="small muted">Variables : [Prénom] [Nom] [Entreprise] [Numéro] [Montant] [Date du devis] [Chantier] [Signature entreprise]</div>
    </form>`, `<button class="btn" onclick="closeModal()">Annuler</button><button class="btn primary" id="save-step">Enregistrer</button>`);
  $('#save-step').addEventListener('click', async () => {
    const f = new FormData($('#f-step'));
    const payload = { company_id: S.company.id, delay_days: Number(f.get('delay_days')), channel: f.get('channel'), template: f.get('template'), position: st ? st.position : (S.steps.length + 1) };
    const res = id ? await sb.from('dr_steps').update(payload).eq('id', id) : await sb.from('dr_steps').insert(payload);
    if (res.error) return toast(res.error.message, true);
    toast('Séquence mise à jour.'); closeModal(); await loadContext(); pageSequences();
  });
}

function relanceModal() {
  const qs = S.quotes.filter(q => ['envoye', 'attente', 'relance_programmee', 'interesse'].includes(q.status));
  modal('Relancer un client', qs.length ? `<div style="display:grid;gap:8px">${qs.map(q => `<button class="btn" style="justify-content:space-between;display:flex" onclick="closeModal();sendNow('${q.id}')">${esc(quoteClient(q))} · ${esc(q.number)}<span class="muted">${eur2(q.amount_cents)}</span></button>`).join('')}</div>`
    : '<p class="muted">Aucun devis en cours à relancer.</p>', '<button class="btn" onclick="closeModal()">Fermer</button>');
}

function noteModal() {
  modal('Ajouter une note', `<form id="f-note"><div class="field"><label>Client concerné (facultatif)</label>
    <select name="client_id"><option value="">— Aucun —</option>${S.clients.map(c => `<option value="${c.id}">${esc(((c.first_name || '') + ' ' + (c.last_name || '')).trim())}</option>`).join('')}</select></div>
    <div class="field"><label>Note</label><textarea name="note" required placeholder="Ex : le client rappelle lundi, prévoir un devis révisé."></textarea></div></form>`,
    `<button class="btn" onclick="closeModal()">Annuler</button><button class="btn primary" id="save-note">Enregistrer</button>`);
  $('#save-note').addEventListener('click', async () => {
    const f = new FormData($('#f-note'));
    if (!f.get('note').trim()) return;
    const { error } = await sb.from('dr_activities').insert({ company_id: S.company.id, client_id: f.get('client_id') || null, type: 'note', label: f.get('note').trim() });
    if (error) return toast(error.message, true);
    toast('Note ajoutée.'); closeModal(); await loadContext(); renderPage();
  });
}

function showActivity() {
  modal('Notifications', S.activities.length ? `<div class="timeline" style="padding:0">${S.activities.map(a => `<li><span class="tl-dot"></span><div><div>${esc(a.label)}</div><div class="small muted">${dts(a.created_at)}</div></div></li>`).join('')}</div>` : '<p class="muted">Aucune notification pour l\'instant.</p>', '<button class="btn" onclick="closeModal()">Fermer</button>');
}

function fabAction(act) {
  if (act === 'quote') quoteModal();
  if (act === 'client') clientModal();
  if (act === 'relance') relanceModal();
  if (act === 'note') noteModal();
}

/* Note interne rapide depuis la fiche devis */
function drQuickNote(qid) {
  const q = S.quotes.find(x => x.id === qid); if (!q) return;
  modal('Note interne — devis ' + esc(q.number),
    '<div class="field"><label>Note</label><textarea id="qn-text" style="min-height:110px" placeholder="Ex. le client rappelle lundi, il compare avec un autre devis"></textarea></div>' +
    '<div class="small muted">La note reste privée : elle apparaît dans la fiche du devis et dans celle du client.</div>',
    '<button class="btn" type="button" onclick="closeModal()">Annuler</button><button class="btn primary" type="button" id="qn-save">Enregistrer</button>');
  const btn = document.getElementById('qn-save');
  if (!btn) return;
  btn.addEventListener('click', async function () {
    const el = document.getElementById('qn-text');
    const v = el ? String(el.value || '').trim() : '';
    if (!v) { toast('Écrivez la note.', true); return; }
    btn.disabled = true;
    const { error } = await sb.from('dr_activities').insert({ company_id: S.company.id, client_id: q.client_id || null, type: 'note', label: v });
    btn.disabled = false;
    if (error) { toast(error.message, true); return; }
    toast('Note ajoutée.');
    await loadContext();
    openQuote(qid);
  });
}
window.drQuickNote = drQuickNote;
