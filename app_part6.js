/* DevisRelance — espace administrateur, logo et aperçu du devis */

const DR_ADMIN_KEY = 'dr_admin_creds';
const DR_STATUS_FR = { brouillon: 'Brouillon', envoye: 'Envoyé', attente: 'En attente', relance_programmee: 'Relance programmée', interesse: 'Intéressé', signe: 'Signé', refuse: 'Refusé', expire: 'Expiré' };

function drAdminCreds() { try { return JSON.parse(localStorage.getItem(DR_ADMIN_KEY) || 'null'); } catch (e) { return null; } }

async function drAdminLogin(code, pass) {
  const err = document.querySelector('#auth-err');
  const btn = document.querySelector('#auth-form button[type=submit]');
  if (err) err.textContent = '';
  const { data, error } = await sb.rpc('dr_admin', { p_code: String(code || ''), p_pass: String(pass || '') });
  if (error) { if (err) err.textContent = error.message; if (btn) { btn.disabled = false; btn.textContent = 'Se connecter'; } return; }
  if (!data || !data.ok) {
    const m = (data && data.error) || 'Code ou mot de passe incorrect.';
    if (err) err.textContent = m;
    if (btn) { btn.disabled = false; btn.textContent = 'Se connecter'; }
    return;
  }
  localStorage.setItem(DR_ADMIN_KEY, JSON.stringify({ code: String(code), pass: String(pass) }));
  drAdminRender(data);
}

function drAdminLogout() {
  localStorage.removeItem(DR_ADMIN_KEY);
  location.hash = '#/login';
  location.reload();
}

async function drAdminRefresh() {
  const creds = drAdminCreds();
  if (!creds) return drAdminLogout();
  const { data, error } = await sb.rpc('dr_admin', { p_code: creds.code, p_pass: creds.pass });
  if (error || !data || !data.ok) return drAdminLogout();
  drAdminRender(data);
}

function drAdminBoot() {
  if (!drAdminCreds()) return false;
  drAdminRefresh();
  return true;
}

function drAdminRender(d) {
  const t = d.totals || {};
  const cos = d.companies || [];
  const qs = d.quotes || [];
  const root = document.querySelector('#root');
  if (!root) return;
  const ligneCo = (c) => `<tr data-s="${esc(((c.name||'')+' '+(c.email||'')).toLowerCase())}">
      <td><strong>${esc(c.name || '—')}</strong><div class="small muted">${esc(c.email || '—')}</div></td>
      <td class="t-right">${c.quotes || 0}</td>
      <td class="t-right">${c.signed || 0}</td>
      <td class="t-right">${eur2(c.amount_cents || 0)}</td>
      <td class="t-right small muted">${dt(c.created_at)}</td>
    </tr>`;
  const ligneQ = (q) => `<tr data-s="${esc(((q.number||'')+' '+(q.company||'')+' '+(q.client||'')+' '+(q.phone||'')+' '+(q.title||'')).toLowerCase())}">
      <td><strong>${esc(q.number || '—')}</strong><div class="small muted">${esc(q.company || '—')}</div></td>
      <td>${esc(q.client || '—')}<div class="small muted">${esc(q.phone || '')}</div></td>
      <td>${esc(q.title || '—')}</td>
      <td class="t-right">${eur2(q.amount_cents || 0)}</td>
      <td class="t-right">${esc(DR_STATUS_FR[q.status] || q.status || '—')}</td>
      <td class="t-right small muted">${dt(q.created_at)}</td>
    </tr>`;
  root.innerHTML = `
  <div style="min-height:100vh;background:#0B1220;color:#E2E8F0;padding:22px 18px 60px">
    <div style="max-width:1180px;margin:0 auto">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px">
        <div style="display:flex;align-items:center;gap:12px">
          <span style="width:42px;height:42px;border-radius:12px;background:#3B82F6;display:grid;place-items:center;font-weight:800;color:#fff">D</span>
          <div><div style="font-weight:800;letter-spacing:.06em;font-size:14px">ADMINISTRATION</div>
          <div style="font-size:12px;color:#94A3B8">DevisRelance · accès créateur</div></div>
        </div>
        <div style="display:flex;gap:8px">
          <input id="adm-q" placeholder="Filtrer un compte, un e-mail, un devis…" oninput="drAdminFilter(this.value)" style="background:#0B1220;border:1px solid #334155;color:#E2E8F0;border-radius:10px;padding:8px 12px;font-size:13px;min-width:220px"/><button class="btn" style="background:#1E293B;color:#E2E8F0;border-color:#334155" onclick="drAdminRefresh()">Actualiser</button>
          <button class="btn" style="background:#1E293B;color:#E2E8F0;border-color:#334155" onclick="drAdminLogout()">Quitter</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:20px">
        ${[['Comptes créés', t.companies || 0], ['Devis créés', t.quotes || 0], ['Devis signés', t.signed || 0], ['Volume total', eur2(t.amount_cents || 0)]]
          .map(([l, v]) => `<div style="background:#111C31;border:1px solid #1E293B;border-radius:14px;padding:14px 16px">
            <div style="font-size:11px;letter-spacing:.08em;color:#94A3B8;text-transform:uppercase">${l}</div>
            <div style="font-size:24px;font-weight:800;margin-top:6px">${v}</div></div>`).join('')}
      </div>

      <div style="background:#111C31;border:1px solid #1E293B;border-radius:16px;padding:16px;margin-bottom:18px">
        <h2 style="font-size:15px;margin:0 0 12px">Comptes créés (${cos.length})</h2>
        ${cos.length ? `<div style="overflow:auto"><table style="color:#E2E8F0">
          <thead><tr><th style="color:#94A3B8">Entreprise / e-mail</th><th style="color:#94A3B8" class="t-right">Devis</th><th style="color:#94A3B8" class="t-right">Signés</th><th style="color:#94A3B8" class="t-right">Volume</th><th style="color:#94A3B8" class="t-right">Inscrit le</th></tr></thead>
          <tbody>${cos.map(ligneCo).join('')}</tbody></table></div>` : '<p class="small" style="color:#94A3B8">Aucun compte pour l\'instant.</p>'}
      </div>

      <div style="background:#111C31;border:1px solid #1E293B;border-radius:16px;padding:16px">
        <h2 style="font-size:15px;margin:0 0 12px">Devis créés (${qs.length})</h2>
        ${qs.length ? `<div style="overflow:auto;max-height:640px"><table style="color:#E2E8F0">
          <thead><tr><th style="color:#94A3B8">N° / entreprise</th><th style="color:#94A3B8">Client</th><th style="color:#94A3B8">Chantier</th><th style="color:#94A3B8" class="t-right">Montant</th><th style="color:#94A3B8" class="t-right">Statut</th><th style="color:#94A3B8" class="t-right">Créé le</th></tr></thead>
          <tbody>${qs.map(ligneQ).join('')}</tbody></table></div>` : '<p class="small" style="color:#94A3B8">Aucun devis pour l\'instant.</p>'}
      </div>
    </div>
  </div>`;
}

