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

window.drAdminExport = drAdminExport;
window.drAdminCopyEmails = drAdminCopyEmails;
window.drAdminFilter = drAdminFilter;
window.pageAdmin = pageAdmin;
window.drAdminAccess = drAdminAccess;
window.isAdminUser = isAdminUser;
