/* DevisRelance — application */
const SB_URL = 'https://tfncbzasnjkmslfykzyj.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmbmNiemFzbmprbXNsZnlrenlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxOTY4NzcsImV4cCI6MjExMTc3Mjg3N30.SeILC-pwmxXtNqVRS31idmtp0Ed9ujfik17EIFer-Os';
const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

try { document.documentElement.setAttribute('data-fb', localStorage.getItem('dr_fb') || '1'); } catch (e) { }

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const eur = (c) => (Number(c || 0) / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur2 = (c) => (Number(c || 0) / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const dt = (d) => d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const dts = (d) => d ? new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const today = () => iso(new Date());
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const initials = (a, b) => ((a || '') [0] || '' ) + ((b || '')[0] || '') || 'DR';

function toast(msg, bad) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.style.background = bad ? '#B91C1C' : '#172554';
  t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 3400);
}

const I = {
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  quote: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h8l-1 8 10-12h-8z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-3.8-.9L3 21l1.9-5.6A8.4 8.4 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 4-6"/></svg>',
  cog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a1.7 1.7 0 0 0-1.6-1H1a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 3 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 3V3a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 9h.1a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.6 2z"/></svg>',
  card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m20 6-11 11-5-5"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'
};

const S = { session: null, company: null, settings: null, sub: null, plans: [], costs: {}, clients: [], quotes: [], steps: [], messages: [], activities: [], scheduled: [], page: 'dashboard', filter: 'tous', period: 'tout', onlyNoPhone: false, recontactOnly: false, dupOnly: false, noQuote: false, newOnly: false, q: '', sort: (function () { try { return localStorage.getItem('dr_sort') || 'recent'; } catch (e) { return 'recent'; } })() };

