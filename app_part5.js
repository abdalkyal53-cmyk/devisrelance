
/* ---------- Actions ---------- */
async function apiSend(quoteId, immediate) {
  const t = (await sb.auth.getSession()).data.session;
  const r = await fetch('api/send', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (t ? t.access_token : '') }, body: JSON.stringify({ quote_id: quoteId, immediate: !!immediate }) });
  return await r.json().catch(() => ({ error: 'Réponse invalide du serveur' }));
}

async function sendNow(id) {
  toast('Envoi en cours…');
  const out = await apiSend(id, true);
  if (out.error) { toast(out.message || out.error, true); return; }
  toast(out.notice || 'Relance traitée.');
  closeModal(); await loadContext(); renderPage();
}

async function markSigned(id) {
  const q = S.quotes.find(x => x.id === id);
  if (!q) return;
  if (!confirm('Marquer ce devis comme signé ? Toutes les relances seront arrêtées.')) return;
  const { error } = await sb.rpc('dr_sign_quote', { p_quote: id, p_amount: q.amount_cents });
  if (error) return toast(error.message, true);
  toast('Devis signé, relances arrêtées.'); closeModal(); await loadContext(); renderPage();
}

async function markRefused(id) {
  if (!confirm('Marquer ce devis comme refusé ? Les relances en cours seront arrêtées.')) return;
  const { error } = await sb.from('dr_quotes').update({ status: 'refuse' }).eq('id', id);
  if (error) return toast(error.message, true);
  const r = await sb.rpc('dr_stop_quote', { p_quote: id, p_reason: 'refuse' });
  if (r.error) toast('Devis refusé. Vérifiez les relances : ' + r.error.message, true);
  else toast('Devis marqué refusé, relances arrêtées.');
  closeModal(); await loadContext(); renderPage();
}

async function markInterested(id) {
  const { error } = await sb.from('dr_quotes').update({ status: 'interesse' }).eq('id', id);
  if (error) return toast(error.message, true);
  toast('Devis marqué intéressé. Les relances continuent.');
  closeModal();
  await loadContext();
  renderPage();
}

async function stopQuote(id) {
  if (!confirm('Arrêter toutes les relances de ce devis ?')) return;
  const { error } = await sb.rpc('dr_stop_quote', { p_quote: id, p_reason: 'manuel' });
  if (error) return toast(error.message, true);
  toast('Relances arrêtées.'); closeModal(); await loadContext(); renderPage();
}

async function archiveQuote(id) {
  if (!confirm("Archiver ce devis ? Il sortira de la liste principale, l'historique est conservé.")) return;
  const { error } = await sb.from('dr_quotes').update({ status: 'archive' }).eq('id', id);
  if (error) return toast(error.message, true);
  const r = await sb.rpc('dr_stop_quote', { p_quote: id, p_reason: 'archive' });
  if (r.error) toast('Devis archivé. Vérifiez les relances : ' + r.error.message, true);
  else toast('Devis archivé.');
  closeModal(); await loadContext(); renderPage();
}

async function restoreQuote(id) {
  const q = S.quotes.find(x => x.id === id);
  const st = q && q.sent_on ? 'envoye' : 'brouillon';
  const { error } = await sb.from('dr_quotes').update({ status: st }).eq('id', id);
  if (error) return toast(error.message, true);
  toast('Devis restauré.');
  closeModal(); await loadContext(); renderPage();
}

async function deleteQuote(id) {
  if (!confirm('Supprimer définitivement ce devis et son historique ?')) return;
  const { error } = await sb.from('dr_quotes').delete().eq('id', id);
  if (error) return toast(error.message, true);
  toast('Devis supprimé.'); closeModal(); await loadContext(); renderPage();
}

async function deleteClient(id) {
  if (!confirm('Supprimer ce client ? Ses devis seront détachés.')) return;
  const { error } = await sb.from('dr_clients').delete().eq('id', id);
  if (error) return toast(error.message, true);
  toast('Client supprimé.'); closeModal(); await loadContext(); renderPage();
}

async function toggleBlock(id) {
  const c = S.clients.find(x => x.id === id); if (!c) return;
  const { error } = await sb.from('dr_clients').update({ blocked: !c.blocked }).eq('id', id);
  if (error) return toast(error.message, true);
  toast(c.blocked ? 'Client débloqué.' : 'Le client ne sera plus relancé.'); closeModal(); await loadContext(); renderPage();
}

async function toggleStep(id) {
  const st = S.steps.find(x => x.id === id); if (!st) return;
  const { error } = await sb.from('dr_steps').update({ active: !st.active }).eq('id', id);
  if (error) return toast(error.message, true);
  await loadContext(); pageSequences();
}

