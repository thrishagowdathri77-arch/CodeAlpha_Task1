let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let token = localStorage.getItem('token');
let registerMode = false;
const $ = id => document.getElementById(id);

async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

async function loadProducts() {
  const products = await api('/api/products');
  $('product-list').innerHTML = products.map(p => `
    <div class="card">
      <div class="big">${p.image}</div>
      <h3>${p.name}</h3>
      <p>₹${p.price}</p>
      <a href="product.html?id=${p.id}">Details</a>
      <button class="btn" onclick="addToCart(${p.id}, '${p.name.replace(/'/g, "\\'")}', ${p.price})">Add to Cart</button>
    </div>`).join('');
}

function saveCart() { localStorage.setItem('cart', JSON.stringify(cart)); renderCart(); }

function addToCart(id, name, price) {
  const item = cart.find(c => c.id === id);
  item ? item.qty++ : cart.push({ id, name, price, qty: 1 });
  saveCart();
}

function changeQty(id, d) {
  const item = cart.find(c => c.id === id);
  item.qty += d;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  saveCart();
}

function renderCart() {
  cart = JSON.parse(localStorage.getItem('cart') || '[]');
  $('cart-items').innerHTML = cart.length ? cart.map(c => `
    <div class="row">
      <span>${c.name} — ₹${c.price}</span>
      <span><button onclick="changeQty(${c.id},-1)">-</button> ${c.qty}
      <button onclick="changeQty(${c.id},1)">+</button></span>
    </div>`).join('') : '<p>Your cart is empty.</p>';
  $('cart-total').textContent = cart.reduce((s, c) => s + c.price * c.qty, 0);
  $('cart-count').textContent = cart.reduce((s, c) => s + c.qty, 0);
}

$('place-order').onclick = async () => {
  const msg = $('order-msg');
  try {
    if (!cart.length) throw new Error('Your cart is empty');
    const r = await api('/api/orders', 'POST', { items: cart.map(c => ({ id: c.id, qty: c.qty })) });
    msg.textContent = `Order #${r.orderId} placed! Total ₹${r.total}`;
    cart = []; saveCart();
  } catch (e) { msg.textContent = e.message; }
};

$('toggle-auth').onclick = e => {
  e.preventDefault();
  registerMode = !registerMode;
  $('name').style.display = registerMode ? 'inline-block' : 'none';
  $('auth-title').textContent = registerMode ? 'User Registration' : 'User Login';
  $('auth-btn').textContent = registerMode ? 'Register' : 'Login';
  $('toggle-auth').textContent = registerMode ? 'Have an account? Login' : 'New user? Register';
};

$('auth-btn').onclick = async () => {
  const msg = $('auth-msg');
  const email = $('email').value.trim(), password = $('password').value;
  try {
    if (registerMode) {
      await api('/api/auth/register', 'POST', { name: $('name').value.trim(), email, password });
      msg.textContent = 'Registered! Now login.';
      $('toggle-auth').click();
    } else {
      const r = await api('/api/auth/login', 'POST', { email, password });
      token = r.token;
      localStorage.setItem('token', token);
      localStorage.setItem('username', r.name);
      msg.textContent = 'Welcome, ' + r.name + '!';
      updateAuthLink();
    }
  } catch (e) { msg.textContent = e.message; }
};

function updateAuthLink() {
  const link = $('auth-link');
  if (token) {
    link.textContent = 'Logout (' + localStorage.getItem('username') + ')';
    link.onclick = e => {
      e.preventDefault();
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      token = null;
      location.reload();
    };
  }
}

loadProducts();
renderCart();
updateAuthLink();