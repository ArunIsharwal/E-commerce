/* script.js
 - Single shared JS for all pages.
 - Stores cart, favorites, recent, user in localStorage.
 - Uses lightweight externally hosted thumbnails for product images.
*/

// ---------- Utilities ----------
const $ = (s, el = document) => el.querySelector(s);
const $all = (s, el = document) => Array.from(el.querySelectorAll(s));

function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch(e){ return fallback; }
}

// safe svg generator used only for hero fallback (inline style prevents CSS override)
function svgData(name, w = 420, h = 200, bg = "#8a63ff", fg = "#ffffff") {
  const safe = String(name).replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
        <rect width="100%" height="100%" rx="12" fill="${bg}" />
        <text x="50%" y="50%" font-size="22" font-family="Arial"
          style="fill:${fg}; font-weight:700;"
          dominant-baseline="middle" text-anchor="middle">${safe}</text>
    </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}


// ---------- Data ----------
// I replaced svgData thumbnails with lightweight hosted PNGs (small size).
// You can swap these URLs for your own images (local or hosted) as needed.
const PRODUCTS = [
  // mobiles
  {id:'m1', category:'mobiles', name:'Aurora OnePlus 5G', price:14999, img: 'https://i.imgur.com/Ps85WZp.png'},
  {id:'m2', category:'mobiles', name:'Nebula Tab 10"', price:11999, img: 'https://i.imgur.com/iaxJxQF.png'},
  {id:'m3', category:'mobiles', name:'SkyLite Mini', price:6999, img: 'https://i.imgur.com/c6P6IFN.png'},

  // fashion
  {id:'f1', category:'fashion', name:'Casual Tee', price:499, img: 'https://i.imgur.com/zmGxJ8j.png'},
  {id:'f2', category:'fashion', name:'Urban Sneakers', price:2499, img: 'https://i.imgur.com/HTk7EyO.png'},
  {id:'f3', category:'fashion', name:'Classic Jacket', price:3499, img: 'https://i.imgur.com/9lwz03S.png'},

  // electronics
  {id:'e1', category:'electronics', name:'Studio Headphones', price:3999, img: 'https://i.imgur.com/VRy4zAk.png'},
  {id:'e2', category:'electronics', name:'4K Monitor 27"', price:12999, img: 'https://i.imgur.com/ywbm7Tu.png'},
  {id:'e3', category:'electronics', name:'Bluetooth Speaker', price:1999, img: 'https://i.imgur.com/6gmrhTS.png'},

  // grocery
  {id:'g1', category:'grocery', name:'Organic Honey Jar', price:399, img: 'https://i.imgur.com/v85ttY8.png'},
  {id:'g2', category:'grocery', name:'Premium Rice 5kg', price:2499, img: 'https://i.imgur.com/qkzKzS0.png'},
  {id:'g3', category:'grocery', name:'Olive Oil 1L', price:799, img: 'https://i.imgur.com/cdS1bgT.png'}
];

// ---------- State from localStorage ----------
let CART = load('cart', []);
let FAVS = load('favs', []);
let RECENT = load('recent', []);
let USER = load('user', null);

// ---------- Rendering helpers ----------
function formatPrice(n){ return '₹' + n.toLocaleString(); }

function renderCounts(){
  const favCount = FAVS.length, cartCount = CART.reduce((s,i)=>s+i.qty,0);
  const fc = document.getElementById('favCount'); if(fc) fc.textContent = favCount;
  const cc = document.getElementById('cartCount'); if(cc) cc.textContent = cartCount;
}

// product card for rows
function buildProductCard(p){
  const el = document.createElement('div');
  el.className = 'product-card';
  // HTML structure: image, name, price, controls
  el.innerHTML = `
    <div style="position:relative;">
      <img loading="lazy" alt="${escapeHtml(p.name)}" src="${p.img}" />
      <div class="deal-badge">${Math.random()<0.28 ? 'DEAL' : ''}</div>
    </div>
    <div class="product-name">${escapeHtml(p.name)}</div>
    <div class="price">${formatPrice(p.price)}</div>
    <div class="controls">
      <button class="btn addCart">Add</button>
      <button class="btn fav">${FAVS.includes(p.id) ? '♥' : '♡'}</button>
    </div>
  `;
  // add listeners
  const addBtn = el.querySelector('.addCart');
  const favBtn = el.querySelector('.fav');
  const img = el.querySelector('img');

  addBtn.addEventListener('click', ()=> addToCart(p.id));
  favBtn.addEventListener('click', (ev)=> toggleFav(p.id, ev.target));
  img.addEventListener('click', ()=>{
    markRecent(p.id);
    // simple product detail placeholder
    showProductQuick(p);
  });

  return el;
}