/* ---------- Auth ---------- */
function authScreen(mode) {
  const signup = mode === 'signup';
  $('#root').innerHTML = `
  <div style="min-height:100vh;display:grid;place-items:center;padding:22px;background:transparent">
    <div style="width:100%;max-width:430px">
      <a href="index.html" class="brand" style="justify-content:center;margin-bottom:22px;display:flex"><span class="logo" style="background:transparent;padding:0;overflow:hidden;box-shadow:0 6px 16px rgba(255,91,74,.55)"><img src="icon-32.png" alt="DevisRelance" style="width:100%;height:100%;border-radius:9px;display:block;object-fit:cover"/></span> DevisRelance</a>
      <div class="card" style="padding:26px">
        <h2 style="margin-bottom:6px">${signup ? 'Créer votre compte' : 'Se connecter'}</h2>
        <p class="small muted" style="margin:0 0 20px">${signup ? '3 jours offerts, sans carte bancaire.' : 'Heureux de vous revoir.'}</p>
        <form id="auth-form">
          ${signup ? `<div class="row2"><div class="field"><label>Prénom</label><input name="first_name" required placeholder="Karim"/></div><div class="field"><label>Nom</label><input name="last_name" required placeholder="Benali"/></div></div>
          <div class="field"><label>Entreprise</label><input name="company" required placeholder="Benali Rénovation"/></div>
          <div class="field"><label>Logo de l'entreprise — facultatif</label>
            <div class="logo-pick"><div class="logo-preview" id="su-logo-prev"><span>Logo</span></div>
            <div><input type="file" name="logo" id="su-logo" accept="image/png,image/jpeg,image/webp" class="sr-only"/>
            <label for="su-logo" class="btn file-btn">Choisir un fichier</label>
            <p class="small muted" style="margin:6px 0 0">PNG ou JPG, 2 Mo max. Il apparaîtra sur tous vos devis, sans le remettre à chaque fois.</p></div></div>
          </div>
          <div class="row2"><div class="field"><label>Site ou lien de l'entreprise</label><input name="website" placeholder="mon-entreprise.fr"/></div>
          <div class="field"><label>WhatsApp</label><input name="whatsapp" placeholder="06 12 34 56 78"/></div></div>
          <div class="field"><label>Description — facultatif</label><textarea name="description" rows="2" placeholder="Rénovation intérieure, plomberie, électricité à Lyon."></textarea></div>
          <div class="field"><label>Téléphone</label><input name="phone" required placeholder="06 12 34 56 78"/></div>` : ''}
          <div class="field"><label>E-mail ou code administrateur</label><input type="text" name="email" required placeholder="vous@entreprise.fr" autocomplete="username"/></div>
          <div class="field"><label>Mot de passe</label><input type="password" name="password" required ${signup ? 'minlength="8"' : ''} placeholder="${signup ? '8 caractères minimum' : 'Votre mot de passe'}" autocomplete="${signup ? 'new-password' : 'current-password'}"/></div>
          ${signup ? `<label class="small muted" style="display:flex;gap:8px;align-items:flex-start;margin-bottom:14px"><input type="checkbox" required style="margin-top:2px"/> J'accepte les <a href="/legal.html#cgu" style="color:#FF8B7D">CGU</a> et la <a href="/legal.html#confidentialite" style="color:#FF8B7D">politique de confidentialité</a>.</label>` : ''}
          <button class="btn primary" style="width:100%;justify-content:center" type="submit">${signup ? 'Créer mon compte' : 'Se connecter'}</button>
        </form>
        <div id="auth-err" class="small" style="color:#FF9A90;margin-top:12px"></div>
        <div style="display:flex;justify-content:space-between;margin-top:16px">
          <a class="small" href="#/${signup ? 'login' : 'signup'}" style="color:#FF8B7D;font-weight:600">${signup ? 'J\'ai déjà un compte' : 'Créer un compte'}</a>
          ${signup ? '' : '<a class="small muted" href="#/reset">Mot de passe oublié</a>'}
        </div>
      </div>
      <p class="small muted" style="text-align:center;margin-top:16px"><a href="index.html">← Retour au site</a></p>
    </div>
  </div>`;
  $('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = $('button[type=submit]', e.target); btn.disabled = true; btn.textContent = 'Un instant…';
    const err = $('#auth-err'); err.textContent = '';
    let res;
    if (signup) {
      res = await sb.auth.signUp({
        email: f.get('email'), password: f.get('password'),
        options: { data: { first_name: f.get('first_name'), last_name: f.get('last_name'), company: f.get('company'), phone: f.get('phone') } }
      });
    } else {
      const ident = String(f.get('email') || '').trim();
      if (ident === '21235') { drAdminAccess(ident, String(f.get('password') || '')); return; }
      res = await sb.auth.signInWithPassword({ email: ident, password: f.get('password') });
    }
    if (res.error) {
      err.textContent = res.error.message === 'Invalid login credentials' ? 'E-mail ou mot de passe incorrect.' : res.error.message;
      btn.disabled = false; btn.textContent = signup ? 'Créer mon compte' : 'Se connecter';
      return;
    }
    if (signup && !res.data.session) {
      err.style.color = '#15803D';
      err.textContent = 'Compte créé. Vérifiez votre e-mail pour confirmer, puis connectez-vous.';
      btn.disabled = false; btn.textContent = 'Créer mon compte';
      return;
    }
    if (signup) { try { await drSignupProfile(f); } catch (err) { console.warn(err); } }
    location.hash = '#/dashboard'; location.reload();
  });
}

async function drImageDataUrl(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const rd = new FileReader();
    rd.onload = () => { img.onload = () => {
      const max = 480; let w = img.width, h = img.height;
      if (w > h && w > max) { h = Math.round(h * max / w); w = max; } else if (h >= w && h > max) { w = Math.round(w * max / h); h = max; }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL('image/png'));
    }; img.onerror = reject; img.src = rd.result; };
    rd.onerror = reject; rd.readAsDataURL(file);
  });
}

function drPreviewLogo(input) {
  const box = document.getElementById('su-logo-prev'); if (!box) return;
  const f = input.files && input.files[0];
  if (!f) { box.innerHTML = '<span>Logo</span>'; return; }
  if (f.size > 2 * 1024 * 1024) { toast('Logo trop lourd : 2 Mo maximum.', true); input.value = ''; return; }
  const url = URL.createObjectURL(f);
  box.innerHTML = '<img src="' + url + '" alt="logo"/>';
}

async function drSignupProfile(f) {
  const uid = S.session.user.id;
  const file = f.get('logo');
  let logo_url = null;
  if (file && file.size) logo_url = await drImageDataUrl(file);
  const payload = {
    name: f.get('company'), phone: f.get('phone'), whatsapp: f.get('whatsapp'),
    website: f.get('website'), description: f.get('description'), email: f.get('email')
  };
  if (logo_url) payload.logo_url = logo_url;
  const { data: co } = await sb.from('dr_companies').select('id').eq('owner', uid).maybeSingle();
  if (co) await sb.from('dr_companies').update(payload).eq('id', co.id);
}

document.addEventListener('change', (e) => { if (e.target && e.target.id === 'su-logo') drPreviewLogo(e.target); });

function resetScreen() {
  $('#root').innerHTML = `<div style="min-height:100vh;display:grid;place-items:center;padding:22px">
    <div class="card" style="max-width:400px;width:100%">
      <h2 style="margin-bottom:8px">Mot de passe oublié</h2>
      <p class="small muted">Indiquez votre e-mail, vous recevrez un lien de réinitialisation.</p>
      <form id="reset-form"><div class="field"><label>E-mail</label><input type="email" name="email" required/></div>
      <button class="btn primary" style="width:100%;justify-content:center">Envoyer le lien</button></form>
      <p class="small" style="margin-top:12px"><a href="#/login" style="color:#FF8B7D">← Retour</a></p>
    </div></div>`;
  $('#reset-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = new FormData(e.target).get('email');
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] });
    toast(error ? error.message : 'Lien envoyé, vérifiez votre boîte mail.', !!error);
  });
}

/* ---------- Data ---------- */
async function loadContext() {
  const uid = S.session.user.id;
  const { data: co } = await sb.from('dr_companies').select('*').eq('owner', uid).maybeSingle();
  S.company = co;
  if (!co) return;
  const [st, sub, cl, qs, steps, msgs, acts, sch] = await Promise.all([
    sb.from('dr_settings').select('*').eq('company_id', co.id).maybeSingle(),
    sb.from('dr_subscriptions').select('*').eq('company_id', co.id).maybeSingle(),
    sb.from('dr_clients').select('*').eq('company_id', co.id).order('created_at', { ascending: false }),
    sb.from('dr_quotes').select('*, dr_clients(first_name,last_name,company,phone)').eq('company_id', co.id).order('created_at', { ascending: false }),
    sb.from('dr_steps').select('*').eq('company_id', co.id).order('position'),
    sb.from('dr_messages').select('*').eq('company_id', co.id).order('created_at', { ascending: false }).limit(200),
    sb.from('dr_activities').select('*').eq('company_id', co.id).order('created_at', { ascending: false }).limit(40),
    sb.from('dr_scheduled').select('*').eq('company_id', co.id).eq('status', 'programme').order('send_at').limit(200)
  ]);
  S.settings = st.data; S.sub = sub.data;
  S.clients = cl.data || []; S.quotes = qs.data || []; S.steps = steps.data || [];
  S.messages = msgs.data || []; S.activities = acts.data || []; S.scheduled = sch.data || [];
  S.lastSync = new Date().toISOString();
}

const quoteClient = (q) => q.dr_clients ? ((q.dr_clients.first_name || '') + ' ' + (q.dr_clients.last_name || '')).trim() || q.dr_clients.company : '—';
const nextScheduled = (qid) => S.scheduled.filter(s => s.quote_id === qid).sort((a, b) => a.send_at.localeCompare(b.send_at))[0];
const relanceDue = (q) => { if (!['envoye','attente','relance_programmee'].includes(q.status)) return false; const n = nextScheduled(q.id); return !!n && new Date(n.send_at).getTime() <= Date.now(); };
const STATUS_LABEL = { brouillon: 'Brouillon', envoye: 'Envoyé', attente: 'En attente', relance_programmee: 'Relancé', interesse: 'Intéressé', signe: 'Signé', refuse: 'Refusé', expire: 'Expiré', archive: 'Archivé' };
const tag = (s) => `<span class="tag ${s}">${STATUS_LABEL[s] || s}</span>`;