async function drMoveStep(id, dir) {
  const list = S.steps.slice().sort((a, b) => (a.position || 0) - (b.position || 0) || String(a.id).localeCompare(String(b.id)));
  const i = list.findIndex(x => x.id === id);
  const j = i + Number(dir);
  if (i < 0 || j < 0 || j >= list.length) return;
  const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
  for (let k = 0; k < list.length; k++) {
    const r = await sb.from('dr_steps').update({ position: k + 1 }).eq('id', list[k].id);
    if (r.error) return toast(r.error.message, true);
  }
  await loadContext();
  pageSequences();
  toast('Ordre des étapes mis à jour.');
}

async function removeStep(id) {
  if (!confirm('Supprimer cette étape de la séquence ?')) return;
  const { error } = await sb.from('dr_steps').delete().eq('id', id);
  if (error) return toast(error.message, true);
  await loadContext(); pageSequences();
}

function bindSettingsForms(tab) {
  const saveErr = (e) => toast(e.message || String(e), true);
  if (tab === 'profil') $('#f-profil').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const { error } = await sb.auth.updateUser({ data: { first_name: f.get('first_name'), last_name: f.get('last_name'), phone: f.get('phone') } });
    if (error) return saveErr(error);
    toast('Profil enregistré.'); await loadContext(); shell();
  });
  if (tab === 'entreprise') $('#f-company').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const { error } = await sb.from('dr_companies').update({ name: f.get('name'), siret: f.get('siret'), address: f.get('address'), phone: f.get('phone'), email: f.get('email'), signature: f.get('signature'), website: f.get('website'), whatsapp: f.get('whatsapp'), description: f.get('description') }).eq('id', S.company.id);
    if (error) return saveErr(error);
    toast('Entreprise enregistrée.'); await loadContext(); shell();
  });
  if (tab === 'connex') {
    const form = $('#f-connex');
    if (form) form.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      const coPayload = { whatsapp: f.get('whatsapp'), phone: f.get('phone'), email: f.get('email') };
      const stPayload = { whatsapp_enabled: f.get('whatsapp_enabled') === 'on', sms_enabled: f.get('sms_enabled') === 'on', notify_email: f.get('notify_email') === 'on', updated_at: new Date().toISOString() };
      const a = await sb.from('dr_companies').update(coPayload).eq('id', S.company.id);
      const b = await sb.from('dr_settings').update(stPayload).eq('company_id', S.company.id);
      if (a.error || b.error) return toast((a.error || b.error).message, true);
      toast('Connexions enregistrées.'); await loadContext(); pageSettings('connex');
    });
  }
  if (tab === 'auto' || tab === 'notif') {
    const id = tab === 'auto' ? '#f-auto' : '#f-notif';
    $(id).addEventListener('submit', async (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      const payload = {};
      ['autopilot', 'sms_enabled', 'whatsapp_enabled', 'skip_weekend', 'notify_email', 'notify_reply', 'notify_signed', 'notify_failure'].forEach(k => { payload[k] = f.get(k) === 'on'; });
      if (tab === 'auto') { payload.send_from_hour = Number(f.get('send_from_hour')); payload.send_to_hour = Number(f.get('send_to_hour')); }
      payload.updated_at = new Date().toISOString();
      const { error } = await sb.from('dr_settings').update(payload).eq('company_id', S.company.id);
      if (error) return saveErr(error);
      toast('Réglages enregistrés.'); await loadContext(); pageSettings(tab);
    });
  }
}

async function billing(action) {
  const t = (await sb.auth.getSession()).data.session;
  const r = await fetch('api/billing', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (t ? t.access_token : '') }, body: JSON.stringify({ action }) });
  const out = await r.json().catch(() => ({ error: 'Réponse invalide' }));
  if (out.url) { location.href = out.url; return; }
  toast(out.message || out.error || 'Action impossible', true);
}
function billingCheckout() { billing('checkout'); }
function billingPortal() { billing('portal'); }

