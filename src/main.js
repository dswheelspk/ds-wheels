import { createClient } from '@supabase/supabase-js';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;
const app = document.querySelector('#app');

let session = null;
let isAdmin = false;
let currentAds = [];

const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));

function shell(content) {
  app.innerHTML = `
    <header class="top"><a class="brand" href="#" id="home">DS <span>WHEELS</span></a>
      <small>BUY • SELL • CONNECT</small>
      <nav>
        <button class="link" id="browse">Browse</button>
        ${session ? '<button class="link" id="post">Post an ad</button>' : ''}
        ${session && isAdmin ? '<button class="link" id="admin">Admin</button>' : ''}
        ${session ? '<button class="outline" id="logout">Log out</button>' : '<button class="outline" id="account">Login / Register</button>'}
      </nav>
    </header>
    <main>${content}</main>
    <footer>DS Wheels · Pakistan's vehicle marketplace</footer>`;
  document.querySelector('#home')?.addEventListener('click', e => {e.preventDefault(); showHome();});
  document.querySelector('#browse')?.addEventListener('click', showBrowse);
  document.querySelector('#post')?.addEventListener('click', showPost);
  document.querySelector('#admin')?.addEventListener('click', showAdmin);
  document.querySelector('#account')?.addEventListener('click', showAuth);
  document.querySelector('#logout')?.addEventListener('click', logout);
}

function notice(msg, bad=false) {
  const el = document.querySelector('#notice');
  if (el) { el.textContent = msg; el.className = bad ? 'notice bad' : 'notice'; }
}

function showHome() {
  shell(`<section class="hero">
    <p class="eyebrow">PAKISTAN'S ONLINE VEHICLE MARKETPLACE</p>
    <h1>Find your next ride.</h1>
    <p>Buy and sell cars, motorcycles, spare parts and accessories.</p>
    <div class="actions"><button class="primary" id="heroBrowse">Explore listings</button>
    <button class="light" id="heroPost">Post your ad</button></div>
  </section>
  <section class="categories">
    <article>🚘<b>Cars</b><span>New & used vehicles</span></article>
    <article>🏍️<b>Motorcycles</b><span>All makes and models</span></article>
    <article>⚙️<b>Spare Parts</b><span>Parts and components</span></article>
    <article>✨<b>Accessories</b><span>Vehicle accessories</span></article>
  </section>
  <section class="section-head"><div><p class="eyebrow">MARKETPLACE</p><h2>Recently approved ads</h2></div></section>
  <div id="notice" class="notice"></div><div id="ads" class="ad-grid">Loading listings…</div>`);
  document.querySelector('#heroBrowse').onclick = showBrowse;
  document.querySelector('#heroPost').onclick = () => session ? showPost() : showAuth();
  loadAds();
}

async function loadAds(filters={}) {
  const target = document.querySelector('#ads');
  if (!target) return;
  if (!supabase) { target.innerHTML = '<p class="muted">Connect your Supabase project using the .env file to load real listings.</p>'; return; }
  let q = supabase.from('ads').select('*').eq('status','approved').order('created_at',{ascending:false});
  if (filters.category) q = q.eq('category', filters.category);
  if (filters.city) q = q.ilike('city', `%${filters.city}%`);
  if (filters.search) q = q.or(`title.ilike.%${filters.search}%,brand.ilike.%${filters.search}%,model.ilike.%${filters.search}%`);
  const {data,error} = await q.limit(60);
  if (error) { target.innerHTML = `<p class="notice bad">${esc(error.message)}</p>`; return; }
  currentAds = data || [];
  target.innerHTML = currentAds.length ? currentAds.map(adCard).join('') : '<p class="muted">No approved ads yet. Be the first to post.</p>';
}

function adCard(ad) {
  const price = ad.price ? `Rs. ${Number(ad.price).toLocaleString('en-PK')}` : 'Price on request';
  return `<article class="ad-card"><div class="photo">${ad.image_urls?.length ? '📷' : '🚘'}</div>
    <div class="ad-info"><span class="tag">${esc(ad.category)}</span><h3>${esc(ad.title)}</h3>
    <b class="price">${esc(price)}</b><p>${esc([ad.city,ad.year,ad.mileage_km ? `${Number(ad.mileage_km).toLocaleString()} km` : ''].filter(Boolean).join(' · '))}</p>
    <p class="muted">${esc([ad.brand,ad.model,ad.variant].filter(Boolean).join(' '))}</p>
    <a class="phone" href="tel:${encodeURIComponent(ad.phone || '')}">Call seller</a></div></article>`;
}

function showBrowse() {
  shell(`<section class="page"><p class="eyebrow">DISCOVER</p><h1>Browse vehicles & parts</h1>
    <div class="filters"><input id="search" placeholder="Search brand, model or title">
    <select id="category"><option value="">All categories</option><option>Cars</option><option>Motorcycles</option><option>Spare Parts</option><option>Accessories</option></select>
    <input id="city" placeholder="City"><button class="primary" id="filter">Search</button></div>
    <div id="ads" class="ad-grid">Loading…</div></section>`);
  document.querySelector('#filter').onclick = () => loadAds({
    search: document.querySelector('#search').value.trim(),
    category: document.querySelector('#category').value,
    city: document.querySelector('#city').value.trim()
  });
  loadAds();
}