/* ---------- Logo de l'entreprise ---------- */
function drLogoUpload(file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) return toast('Choisissez une image (PNG, JPG ou SVG).', true);
  if (file.size > 2 * 1024 * 1024) return toast('Image trop lourde : 2 Mo maximum.', true);
  const fr = new FileReader();
  fr.onload = function () {
    const img = new Image();
    img.onload = async function () {
      const max = 480;
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.width * r));
      cv.height = Math.max(1, Math.round(img.height * r));
      const ctx = cv.getContext('2d');
      const keepAlpha = file.type !== 'image/jpeg';
      if (!keepAlpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); }
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const url = cv.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', 0.9);
      const { error } = await sb.from('dr_companies').update({ logo_url: url }).eq('id', S.company.id);
      if (error) return toast(error.message, true);
      S.company.logo_url = url;
      toast('Logo enregistré : il apparaît sur vos devis.');
      pageSettings('entreprise');
    };
    img.onerror = function () { toast("Impossible de lire cette image.", true); };
    img.src = fr.result;
  };
  fr.onerror = function () { toast("Lecture du fichier impossible.", true); };
  fr.readAsDataURL(file);
}

async function drLogoRemove() {
  const { error } = await sb.from('dr_companies').update({ logo_url: null }).eq('id', S.company.id);
  if (error) return toast(error.message, true);
  S.company.logo_url = null;
  toast('Logo retiré.');
  pageSettings('entreprise');
}

document.addEventListener('change', function (e) {
  if (e.target && e.target.id === 'logo-file') drLogoUpload(e.target.files && e.target.files[0]);
});