// small helper to escape HTML in names
function escapeHtml(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ---------- Actions ----------
function addToCart(id){
  const prod = PRODUCTS.find(x=>x.id===id);
  if(!prod) return;
  const existing = CART.find(i=>i.id===id);
  if(existing) existing.qty++;
  else CART.push({id, qty:1, price: prod.price, name: prod.name});
  save('cart', CART);
  renderCounts();
  showCartModal(); // show updated cart
}

function toggleFav(id, btn){
  const idx = FAVS.indexOf(id);
  if(idx>=0) { FAVS.splice(idx,1); }
  else { FAVS.push(id); animateConfetti(); }
  save('favs', FAVS);
  renderCounts();
  if(btn) btn.textContent = FAVS.includes(id) ? '♥' : '♡';
}

function markRecent(id){
  RECENT = RECENT.filter(x=>x!==id);
  RECENT.unshift(id);
  if(RECENT.length>8) RECENT.pop();
  save('recent', RECENT);
  renderRecent();
}

function showCartModal(){
  const modal = document.getElementById('cartModal');
  if(!modal) return;
  const container = modal.querySelector('#cartItems');
  container.innerHTML = '';
  if(CART.length===0) container.innerHTML = '<p>Your cart is empty.</p>';
  else {
    CART.forEach(it=>{
      const prod = PRODUCTS.find(p=>p.id===it.id);
      const row = document.createElement('div');
      row.style.display='flex'; row.style.justifyContent='space-between'; row.style.padding='8px 0';
      row.innerHTML = `<div>${escapeHtml(prod.name)} x ${it.qty}</div><div>${formatPrice(it.price*it.qty)}</div>`;
      container.appendChild(row);
    });
    const total = CART.reduce((s,i)=>s + i.qty * i.price, 0);
    const totRow = document.createElement('div');
    totRow.style.paddingTop='12px';
    totRow.style.fontWeight='700';
    totRow.textContent = 'Total: ' + formatPrice(total);
    container.appendChild(totRow);
  }
  modal.classList.remove('hidden');
}

function closeCartModal(){ const m = document.getElementById('cartModal'); if(m) m.classList.add('hidden'); }
function showLoginModal(){ const m = document.getElementById('loginModal'); if(m) m.classList.remove('hidden'); }
function closeLoginModal(){ const m = document.getElementById('loginModal'); if(m) m.classList.add('hidden'); }

function doLogin(){
  const nameEl = document.getElementById('username');
  const passEl = document.getElementById('password');
  const name = nameEl ? nameEl.value.trim() : '';
  const pass = passEl ? passEl.value : '';
  if(!name){ alert('Enter a username'); return; }
  USER = {name};
  save('user', USER);
  closeLoginModal();
  alert('Logged in as ' + name);
  renderUser();
}

function renderUser(){
  const btn = document.getElementById('loginBtn');
  if(!btn) return;
  if(USER) btn.textContent = `Hi, ${USER.name}`;
  else btn.textContent = 'Login';
}

// render top deals (first N items)
function renderTopDeals(){
  const container = document.getElementById('topDeals');
  if(!container) return;
  container.innerHTML = '';
  const picks = PRODUCTS.slice(0,8);
  picks.forEach(p=> container.appendChild(buildProductCard(p)));
}

// render recent
function renderRecent(){
  const container = document.getElementById('recent');
  if(!container) return;
  container.innerHTML = '';
  RECENT.forEach(id=>{
    const p = PRODUCTS.find(x=>x.id===id);
    if(p) container.appendChild(buildProductCard(p));
  });
}

// render page product list for category pages
function renderCategoryPage(cat){
  const container = document.getElementById('productList');
  if(!container) return;
  container.innerHTML = '';
  PRODUCTS.filter(p=>p.category === cat).forEach(p=>{
    const c = buildProductCard(p);
    container.appendChild(c);
  });
}

// search functionality: filter displayed items on the current product list or top deals
function setupSearch(){
  const s = document.getElementById('search');
  if(!s) return;
  s.addEventListener('input', (e)=>{
    const q = e.target.value.trim().toLowerCase();
    const productList = document.getElementById('productList');
    if(productList){
      productList.querySelectorAll('.product-card').forEach(card=>{
        const name = card.querySelector('.product-name').textContent.toLowerCase();
        card.style.display = name.includes(q) ? '' : 'none';
      });
    } else {
      const top = document.getElementById('topDeals');
      if(top) top.querySelectorAll('.product-card').forEach(card=>{
        const name = card.querySelector('.product-name').textContent.toLowerCase();
        card.style.display = name.includes(q) ? '' : 'none';
      });
    }
  });
}

// confetti animation when adding to favorites
function animateConfetti(){
  const el = document.getElementById('confetti');
  if(!el) return;
  const pieces = 18;
  for(let i=0;i<pieces;i++){
    const p = document.createElement('div');
    p.style.position='absolute';
    p.style.left = (50 + (Math.random()*200-100)) + '%';
    p.style.top = (40 + Math.random()*20) + '%';
    p.style.width='8px'; p.style.height='8px'; p.style.borderRadius='2px';
    p.style.background = ['#ff5f7a','#ffd166','#7ae7ff','#7bffb2'][i%4];
    p.style.transform = `translateY(0) rotate(${Math.random()*360}deg)`;
    p.style.opacity='1';
    p.style.transition = `transform 900ms cubic-bezier(.2,.8,.2,1), opacity 900ms`;
    el.appendChild(p);
    setTimeout(()=> {
      p.style.transform = `translateY(${200+Math.random()*200}px) rotate(${Math.random()*720}deg)`;
      p.style.opacity = '0';
    }, 40 + i*10);
    setTimeout(()=> p.remove(), 1000);
  }
}

// ---------- Utility: quick product preview ----------
function showProductQuick(product){
  // Non-intrusive preview: small alert / quick info. You can replace with a modal if desired.
  alert(`${product.name}\n\nPrice: ${formatPrice(product.price)}\n\n(Added to Recently Viewed)`);
}

// ---------- Init & wiring ----------
function init(){
  renderCounts();
  renderUser();
  setupSearch();

  // hero image: try to use a small hosted banner if available, otherwise fallback to svgData
  const heroImg = document.getElementById('heroImg');
  if(heroImg) {
    // lightweight hero (hosted) - you can replace with your own banner URL
    heroImg.src = 'https://i.imgur.com/0Z1XK2M.png'; // small banner; if inaccessible, browser will still show alt or svg fallback below
    // if the above doesn't load, fall back to svgData (keeps behavior safe)
    heroImg.onerror = function(){ heroImg.src = svgData('Big Sale', 420,200, '#8a63ff', '#ffffff'); };
  }

  renderTopDeals();
  renderRecent();

  // header buttons
  const loginBtn = document.getElementById('loginBtn');
  if(loginBtn) loginBtn.addEventListener('click', ()=> showLoginModal());

  const closeLogin = document.getElementById('closeLogin');
  if(closeLogin) closeLogin.addEventListener('click', ()=> closeLoginModal());

  const doLoginBtn = document.getElementById('doLogin');
  if(doLoginBtn) doLoginBtn.addEventListener('click', doLogin);

  const cartBtn = document.getElementById('cartBtn');
  if(cartBtn) cartBtn.addEventListener('click', showCartModal);
  const closeCart = document.getElementById('closeCart');
  if(closeCart) closeCart.addEventListener('click', closeCartModal);
  const checkout = document.getElementById('checkout');
  if(checkout) checkout.addEventListener('click', ()=> {
    alert('Checkout demo — implement server-side to complete order.');
    CART = [];
    save('cart', CART);
    renderCounts();
    closeCartModal();
  });

  // page-specific rendering
  const page = document.body.getAttribute('data-page');
  if(page === 'mobiles') renderCategoryPage('mobiles');
  if(page === 'fashion') renderCategoryPage('fashion');
  if(page === 'electronics') renderCategoryPage('electronics');
  if(page === 'grocery') renderCategoryPage('grocery');

  // Favorites quick open: show favorites as alert list for demo
  const favBtn = document.getElementById('favBtn');
  if(favBtn) favBtn.addEventListener('click', ()=> {
    if(FAVS.length===0) { alert('No favorites yet'); return; }
    const list = FAVS.map(id => PRODUCTS.find(p=>p.id===id)).filter(Boolean).map(p => `${p.name} — ${formatPrice(p.price)}`).join('\n');
    alert('Favorites:\n' + list);
  });

  // click shop now -> go to mobiles
  const shopNow = document.getElementById('shopNow');
  if(shopNow) shopNow.addEventListener('click', ()=> window.location.href = 'mobile.html');
}

// initial load
document.addEventListener('DOMContentLoaded', init);