async function drDuplicateQuote(id) {
  const q = S.quotes.find(function (x) { return x.id === id; });
  if (!q) return;
  const base = String(q.number || 'D-1000').replace(/\s+bis(\s+\d+)?$/i, '').trim() || 'D-1000';
  const taken = {};
  S.quotes.forEach(function (x) { taken[String(x.number || '').toLowerCase()] = 1; });
  let num = base + ' bis';
  let n = 1;
  while (taken[num.toLowerCase()] && n < 60) { n++; num = base + ' bis ' + n; }
  const payload = {
    company_id: S.company.id,
    client_id: q.client_id,
    number: num,
    title: q.title,
    description: q.description,
    amount_cents: q.amount_cents,
    sent_on: null,
    valid_until: addDays(30),
    pdf_url: q.pdf_url,
    status: 'brouillon'
  };
  const res = await sb.from('dr_quotes').insert(payload).select().single();
  if (res.error) return toast(res.error.message, true);
  toast('Devis dupliqué en brouillon : ' + num + '.');
  closeModal();
  await loadContext();
  renderPage();
  if (res.data && res.data.id) openQuote(res.data.id);
}

async function drStartQuote(id) {
  const q = S.quotes.find(function (x) { return x.id === id; });
  if (!q) return;
  if (!confirm("Démarrer les relances de ce devis ? La date d'envoi sera fixée à aujourd'hui et les 4 relances programmées.")) return;
  const deja = nextScheduled(id);
  const payload = { status: 'envoye' };
  if (!q.sent_on) payload.sent_on = today();
  const res = await sb.from('dr_quotes').update(payload).eq('id', id);
  if (res.error) return toast(res.error.message, true);
  if (deja) { toast('Devis marqué envoyé, relances déjà programmées.'); closeModal(); await loadContext(); renderPage(); return; }
  const r = await sb.rpc('dr_schedule_quote', { p_quote: id });
  if (r.error) toast('Devis envoyé, mais relances non programmées : ' + r.error.message, true);
  else toast('Devis envoyé, relances programmées.');
  closeModal(); await loadContext(); renderPage();
}

/* ---------- Veille réseau (hors ligne) ---------- */
function drNetBar() {
  let el = document.getElementById('dr-netbar');
  if (!el) {
    el = document.createElement('div');
    el.id = 'dr-netbar';
    el.className = 'dr-netbar';
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="dr-net-dot"></span><span class="dr-net-txt">Hors ligne — les enregistrements et les relances échoueront jusqu&rsquo;au retour du réseau.</span>';
    document.body.appendChild(el);
  }
  return el;
}
function drNetSync() {
  const off = (typeof navigator !== 'undefined' && navigator.onLine === false);
  const el = drNetBar();
  el.classList.toggle('on', off);
  document.documentElement.classList.toggle('dr-offline', off);
}
function drNetInit() {
  if (window.__drNetReady) { drNetSync(); return; }
  window.__drNetReady = true;
  window.addEventListener('offline', function () { drNetSync(); });
  window.addEventListener('online', async function () {
    drNetSync();
    toast('Connexion rétablie.');
    if (S.session) { try { await loadContext(); renderPage(); } catch (e) { } }
  });
  drNetSync();
}
window.drNetInit = drNetInit;

/* ---------- Synchro manuelle ---------- */
async function drManualSync() {
  const b = document.getElementById('dr-sync');
  if (b) b.classList.add('spin');
  try {
    await loadContext();
    S.lastSync = new Date().toISOString();
    renderPage();
    if (b) b.title = 'Dernière synchro : ' + new Date(S.lastSync).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ' · Cliquer pour actualiser';
    toast('Données actualisées.');
  } catch (e) {
    toast('Synchronisation impossible pour le moment.', true);
  } finally {
    setTimeout(function () { if (b) b.classList.remove('spin'); }, 600);
  }
}
window.drManualSync = drManualSync;

/* ---------- Boot ---------- */
async function boot() {
  if (typeof drNetInit === 'function') drNetInit();
  if (typeof drAdminBoot === 'function' && drAdminBoot()) return;
  if (typeof drAdminBootClean === 'function') drAdminBootClean();
  const sess = await sb.auth.getSession();
  S.session = sess.data.session;
  if (!S.session) { route(); return; }
  await loadContext();
  route();
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') { location.hash = '#/login'; location.reload(); } });
}
window.addEventListener('hashchange', () => {
  if (S.session && S.page === 'settings') S.settingsTab = 'profil';
  route();
});
window.quoteModal = quoteModal; window.clientModal = clientModal; window.clientDetail = clientDetail;
window.openQuote = openQuote; window.stepModal = stepModal; window.closeModal = closeModal;
window.markSigned = markSigned; window.stopQuote = stopQuote; window.sendNow = sendNow;
window.deleteQuote = deleteQuote; window.deleteClient = deleteClient; window.toggleBlock = toggleBlock;
window.toggleStep = toggleStep; window.removeStep = removeStep; window.billingCheckout = billingCheckout;
window.billingPortal = billingPortal;
boot();