/* ---------- Aperçu imprimable du devis ---------- */
function drPrintQuote(id) {
  const q = S.quotes.find(function (x) { return x.id === id; });
  if (!q) return;
  const c = S.clients.find(function (x) { return x.id === q.client_id; }) || {};
  const co = S.company || {};
  const logo = co.logo_url ? '<img src="' + co.logo_url + '" alt="logo"/>' : '';
  const doc = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"/><title>Devis ' + esc(q.number) + '</title>' +
    '<style>' +
    '@page{size:A4;margin:16mm}' +
    'body{font-family:Inter,Arial,Helvetica,sans-serif;color:#0F172A;margin:0;font-size:13px}' +
    '.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding-bottom:16px;border-bottom:2px solid #172554}' +
    '.head img{max-height:80px;max-width:220px;object-fit:contain}' +
    '.co{font-size:12px;color:#475569;line-height:1.5;margin-top:8px}' +
    '.co strong{display:block;font-size:16px;color:#172554;margin-bottom:4px}' +
    '.num{text-align:right}.num h1{font-size:22px;color:#172554;margin:0 0 4px;letter-spacing:.02em}.num div{font-size:12px;color:#475569}' +
    '.grid{display:flex;gap:24px;margin:22px 0}' +
    '.box{flex:1;border:1px solid #E2E8F0;border-radius:10px;padding:12px 14px}' +
    '.box h3{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#64748B;margin:0 0 6px}' +
    'table{width:100%;border-collapse:collapse;margin-top:8px}' +
    'th{background:#172554;color:#fff;text-align:left;font-size:11px;letter-spacing:.06em;text-transform:uppercase;padding:9px 10px}' +
    'td{padding:11px 10px;border-bottom:1px solid #E2E8F0;vertical-align:top}' +
    '.total{margin-top:16px;display:flex;justify-content:flex-end}' +
    '.total div{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:12px 18px;font-size:18px;font-weight:800;color:#172554}' +
    '.total span{display:block;font-size:11px;font-weight:600;color:#64748B;letter-spacing:.06em;text-transform:uppercase}' +
    '.sign{margin-top:36px;display:flex;gap:24px}' +
    '.sign div{flex:1;border-top:1px dashed #94A3B8;padding-top:8px;font-size:11px;color:#64748B}' +
    '.foot{margin-top:28px;font-size:10.5px;color:#94A3B8;text-align:center}' +
    '.btn{position:fixed;right:18px;bottom:18px;background:#3B82F6;color:#fff;border:0;border-radius:10px;padding:12px 18px;font-size:14px;font-weight:700;cursor:pointer}' +
    '@media print{.btn{display:none}}' +
    '</style></head><body>' +
    '<div class="head"><div>' + logo + '<div class="co"><strong>' + esc(co.name || '') + '</strong>' +
      (co.address ? esc(co.address) + '<br/>' : '') +
      (co.phone ? 'Tél. ' + esc(co.phone) + '<br/>' : '') +
      (co.email ? esc(co.email) + '<br/>' : '') +
      (co.siret ? 'SIRET ' + esc(co.siret) : '') +
    '</div></div>' +
    '<div class="num"><h1>DEVIS</h1><div>N° ' + esc(q.number || '') + '</div><div>Date : ' + dt(q.created_at) + '</div>' +
      (q.valid_until ? '<div>Valable jusqu\'au ' + dt(q.valid_until) + '</div>' : '') + '</div></div>' +
    '<div class="grid">' +
      '<div class="box"><h3>Client</h3><div><strong>' + esc(((c.first_name || '') + ' ' + (c.last_name || '')).trim() || '—') + '</strong></div>' +
      (c.company ? '<div>' + esc(c.company) + '</div>' : '') +
      (c.address ? '<div>' + esc(c.address) + '</div>' : '') +
      (c.phone ? '<div>' + esc(c.phone) + '</div>' : '') +
      (c.email ? '<div>' + esc(c.email) + '</div>' : '') + '</div>' +
      '<div class="box"><h3>Chantier</h3><div><strong>' + esc(q.title || '—') + '</strong></div>' +
      (q.description ? '<div style="margin-top:6px;white-space:pre-line">' + esc(q.description) + '</div>' : '') + '</div>' +
    '</div>' +
    '<table><thead><tr><th style="width:70%">Désignation</th><th style="text-align:right">Montant</th></tr></thead>' +
    '<tbody><tr><td><strong>' + esc(q.title || 'Prestation') + '</strong>' +
      (q.description ? '<div style="color:#475569;margin-top:4px;white-space:pre-line">' + esc(q.description) + '</div>' : '') +
      '</td><td style="text-align:right;font-weight:700">' + eur2(q.amount_cents) + '</td></tr></tbody></table>' +
    '<div class="total"><div><span>Total</span>' + eur2(q.amount_cents) + '</div></div>' +
    '<div class="sign"><div>Date et signature du client<br/>« Bon pour accord »</div><div>Cachet et signature de l\'entreprise</div></div>' +
    '<div class="foot">' + esc(co.name || '') + (co.siret ? ' · SIRET ' + esc(co.siret) : '') + '</div>' +
    '<button class="btn" onclick="window.print()">Imprimer / PDF</button>' +
    '</body></html>';
  const w = window.open('', '_blank');
  if (!w) return toast('Autorisez les fenêtres pour ouvrir le devis.', true);
  w.document.open(); w.document.write(doc); w.document.close();
  setTimeout(function () { try { w.focus(); } catch (e) {} }, 300);
}


