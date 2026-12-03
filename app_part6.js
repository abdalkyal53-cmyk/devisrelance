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
  const ligneCo = (c) => `<tr>
      <td><strong>${esc(c.name || '—')}</strong><div class="small muted">${esc(c.email || '—')}</div></td>
      <td class="t-right">${c.quotes || 0}</td>
      <td class="t-right">${c.signed || 0}</td>
      <td class="t-right">${eur2(c.amount_cents || 0)}</td>
      <td class="t-right small muted">${dt(c.created_at)}</td>
    </tr>`;
  const ligneQ = (q) => `<tr>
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
          <button class="btn" style="background:#1E293B;color:#E2E8F0;border-color:#334155" onclick="drAdminRefresh()">Actualiser</button>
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
  var W = 1240, H = 1754, PAD = 88;
  var cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  var g = cv.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#F0473A'; g.fillRect(0, 0, W, 12);

  function font(sz, w) { g.font = (w || 500) + ' ' + sz + 'px Inter, Helvetica, Arial, sans-serif'; }
  function text(s, x, y, sz, w, col, align) {
    font(sz, w); g.fillStyle = col || '#12100E'; g.textAlign = align || 'left';
    g.fillText(String(s == null ? '' : s), x, y); g.textAlign = 'left';
  }
  function wrapT(s, x, y, maxW, sz, lh, w, col) {
    font(sz, w); g.fillStyle = col || '#5C534C';
    var words = String(s || '').split(/\s+/), line = '', yy = y;
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); yy += lh; line = words[i]; }
      else line = t;
    }
    if (line) g.fillText(line, x, yy);
    return yy;
  }
  function rrect(x, y, w, h, r, fill, stroke) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
  }
  function money(cents) { return ((Number(cents) || 0) / 100).toFixed(2).replace('.', ',') + ' \u20AC'; }

  var y = PAD + 24;

  function body(off) {
    var cx = PAD + off;
    var yy = y + 34;
    if (co.name) { text(co.name, cx, yy, 34, 800, '#12100E'); yy += 34; }
    var lines = [];
    if (co.address) lines.push(co.address);
    if (co.phone) lines.push('Tél. ' + co.phone);
    if (co.email) lines.push(co.email);
    if (co.website) lines.push(co.website.replace(/^https?:\/\//, ''));
    if (co.siret) lines.push('SIRET ' + co.siret);
    for (var i = 0; i < lines.length && i < 6; i++) { text(lines[i], cx, yy, 20, 400, '#6B6259'); yy += 27; }

    // bloc droit
    text('DEVIS', W - PAD, y + 56, 52, 800, '#F0473A', 'right');
    text('N° ' + (q.number || ''), W - PAD, y + 96, 24, 700, '#12100E', 'right');
    if (q.created_at) text('Date : ' + dt(q.created_at), W - PAD, y + 130, 20, 400, '#6B6259', 'right');
    if (q.valid_until) text("Valable jusqu'au " + dt(q.valid_until), W - PAD, y + 160, 20, 400, '#6B6259', 'right');

    var lineY = Math.max(yy, y + 190) + 18;
    g.strokeStyle = '#EADFD6'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(PAD, lineY); g.lineTo(W - PAD, lineY); g.stroke();

    // client
    var by = lineY + 34;
    rrect(PAD, by, W - PAD * 2, 150, 16, '#FBF7F4', '#EFE3D9');
    text('CLIENT', PAD + 26, by + 40, 16, 700, '#A2897C');
    var cl = ((c.first_name || '') + ' ' + (c.last_name || '')).trim();
    text(cl || '—', PAD + 26, by + 78, 26, 700, '#12100E');
    var sub = [c.company, c.address, c.phone, c.email].filter(Boolean).join(' · ');
    wrapT(sub, PAD + 26, by + 112, W - PAD * 2 - 60, 19, 25, 400, '#6B6259');

    // tableau
    var ty = by + 200;
    rrect(PAD, ty, W - PAD * 2, 54, 12, '#F0473A');
    text('DÉSIGNATION', PAD + 24, ty + 35, 18, 700, '#FFFFFF');
    text('QTÉ', W - PAD - 300, ty + 35, 18, 700, '#FFFFFF', 'right');
    text('MONTANT', W - PAD - 24, ty + 35, 18, 700, '#FFFFFF', 'right');

    var ry = ty + 54;
    text(q.title || 'Prestation', PAD + 24, ry + 46, 22, 600, '#12100E');
    text('1', W - PAD - 300, ry + 46, 22, 500, '#12100E', 'right');
    text(money(q.amount_cents), W - PAD - 24, ry + 46, 22, 700, '#12100E', 'right');
    g.strokeStyle = '#F0E7DF'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(PAD, ry + 72); g.lineTo(W - PAD, ry + 72); g.stroke();

    // total
    var tt = ry + 118;
    rrect(W - PAD - 400, tt, 400, 100, 16, '#141110');
    text('TOTAL DU DEVIS', W - PAD - 376, tt + 40, 16, 700, '#B9A79B');
    text(money(q.amount_cents), W - PAD - 24, tt + 82, 34, 800, '#FFF7F3', 'right');

    // validité + signature
    var sy = tt + 170;
    text('Bon pour accord', PAD, sy, 20, 700, '#12100E');
    text('Date et signature du client', PAD, sy + 30, 18, 400, '#8A8078');
    g.strokeStyle = '#D8CCC3'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(PAD, sy + 130); g.lineTo(PAD + 380, sy + 130); g.stroke();
    if (co.signature) { wrapT(co.signature, W - PAD - 380, sy, 380, 18, 24, 400, '#6B6259'); }

    text('Devis généré avec DevisRelance', W / 2, H - 70, 16, 500, '#B7A79C', 'center');
  }

  if (co.logo_url) {
    var im = new Image();
    im.onload = function () { g.drawImage(im, PAD, y - 12, 118, 118); body(150); finish(); };
    im.onerror = function () { body(0); finish(); };
    im.src = co.logo_url;
  } else { body(0); finish(); }

  function finish() {
    var data = cv.toDataURL('image/png');
    var name = 'Devis-' + String(q.number || 'document').replace(/[^A-Za-z0-9_-]/g, '-') + '.png';
    modal('Devis ' + esc(q.number || '') + ' — image', 
      '<p class="small muted" style="margin:0 0 12px">Document prêt. Touchez « Enregistrer l\'image » ou appuyez longuement sur l\'aperçu.</p>' +
      '<img src="' + data + '" alt="Devis" style="width:100%;display:block;border-radius:12px;border:1px solid rgba(0,0,0,.12)"/>',
      '<button class="btn" onclick="closeModal()">Fermer</button><a class="btn primary" download="' + name + '" href="' + data + '">Enregistrer l\'image</a>');
  }
}

window.drQuoteImage = drQuoteImage;