function showAuth() {
  shell(`<section class="form-wrap"><p class="eyebrow">YOUR DS WHEELS ACCOUNT</p><h1>Login or register</h1>
    <div class="tabs"><button id="loginTab" class="tab active">Login</button><button id="signupTab" class="tab">Create account</button></div>
    <form id="authForm"><label>Email<input type="email" id="email" required autocomplete="email"></label>
    <label>Password<input type="password" id="password" required minlength="6" autocomplete="current-password"></label>
    <button class="primary full" type="submit">Login</button></form><div id="notice" class="notice"></div>
    <p class="muted small">Admin and customer use the same secure sign-in. Admin features appear only for an account authorized by the project owner.</p></section>`);
  let mode = 'login';
  const form = document.querySelector('#authForm');
  const loginTab = document.querySelector('#loginTab');
  const signupTab = document.querySelector('#signupTab');
  function setMode(next) {
    mode = next;
    loginTab.classList.toggle('active', mode==='login');
    signupTab.classList.toggle('active', mode==='signup');
    form.querySelector('button[type=submit]').textContent = mode==='login' ? 'Login' : 'Create account';
  }
  loginTab.onclick = () => setMode('login');
  signupTab.onclick = () => setMode('signup');
  form.onsubmit = async e => {
    e.preventDefault();
    const email = document.querySelector('#email').value.trim();
    const password = document.querySelector('#password').value;
    const result = mode==='login'
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password});
    if (result.error) return notice(result.error.message,true);
    if (mode==='signup' && !result.data.session) return notice('Account created. Check your email to confirm, then log in.');
    await refreshSession();
    showHome();
  };
}

function showPost() {
  if (!session) return showAuth();
  shell(`<section class="page"><p class="eyebrow">SELL ON DS WHEELS</p><h1>Post your ad</h1>
    <p class="muted">Your ad stays pending until the admin reviews and approves it.</p>
    <form id="adForm" class="form-grid">
      <label>Category<select id="category" required><option value="">Choose</option><option>Cars</option><option>Motorcycles</option><option>Spare Parts</option><option>Accessories</option></select></label>
      <label>Ad title<input id="title" required maxlength="120" placeholder="e.g. Toyota Corolla GLi 2018"></label>
      <label>Brand<input id="brand" placeholder="Any Pakistani-market brand"></label>
      <label>Model<input id="model" placeholder="Enter model"></label>
      <label>Variant<input id="variant"></label>
      <label>Year<input id="year" type="number" min="1950" max="2035"></label>
      <label>City<input id="city" required></label>
      <label>Price (PKR)<input id="price" type="number" min="0"></label>
      <label>Mileage (km)<input id="mileage" type="number" min="0"></label>
      <label>Engine (cc)<input id="engine" type="number" min="0"></label>
      <label>Transmission<input id="transmission" placeholder="Manual / Automatic / AGS"></label>
      <label>Fuel type<input id="fuel" placeholder="Petrol / Diesel / Hybrid / Electric"></label>
      <label>Condition<input id="condition" placeholder="New / Used"></label>
      <label>Phone<input id="phone" type="tel" required></label>
      <label class="wide">Description<textarea id="description" rows="4"></textarea></label>
      <label class="wide">Vehicle photos (up to 8)<input id="photos" type="file" accept="image/*" multiple></label>
      <button class="primary wide" type="submit">Submit for approval</button>
    </form><div id="notice" class="notice"></div></section>`);
  document.querySelector('#adForm').onsubmit = submitAd;
}

async function submitAd(e) {
  e.preventDefault();
  const val = id => document.getElementById(id).value.trim();
  const files = [...document.querySelector('#photos').files].slice(0,8);
  const payload = {
    user_id: session.user.id, category: val('category'), title: val('title'),
    brand: val('brand') || null, model: val('model') || null, variant: val('variant') || null,
    year: val('year') ? Number(val('year')) : null, city: val('city'),
    price: val('price') ? Number(val('price')) : null, mileage_km: val('mileage') ? Number(val('mileage')) : null,
    engine_cc: val('engine') ? Number(val('engine')) : null, transmission: val('transmission') || null,
    fuel_type: val('fuel') || null, condition: val('condition') || null,
    phone: val('phone'), description: val('description'), status: 'pending', image_urls: []
  };
  const {data:ad,error} = await supabase.from('ads').insert(payload).select().single();
  if (error) return notice(error.message,true);
  const paths = [];
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
    const path = `${session.user.id}/${ad.id}/${crypto.randomUUID()}-${safeName}`;
    const up = await supabase.storage.from('vehicle-images').upload(path,file,{upsert:false});
    if (up.error) return notice(`Ad saved as pending, but a photo upload failed: ${up.error.message}`,true);
    paths.push(path);
  }
  if (paths.length) {
    const update = await supabase.from('ads').update({image_urls:paths}).eq('id',ad.id).eq('user_id',session.user.id);
    if (update.error) return notice(`Ad saved, but photo paths could not be saved: ${update.error.message}`,true);
  }
  notice('Your ad has been submitted for admin approval.');
  e.target.reset();
}