function drPrintClient(id) {
  var c = S.clients.filter(function (x) { return x.id === id; })[0];
  if (!c) return;
  var qs = S.quotes.filter(function (q) { return q.client_id === id; });
  var co = S.company || {};
  var logo = co.logo_url ? '<img src="' + co.logo_url + '" alt="logo"/>' : '';
  var signes = qs.filter(function (q) { return q.status === 'signe'; });
  var attente = qs.filter(function (q) { return ['envoye', 'attente', 'relance_programmee', 'interesse'].indexOf(q.status) >= 0; });
  var sum = function (list) { return list.reduce(function (a, q) { return a + Number(q.signed_amount_cents || q.amount_cents || 0); }, 0); };
  var labels = { brouillon: 'Brouillon', envoye: 'Envoyé', attente: 'En attente', relance_programmee: 'Relancé', interesse: 'Intéressé', signe: 'Signé', refuse: 'Refusé', expire: 'Expiré', archive: 'Archivé' };
  var rows = qs.slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  var doc = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"/><title>Relevé ' + esc(((c.first_name || '') + ' ' + (c.last_name || '')).trim()) + '</title>' +
    '<style>' +
    '@page{size:A4;margin:16mm}' +
    'body{font-family:Inter,Arial,Helvetica,sans-serif;color:#0F172A;margin:0;font-size:13px}' +
    '.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding-bottom:16px;border-bottom:2px solid #172554}' +
    '.head img{max-height:80px;max-width:220px;object-fit:contain}' +
    '.co{font-size:12px;color:#475569;line-height:1.5;margin-top:8px}' +
    '.co strong{display:block;font-size:16px;color:#172554;margin-bottom:4px}' +
    '.num{text-align:right}.num h1{font-size:22px;color:#172554;margin:0 0 4px;letter-spacing:.02em}.num div{font-size:12px;color:#475569}' +
    '.box{border:1px solid #E2E8F0;border-radius:10px;padding:12px 14px;margin:20px 0}' +
    '.box h3{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#64748B;margin:0 0 6px}' +
    '.kpis{display:flex;gap:12px;margin:16px 0}' +
    '.kpi{flex:1;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px}' +
    '.kpi span{display:block;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#64748B}' +
    '.kpi strong{display:block;font-size:17px;color:#172554;margin-top:3px}' +
    'table{width:100%;border-collapse:collapse;margin-top:8px}' +
    'th{background:#172554;color:#fff;text-align:left;font-size:11px;letter-spacing:.06em;text-transform:uppercase;padding:9px 10px}' +
    'td{padding:10px;border-bottom:1px solid #E2E8F0;vertical-align:top}' +
    '.r{text-align:right}' +
    '.foot{margin-top:28px;font-size:10.5px;color:#94A3B8;text-align:center}' +
    '.btn{position:fixed;right:18px;bottom:18px;background:#3B82F6;color:#fff;border:0;border-radius:10px;padding:12px 18px;font-size:14px;font-weight:700;cursor:pointer}' +
    '@media print{.btn{display:none}}' +
    '</style></head><body>' +
    '<div class="head"><div>' + logo + '<div class="co"><strong>' + esc(co.name || '') + '</strong>' +
      (co.address ? esc(co.address) + '<br/>' : '') +
      (co.phone ? 'Tél. ' + esc(co.phone) + '<br/>' : '') +
      (co.email ? esc(co.email) + '<br/>' : '') +
      (co.siret ? 'SIRET ' + esc(co.siret) : '') +
    '</div></div>' +
    '<div class="num"><h1>RELEVÉ CLIENT</h1><div>' + dt(new Date().toISOString()) + '</div></div></div>' +
    '<div class="box"><h3>Client</h3><div><strong>' + esc(((c.first_name || '') + ' ' + (c.last_name || '')).trim() || '—') + '</strong></div>' +
      (c.company ? '<div>' + esc(c.company) + '</div>' : '') +
      (c.address ? '<div>' + esc(c.address) + '</div>' : '') +
      (c.phone ? '<div>' + esc(c.phone) + '</div>' : '') +
      (c.email ? '<div>' + esc(c.email) + '</div>' : '') + '</div>' +
    '<div class="kpis"><div class="kpi"><span>Devis émis</span><strong>' + qs.length + '</strong></div>' +
      '<div class="kpi"><span>Montant signé</span><strong>' + eur2(sum(signes)) + '</strong></div>' +
      '<div class="kpi"><span>En attente</span><strong>' + eur2(sum(attente)) + '</strong></div></div>' +
    '<table><thead><tr><th>N°</th><th>Objet</th><th>Date</th><th class="r">Montant</th><th>Statut</th></tr></thead><tbody>' +
    (rows.length ? rows.map(function (q) { return '<tr><td>' + esc(q.number || '') + '</td><td>' + esc(q.title || '—') + '</td><td>' + dt(q.created_at) + '</td><td class="r">' + eur2(q.signed_amount_cents || q.amount_cents) + '</td><td>' + esc(labels[q.status] || q.status) + '</td></tr>'; }).join('') : '<tr><td colspan="5">Aucun devis pour ce client.</td></tr>') +
    '</tbody></table>' +
    '<div class="foot">' + esc(co.name || '') + (co.siret ? ' · SIRET ' + esc(co.siret) : '') + ' · Relevé établi le ' + dt(new Date().toISOString()) + '</div>' +
    '<button class="btn" onclick="window.print()">Imprimer / PDF</button>' +
    '</body></html>';
  var w = window.open('', '_blank');
  if (!w) return toast('Autorisez les fenêtres pour ouvrir le relevé.', true);
  w.document.open(); w.document.write(doc); w.document.close();
  setTimeout(function () { try { w.focus(); } catch (e) {} }, 300);
}
window.drPrintClient = drPrintClient;
window.drAdminLogin = drAdminLogin;
window.drAdminRefresh = drAdminRefresh;
window.drAdminLogout = drAdminLogout;
window.drPrintQuote = drPrintQuote;
window.drLogoRemove = drLogoRemove;

