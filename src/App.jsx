// Supabase configuration update new
import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';
import { ShoppingBag, Search, Plus, Minus, X, UtensilsCrossed, UserRound, LogOut, LoaderCircle } from 'lucide-react';

const money = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

const demoProducts = [
  { id: 'demo-1', name: 'Nasi Ayam Crispy', description: 'Ayam crispy renyah dengan nasi hangat dan saus spesial.', price: 22000, image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=900' , category: 'Makanan Utama' },
  { id: 'demo-2', name: 'Beef Burger', description: 'Burger daging sapi, sayuran segar, dan saus house blend.', price: 28000, image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900', category: 'Makanan Utama' },
  { id: 'demo-3', name: 'Chicken Katsu', description: 'Katsu ayam gurih dengan saus kari.', price: 25000, image_url: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=900', category: 'Makanan Utama' },
  { id: 'demo-4', name: 'Es Kopi Susu', description: 'Kopi susu dingin dengan rasa seimbang.', price: 16000, image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=900', category: 'Minuman' },
  { id: 'demo-5', name: 'Matcha Latte', description: 'Matcha creamy dengan susu segar.', price: 19000, image_url: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=900', category: 'Minuman' },
  { id: 'demo-6', name: 'Pancake', description: 'Pancake lembut dengan topping manis.', price: 21000, image_url: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=900', category: 'Dessert' }
];

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(['Semua']);
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [dbReady, setDbReady] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) {
      setProducts(demoProducts);
      setCategories(['Semua', 'Makanan Utama', 'Minuman', 'Dessert']);
      setDbReady(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    loadCatalog();
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadCatalog() {
    const [{ data: p, error: pe }, { data: c }] = await Promise.all([
      supabase.from('products').select('id,name,description,price,image_url,category_id').eq('is_available', true).order('id'),
      supabase.from('categories').select('id,name').order('id')
    ]);
    if (pe) {
      setMessage('Gagal memuat produk: ' + pe.message);
      setProducts([]);
      return;
    }
    setProducts(p || []);
    setCategories(['Semua', ...(c || []).map(x => x.name)]);
    window.__foodieCategories = c || [];
  }

  const visibleProducts = useMemo(() => products.filter(p => {
    const categoryName = p.category || (window.__foodieCategories || []).find(c => c.id === p.category_id)?.name;
    return (activeCategory === 'Semua' || categoryName === activeCategory) &&
      (p.name.toLowerCase().includes(search.toLowerCase()) || (p.description || '').toLowerCase().includes(search.toLowerCase()));
  }), [products, activeCategory, search]);

  const total = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  function addToCart(product) {
    setCart(old => {
      const found = old.find(x => x.id === product.id);
      return found
        ? old.map(x => x.id === product.id ? { ...x, quantity: x.quantity + 1 } : x)
        : [...old, { ...product, quantity: 1 }];
    });
    setMessage('');
  }

  function changeQty(id, delta) {
    setCart(old => old.map(x => x.id === id ? { ...x, quantity: x.quantity + delta } : x).filter(x => x.quantity > 0));
  }

  async function handleAuth(e) {
    e.preventDefault();
    if (!supabase) return setMessage('Hubungkan Supabase terlebih dahulu melalui file .env.');
    setBusy(true); setMessage('');
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else {
      setUser(result.data.user);
      setAuthOpen(false);
      setMessage(authMode === 'signup' ? 'Akun dibuat. Jika konfirmasi email aktif, cek inbox email kamu.' : 'Berhasil masuk.');
    }
  }

  async function checkout(e) {
    e.preventDefault();
    if (!supabase) return setMessage('Checkout membutuhkan koneksi Supabase.');
    if (!user) { setAuthOpen(true); setAuthMode('login'); return setMessage('Silakan login sebelum checkout.'); }
    if (!cart.length) return;
    setBusy(true); setMessage('');
    const { data: order, error: orderError } = await supabase.from('orders').insert({
      user_id: user.id, total, delivery_address: `${address} | ${phone}`, status: 'pending'
    }).select().single();
    if (orderError) {
      setBusy(false); setMessage('Pesanan gagal dibuat: ' + orderError.message); return;
    }
    const rows = cart.map(item => ({
      order_id: order.id,
      product_id: typeof item.id === 'number' ? item.id : null,
      product_name: item.name,
      quantity: item.quantity,
      unit_price: item.price
    }));
    const { error: itemsError } = await supabase.from('order_items').insert(rows);
    setBusy(false);
    if (itemsError) {
      setMessage('Pesanan tercatat, tetapi detail item gagal disimpan. Hubungi admin. ' + itemsError.message);
      return;
    }
    setCart([]); setAddress(''); setPhone(''); setCartOpen(false);
    setMessage('Pesanan berhasil dibuat! Nomor pesanan: ' + order.id.slice(0, 8).toUpperCase());
  }

  async function logout() {
    await supabase?.auth.signOut();
    setUser(null);
    setMessage('Kamu sudah logout.');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><UtensilsCrossed size={20}/></span><span>foodie<span className="brand-dot">.</span></span></a>
        <div className="header-actions">
          {user ? <button className="user-chip" onClick={logout}><LogOut size={16}/> Keluar</button> : <button className="login-btn" onClick={() => {setAuthOpen(true);setAuthMode('login')}}><UserRound size={17}/> Masuk</button>}
          <button className="cart-btn" onClick={() => setCartOpen(true)}><ShoppingBag size={18}/><span>Keranjang</span>{count > 0 && <b>{count}</b>}</button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">MAKAN ENAK, TANPA RIBET</span>
            <h1>Rasa favorit,<br/><em>tinggal pesan.</em></h1>
            <p>Pilih makanan yang kamu suka. Kami bantu siapkan, kamu tinggal menikmati.</p>
            <a href="#menu" className="hero-cta">Lihat menu <span>→</span></a>
          </div>
          <div className="hero-art"><div className="hero-circle"></div><div className="hero-note">Freshly<br/>made <span>♥</span></div><div className="hero-emoji">🍔</div><div className="hero-small">GOOD FOOD<br/>GOOD MOOD</div></div>
        </section>

        <section className="menu-section" id="menu">
          <div className="section-heading"><div><span className="eyebrow">PILIHAN HARI INI</span><h2>Menu <em>favorit.</em></h2></div><div className="searchbox"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari makanan..."/></div></div>
          <div className="category-row">{categories.map(c => <button key={c} className={activeCategory === c ? 'category active' : 'category'} onClick={() => setActiveCategory(c)}>{c}</button>)}</div>
          {!dbReady && <div className="demo-banner">Mode pratinjau — produk contoh ditampilkan. Hubungkan Supabase untuk mengaktifkan katalog dan checkout.</div>}
          {message && <div className="notice">{message}</div>}
          <div className="product-grid">
            {visibleProducts.map((p, i) => <article className="product-card" key={p.id}>
              <div className="product-image">{p.image_url && !p.image_url.includes('photo- chicken') && !p.image_url.includes('photo-151 getty') ? <img src={p.image_url} alt={p.name} onError={e => {e.currentTarget.style.display='none'}}/> : <span>{['🍗','🍔','🍛','☕','🍵','🥞'][i % 6]}</span>}<span className="image-tag">Fresh</span></div>
              <div className="product-info"><div><h3>{p.name}</h3><p>{p.description}</p></div><div className="product-bottom"><strong>{money(p.price)}</strong><button className="add-btn" onClick={() => addToCart(p)} aria-label={'Tambah '+p.name}><Plus size={19}/></button></div></div>
            </article>)}
          </div>
          {visibleProducts.length === 0 && <div className="empty">Belum ada produk yang cocok.</div>}
        </section>
      </main>

      <footer><a className="brand" href="#"><span className="brand-mark"><UtensilsCrossed size={17}/></span><span>foodie<span className="brand-dot">.</span></span></a><span>Made for good food moments.</span></footer>

      {cartOpen && <div className="overlay" onMouseDown={e => e.target === e.currentTarget && setCartOpen(false)}><aside className="drawer">
        <div className="drawer-head"><div><span className="eyebrow">PESANAN KAMU</span><h2>Keranjang</h2></div><button className="icon-btn" onClick={() => setCartOpen(false)}><X/></button></div>
        {cart.length === 0 ? <div className="empty-cart"><span>🛍️</span><h3>Keranjang masih kosong</h3><p>Yuk pilih menu favoritmu dulu.</p><button className="primary-btn" onClick={() => setCartOpen(false)}>Lihat menu</button></div> : <>
          <div className="cart-items">{cart.map(item => <div className="cart-item" key={item.id}><div className="cart-item-icon">🍽️</div><div className="cart-item-main"><b>{item.name}</b><span>{money(item.price)}</span><div className="qty"><button onClick={() => changeQty(item.id,-1)}><Minus size={14}/></button><b>{item.quantity}</b><button onClick={() => changeQty(item.id,1)}><Plus size={14}/></button></div></div><strong>{money(item.price * item.quantity)}</strong></div>)}</div>
          <form className="checkout-form" onSubmit={checkout}><div className="total-line"><span>Total</span><strong>{money(total)}</strong></div><label>Alamat pengiriman<textarea required value={address} onChange={e => setAddress(e.target.value)} placeholder="Nama jalan, nomor rumah, kecamatan..."/></label><label>Nomor HP<input required value={phone} onChange={e => setPhone(e.target.value)} placeholder="08xxxxxxxxxx"/></label><button className="primary-btn full" disabled={busy}>{busy ? <LoaderCircle className="spin"/> : null} Buat pesanan</button><small>Pesanan akan tercatat dengan status menunggu konfirmasi.</small></form>
        </>}
      </aside></div>}

      {authOpen && <div className="overlay" onMouseDown={e => e.target === e.currentTarget && setAuthOpen(false)}><div className="auth-modal"><button className="icon-btn modal-close" onClick={() => setAuthOpen(false)}><X/></button><span className="eyebrow">SELAMAT DATANG</span><h2>{authMode === 'login' ? 'Masuk ke Foodie' : 'Buat akun Foodie'}</h2><p>Masuk untuk menyimpan dan melacak pesananmu.</p><form onSubmit={handleAuth}>{authMode === 'signup' && <label>Nama lengkap<input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Nama kamu"/></label>}<label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@email.com"/></label><label>Password<input type="password" minLength="6" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 6 karakter"/></label><button className="primary-btn full" disabled={busy}>{busy ? 'Memproses...' : authMode === 'login' ? 'Masuk' : 'Daftar'}</button></form><button className="switch-auth" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>{authMode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}</button>{message && <div className="notice">{message}</div>}</div></div>}
    </div>
  );
}

export default App;