async function showAdmin() {
  if (!session || !isAdmin) return showHome();
  shell(`<section class="page"><p class="eyebrow">PRIVATE ADMIN AREA</p><h1>Ad moderation</h1>
    <div class="filters"><select id="status"><option>pending</option><option>approved</option><option>rejected</option></select><button class="primary" id="reload">Load ads</button></div>
    <div id="notice" class="notice"></div><div id="adminAds" class="admin-list">Loading…</div></section>`);
  document.querySelector('#reload').onclick = loadAdminAds;
  await loadAdminAds();
}


async function loadAdminAds() {
  const target = document.querySelector('#adminAds');
  const status = document.querySelector('#status').value;

  target.innerHTML = 'Loading ads...';

  const { data, error } = await supabase
    .from('ads')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    target.innerHTML = `<p class="notice bad">${esc(error.message)}</p>`;
    return;
  }

  if (!data?.length) {
    target.innerHTML = '<p class="muted">No ads in this status.</p>';
    return;
  }

  const { data: bucketData } = supabase.storage
    .from('vehicle-images')
    .getPublicUrl('');

  target.innerHTML = data.map(ad => {
    const photos = (ad.image_urls || []).map(path => {
      const { data: imageData } = supabase.storage
        .from('vehicle-images')
        .getPublicUrl(path);

      return `<a href="${esc(imageData.publicUrl)}" target="_blank">
        <img src="${esc(imageData.publicUrl)}"
             alt="Vehicle photo"
             style="width:180px;height:130px;object-fit:cover;border-radius:8px;margin:5px;">
      </a>`;
    }).join('');

    return `
      <article class="admin-card">
        <div>
          <span class="tag">${esc(ad.category)}</span>
          <h3>${esc(ad.title)}</h3>

          <p><b>Brand:</b> ${esc(ad.brand || '')}</p>
          <p><b>Model:</b> ${esc(ad.model || '')}</p>
          <p><b>Variant:</b> ${esc(ad.variant || '')}</p>
          <p><b>Year:</b> ${esc(ad.year || '')}</p>
          <p><b>City:</b> ${esc(ad.city || '')}</p>
          <p><b>Price:</b> Rs. ${Number(ad.price || 0).toLocaleString('en-PK')}</p>
          <p><b>Mileage:</b> ${esc(ad.mileage_km || '')} km</p>
          <p><b>Engine:</b> ${esc(ad.engine_cc || '')} cc</p>
          <p><b>Transmission:</b> ${esc(ad.transmission || '')}</p>
          <p><b>Fuel:</b> ${esc(ad.fuel_type || '')}</p>
          <p><b>Condition:</b> ${esc(ad.condition || '')}</p>
          <p><b>Phone:</b> ${esc(ad.phone || '')}</p>
          <p><b>Description:</b> ${esc(ad.description || '')}</p>

          <h4>Vehicle Photos</h4>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${photos || '<p>No photos uploaded.</p>'}
          </div>
        </div>

        <div class="admin-actions">
          ${status === 'pending' ? `
            <button class="primary" data-approve="${ad.id}">Approve</button>
            <button class="danger" data-reject="${ad.id}">Reject</button>
          ` : ''}
        </div>
      </article>
    `;
  }).join('');

  target.querySelectorAll('[data-approve]').forEach(button => {
    button.onclick = () => changeStatus(button.dataset.approve, 'approved');
  });

  target.querySelectorAll('[data-reject]').forEach(button => {
    button.onclick = () => changeStatus(button.dataset.reject, 'rejected');
  });
}

async function changeStatus(id,status) {
  const {error} = await supabase.from('ads').update({status}).eq('id',id);
  if (error) notice(error.message,true);
  else { notice(`Ad ${status}.`); await loadAdminAds(); }
}

async function refreshSession() {
  if (!supabase) return;
  const {data} = await supabase.auth.getSession();
  session = data.session;
  isAdmin = false;
  if (session) {
    const {data:adminData,error} = await supabase.rpc('is_ds_admin');
    isAdmin = !error && adminData === true;
  }
}
async function logout() { await supabase.auth.signOut(); await refreshSession(); showHome(); }

async function initApp() {
  if (!supabase) {
    shell(`<section class="hero">
    <p class="eyebrow">SETUP REQUIRED</p>
    <h1>DS Wheels is ready for configuration.</h1>
    <p>Add your Supabase project URL and publishable/anon key to the local <code>.env</code> file, then restart the app.</p>
    </section>`);
  } else {
    await refreshSession();
    supabase.auth.onAuthStateChange(async () => {
      await refreshSession();
    });
    showHome();
  }
}

initApp();