/* ---------- Devis en image (vrai document PNG) ---------- */
function drQuoteImage(id) {
  var q = S.quotes.filter(function (x) { return x.id === id; })[0];
  if (!q) return;
  var c = S.clients.filter(function (x) { return x.id === q.client_id; })[0] || {};
  var co = S.company || {};
  var W = 1240, H = 1754, L = 78, R = W - 78;
  var cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  var g = cv.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);

  function font(sz, w, fam) { g.font = (w || 400) + ' ' + sz + 'px ' + (fam || 'Arial, Helvetica, sans-serif'); }
  function text(s, x, y, sz, w, col, align) {
    font(sz, w); g.fillStyle = col || '#111111'; g.textAlign = align || 'left';
    g.fillText(String(s == null ? '' : s), x, y); g.textAlign = 'left';
  }
  function wrapT(s, x, y, maxW, sz, lh, w, col) {
    font(sz, w); g.fillStyle = col || '#555555';
    var words = String(s || '').split(/\s+/), line = '', yy = y;
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); yy += lh; line = words[i]; }
      else line = t;
    }
    if (line) g.fillText(line, x, yy);
    return yy;
  }
  function money(cents) { return ((Number(cents) || 0) / 100).toFixed(2).replace('.', ',') + ' \u20AC'; }
  function eur(v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',') + ' \u20AC'; }

  var ttc = (Number(q.amount_cents) || 0) / 100;
  var ht = ttc / 1.2;
  var tva = ttc - ht;

  function page(logoOff) {
    g.strokeStyle = '#111111'; g.lineWidth = 2;
    g.strokeRect(34, 34, W - 68, H - 68);

    // colonne entreprise
    var cy = logoOff ? 236 : 130;
    text(co.name || '', L, cy, 26, 700, '#111111');
    cy += 34;
    var infos = [];
    if (co.address) infos.push(co.address);
    if (co.phone) infos.push(co.phone);
    if (co.email) infos.push(co.email);
    if (co.website) infos.push(co.website.replace(/^https?:\/\//, ''));
    if (co.siret) infos.push('SIRET : ' + co.siret);
    for (var i = 0; i < infos.length; i++) { text(infos[i], L, cy, 17, 400, '#333333'); cy += 26; }

    // colonne droite
    text('DEVIS #' + (q.number || ''), R, 120, 34, 700, '#111111', 'right');
    if (q.created_at) text('Emission : ' + dt(q.created_at), R, 168, 16, 400, '#333333', 'right');
    if (q.valid_until) text('Echeance : ' + dt(q.valid_until), R, 194, 16, 400, '#333333', 'right');
    var cl = ((c.first_name || '') + ' ' + (c.last_name || '')).trim() || c.company || '\u2014';
    text(cl, R, 250, 22, 700, '#111111', 'right');
    if (c.phone) text(c.phone, R, 280, 17, 400, '#333333', 'right');
    else if (c.email) text(c.email, R, 280, 17, 400, '#333333', 'right');

    // tableau
    var ty = Math.max(cy + 40, 360);
    var hh = 46;
    g.fillStyle = '#0B1B39'; g.fillRect(L, ty, R - L, hh);
    text('ARTICLES & PRESTATIONS', L + 16, ty + 29, 13, 700, '#FFFFFF');
    text('QTE', 700, ty + 29, 13, 700, '#FFFFFF', 'right');
    text('PU HT', 810, ty + 29, 13, 700, '#FFFFFF', 'right');
    text('PU TTC', 920, ty + 29, 13, 700, '#FFFFFF', 'right');
    text('TVA', 1010, ty + 29, 13, 700, '#FFFFFF', 'right');
    text('TOTAL TTC', R - 16, ty + 29, 13, 700, '#FFFFFF', 'right');

    var ry = ty + hh;
    var label = q.title || 'Prestation';
    text(label, L + 16, ry + 34, 17, 600, '#111111');
    text('1', 700, ry + 34, 17, 400, '#111111', 'right');
    text(eur(ht), 810, ry + 34, 17, 400, '#111111', 'right');
    text(eur(ttc), 920, ry + 34, 17, 400, '#111111', 'right');
    text('20%', 1010, ry + 34, 17, 400, '#111111', 'right');
    text(eur(ttc), R - 16, ry + 34, 17, 600, '#111111', 'right');

    var dy = ry + 62;
    if (q.description) {
      dy = wrapT(q.description, L + 16, dy, R - L - 32, 15, 21, 400, '#555555') + 26;
    }
    g.strokeStyle = '#DDDDDD'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(L, dy - 8); g.lineTo(R, dy - 8); g.stroke();

    // totaux
    var txL = 800, txR = R - 16, tyy = dy + 40;
    function totRow(labelTxt, val, bold, colr) {
      text(labelTxt, txL, tyy, 15, bold ? 700 : 400, colr || '#333333');
      text(val, txR, tyy, 15, bold ? 700 : 400, colr || '#333333', 'right');
      tyy += 30;
    }
    totRow('TOTAL HT', eur(ht), true);
    totRow('Taux de TVA', '20%');
    totRow('TVA 20%', eur(tva));
    g.strokeStyle = '#111111'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(txL, tyy - 20); g.lineTo(txR, tyy - 20); g.stroke();
    totRow('TOTAL TTC', eur(ttc), true);

    tyy += 6;
    g.fillStyle = '#0B1B39'; g.fillRect(txL, tyy, txR - txL, 42);
    text('SOLDE TOTAL', txL + 12, tyy + 27, 15, 700, '#FFFFFF');
    text(eur(ttc), txR - 12, tyy + 27, 15, 700, '#FFFFFF', 'right');

    // conditions
    var my = tyy + 84;
    text('Modalites et conditions de reglement', L, my, 15, 700, '#111111');
    my += 26;
    my = wrapT('Paiement comptant a la signature du devis, ou selon les modalites convenues. Especes, virement bancaire ou carte bancaire.', L, my, R - L, 13.5, 19, 400, '#444444') + 34;
    text('Mentions obligatoires', L, my, 15, 700, '#111111');
    my += 26;
    my = wrapT('Devis valable ' + (q.valid_until ? 'jusqu\'au ' + dt(q.valid_until) : '30 jours') + '. Le client reconnait avoir pris connaissance des conditions ci-dessus. TVA au taux de 20% sauf mention contraire.', L, my, R - L, 13.5, 19, 400, '#444444') + 40;
    text('Merci de votre confiance !', L, my, 15, 600, '#111111');

    // pied
    var fy = H - 96;
    g.strokeStyle = '#DDDDDD'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(L, fy - 26); g.lineTo(R, fy - 26); g.stroke();
    var foot = [co.name, co.siret ? 'SIRET : ' + co.siret : '', co.website ? co.website.replace(/^https?:\/\//, '') : ''].filter(Boolean).join(' \u00B7 ');
    text(foot, L, fy, 12, 400, '#777777');
    text('1/1', R, fy, 12, 400, '#777777', 'right');
  }

  function finish() {
    var data = cv.toDataURL('image/png');
    var name = 'Devis-' + String(q.number || 'document').replace(/[^A-Za-z0-9_-]/g, '-') + '.png';
    modal('Devis ' + esc(q.number || '') + ' \u2014 image',
      '<p class="small muted" style="margin:0 0 12px">Document pret. Touchez \u00AB Enregistrer l\'image \u00BB ou appuyez longuement sur l\'apercu.</p>' +
      '<img src="' + data + '" alt="Devis" style="width:100%;display:block;border-radius:12px;border:1px solid rgba(0,0,0,.12)"/>',
      '<button class="btn" onclick="closeModal()">Fermer</button><a class="btn primary" download="' + name + '" href="' + data + '">Enregistrer l\'image</a>');
  }

  if (co.logo_url) {
    var im = new Image();
    im.onload = function () {
      var max = 100, w0 = im.width || max, h0 = im.height || max;
      var sc = Math.min(max / w0, max / h0);
      g.drawImage(im, L, 92, w0 * sc, h0 * sc);
      page(true); finish();
    };
    im.onerror = function () { page(false); finish(); };
    im.src = co.logo_url;
  } else { page(false); finish(); }
}
window.drQuoteImage = drQuoteImage;


/* ---------- Partager la relance via WhatsApp / e-mail ---------- */
function drShareQuote(id, chan) {
  var q = S.quotes.filter(function (x) { return x.id === id; })[0];
  if (!q) return;
  var c = S.clients.filter(function (x) { return x.id === q.client_id; })[0] || {};
  var co = S.company || {};
  var st = (S.steps || [])[0] || {};
  var tpl = st.template || 'Bonjour [Prénom], je reviens vers vous concernant le devis [Numéro]. Avez-vous pu l\'étudier ? [Signature entreprise]';
  var body = tpl
    .replace(/\[Prénom\]/g, c.first_name || '')
    .replace(/\[Nom\]/g, c.last_name || '')
    .replace(/\[Entreprise\]/g, co.name || '')
    .replace(/\[Numéro\]/g, q.number || '')
    .replace(/\[Montant\]/g, ((Number(q.amount_cents) || 0) / 100).toFixed(2).replace('.', ',') + ' €')
    .replace(/\[Date du devis\]/g, q.created_at ? dt(q.created_at) : '')
    .replace(/\[Chantier\]/g, q.title || '')
    .replace(/\[Signature entreprise\]/g, (S.settings && S.settings.signature) || co.signature || co.name || '');
  if (chan === 'wa') {
    var tel = String(c.phone || c.whatsapp || '').replace(/[^0-9]/g, '');
    if (!tel) return toast('Ajoutez le numéro WhatsApp du client.', true);
    if (tel.charAt(0) === '0') tel = '33' + tel.slice(1);
    window.open('https://wa.me/' + tel + '?text=' + encodeURIComponent(body), '_blank');
  } else {
    if (!c.email) return toast('Ajoutez l\'e-mail du client.', true);
    window.location.href = 'mailto:' + c.email + '?subject=' + encodeURIComponent('Devis ' + (q.number || '') + ' — ' + (co.name || '')) + '&body=' + encodeURIComponent(body);
  }
}
/* ---------- Copier le récapitulatif d'un devis ---------- */
function drCopyQuoteRecap(id) {
  var q = S.quotes.filter(function (x) { return x.id === id; })[0];
  if (!q) return;
  var c = S.clients.filter(function (x) { return x.id === q.client_id; })[0] || {};
  var co = S.company || {};
  var lines = [];
  lines.push('Devis ' + (q.number || '') + (co.name ? ' — ' + co.name : ''));
  var who = [c.first_name, c.last_name].filter(Boolean).join(' ').trim();
  lines.push('Client : ' + (who || '—') + (c.phone ? ' (' + c.phone + ')' : ''));
  if (q.title) lines.push('Chantier : ' + q.title);
  lines.push('Montant : ' + ((Number(q.amount_cents) || 0) / 100).toFixed(2).replace('.', ',') + ' €');
  lines.push('Statut : ' + (DR_STATUS_FR[q.status] || q.status || '—'));
  if (q.sent_on) lines.push('Envoyé le : ' + dt(q.sent_on));
  if (q.valid_until) lines.push('Valable jusqu\'au : ' + dt(q.valid_until));
  var nx = nextScheduled(id);
  if (nx) lines.push('Prochaine relance : ' + dts(nx.send_at) + ' (' + String(nx.channel || '').toUpperCase() + ')');
  drCopyText(lines.join('\n'), 'Récapitulatif du devis copié.');
}
function drCopyQuoteNumber(id) {
  const q = S.quotes.filter(function (x) { return x.id === id; })[0];
  if (!q || !q.number) return;
  drCopyText(String(q.number), 'N° de devis copié.');
}
function drCopyQuoteList() {
  const list = window.__drQuoteList || [];
  if (!list.length) { drCopyText('', 'Aucun devis à copier.'); return; }
  const lines = list.slice(0, 80).map(function (x) {
    return x.number + ' · ' + quoteClient(x) + ' · ' + eur2(x.amount_cents) + (x.title ? ' · ' + x.title : '');
  });
  drCopyText(lines.join('\n'), lines.length + ' devis copiés.');
}
window.drCopyQuoteList = drCopyQuoteList;
window.drCopyQuoteRecap = drCopyQuoteRecap;

window.drShareQuote = drShareQuote;

/* Bouton retour en haut */
(function () {
  var btn = null;
  function ensure() {
    if (btn) return btn;
    btn = document.createElement('button');
    btn.id = 'dr-top';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Revenir en haut de la page');
    btn.innerHTML = '&#8593;';
    btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(btn);
    return btn;
  }
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var el2 = ensure();
    el2.classList.toggle('on', y > 640);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('DOMContentLoaded', onScroll);
  setTimeout(onScroll, 800);
})();



/* Aide raccourcis clavier */
function drShortcutsModal() {
  var rows = [
    ['N', 'Nouveau devis'],
    ['C', 'Nouveau client'],
    ['/', 'Rechercher dans la liste'],
    ['?', 'Afficher ces raccourcis'],
    ['Echap', 'Fermer la fenetre ouverte']
  ];
  var html = rows.map(function (r) {
    return '<div style="display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #F1F5F9"><span class="small">' + r[1] + '</span><kbd style="font-family:inherit;font-size:12px;font-weight:600;padding:2px 8px;border:1px solid #E2E8F0;border-radius:6px;background:#F8FAFC;color:#0F172A">' + r[0] + '</kbd></div>';
  }).join('');
  modal('Raccourcis clavier',
    '<p class="small muted" style="margin:0 0 10px">Disponibles quand aucune fenetre n\u2019est ouverte et quand le curseur n\u2019est pas dans un champ.</p>' + html,
    '<button class="btn primary" type="button" onclick="closeModal()">Fermer</button>');
}
window.drShortcutsModal = drShortcutsModal;

/* Fermer les fenetres avec la touche Echap */
document.addEventListener('keydown', function (e) {
  var root = document.getElementById('modal-root');
  var modalOpen = !!(root && root.innerHTML.trim());
  if (e.key === 'Escape') { if (modalOpen) closeModal(); return; }
  if (modalOpen || e.ctrlKey || e.metaKey || e.altKey) return;
  var t = e.target || {};
  var tag = String(t.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return;
  if (e.key === '?') { e.preventDefault(); drShortcutsModal(); return; }
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); quoteModal(); return; }
  if (e.key === 'c' || e.key === 'C') { e.preventDefault(); clientModal(); return; }
  if (e.key === '/') {
    var sEl = document.querySelector('#quote-search, #client-search');
    if (sEl) { e.preventDefault(); sEl.focus(); if (sEl.select) sEl.select(); }
  }
});

function drAdminFilter(v){
  const q=(v||'').trim().toLowerCase();
  document.querySelectorAll('#root table tbody tr').forEach(function(tr){
    const s=(tr.getAttribute('data-s')||'').toLowerCase();
    tr.style.display=(!q||s.indexOf(q)>=0)?'':'none';
  });
}

function drCopyQuoteMessage(id) {
  var q = S.quotes.filter(function (x) { return x.id === id; })[0];
  if (!q) return;
  var c = S.clients.filter(function (x) { return x.id === q.client_id; })[0] || {};
  var co = S.company || {};
  var st = (S.steps || [])[0] || {};
  var tpl = st.template || "Bonjour [Prénom], je reviens vers vous concernant le devis [Numéro]. Avez-vous pu l'étudier ? [Signature entreprise]";
  var body = tpl
    .replace(/\[Prénom\]/g, c.first_name || '')
    .replace(/\[Nom\]/g, c.last_name || '')
    .replace(/\[Entreprise\]/g, co.name || '')
    .replace(/\[Numéro\]/g, q.number || '')
    .replace(/\[Montant\]/g, ((Number(q.amount_cents) || 0) / 100).toFixed(2).replace('.', ',') + ' €')
    .replace(/\[Date du devis\]/g, q.created_at ? dt(q.created_at) : '')
    .replace(/\[Chantier\]/g, q.title || '')
    .replace(/\[Signature entreprise\]/g, (S.settings && S.settings.signature) || co.signature || co.name || '');
  drCopyText(body, 'Message du devis copié');
}
window.drCopyQuoteMessage = drCopyQuoteMessage;
