'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function HomePage() {
  const [mode, setMode] = useState('login');
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [auth, setAuth] = useState({ email: '', password: '', fullName: '', phone: '', role: 'marketer' });
  const [tab, setTab] = useState('catalog');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [sel, setSel] = useState(null);
  const [ord, setOrd] = useState({ name: '', phone: '', gov: 'القاهرة', addr: '', qty: 1, price: '' });
  const [prod, setProd] = useState({ title: '', desc: '', wholesale: '', minPrice: '', suggested: '', stock: '10', img: '' });

  async function loadData(uid) {
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', uid).single();
    setProfile(prof);
    const { data: prods } = await supabase.from('products').select('*').eq('is_active', true).order('created_at', { ascending: false });
    setProducts(prods || []);
    const { data: ords } = await supabase.from('orders').select('*, products(title)').order('created_at', { ascending: false });
    setOrders(ords || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setToken(session?.access_token ?? '');
      if (session?.user) loadData(session.user.id);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      setToken(session?.access_token ?? '');
      if (session?.user) loadData(session.user.id);
      else setProfile(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleAuth(e) {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email: auth.email, password: auth.password });
      if (error) setMsg({ type: 'error', text: error.message });
    } else {
      const { error } = await supabase.auth.signUp({
        email: auth.email,
        password: auth.password,
        options: { data: { full_name: auth.fullName, phone: auth.phone, role: auth.role } },
      });
      setMsg(error ? { type: 'error', text: error.message } : { type: 'success', text: 'تم إنشاء الحساب! افتح رابط التأكيد في الإيميل أو سجل دخول.' });
    }
    setBusy(false);
  }

  async function handleOrder(e) {
    e.preventDefault();
    if (!sel) return;
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          productId: sel.id,
          customerName: ord.name,
          customerPhone: ord.phone,
          governorate: ord.gov,
          address: ord.addr,
          quantity: Number(ord.qty),
          sellingPrice: Number(ord.price),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: 'error', text: data.error || 'فشل تسجيل الطلب' });
      } else {
        setMsg({ type: 'success', text: `تم تسجيل الطلب بنجاح! الكود: ${data.order.order_code}` });
        setSel(null);
        setOrd({ name: '', phone: '', gov: 'القاهرة', addr: '', qty: 1, price: '' });
        await loadData(user.id);
        setTab('orders');
      }
    } catch (_e) {
      setMsg({ type: 'error', text: 'خطأ في الاتصال بالسيرفر' });
    }
    setBusy(false);
  }

  async function handleAddProd(e) {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    const { error } = await supabase.from('products').insert({
      merchant_id: user.id,
      title: prod.title,
      description: prod.desc,
      wholesale_price: Number(prod.wholesale),
      min_selling_price: Number(prod.minPrice),
      suggested_price: Number(prod.suggested),
      stock: Number(prod.stock),
      image_urls: prod.img ? [prod.img] : [],
      is_active: true,
    });
    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else {
      setMsg({ type: 'success', text: 'تمت إضافة المنتج للكتالوج!' });
      setProd({ title: '', desc: '', wholesale: '', minPrice: '', suggested: '', stock: '10', img: '' });
      await loadData(user.id);
      setTab('catalog');
    }
    setBusy(false);
  }

  if (loading) return <main className="container"><div className="card">جاري التحميل...</div></main>;

  if (!user) {
    return (
      <main className="container">
        <div className="card">
          <h1 className="title">رواد أفلييت</h1>
          <p className="subtitle">منصة الوساطة بين التجار والمسوقين في مصر</p>
          <div className="tabs">
            <button type="button" className={`tab ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>تسجيل الدخول</button>
            <button type="button" className={`tab ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>حساب جديد</button>
          </div>
          {msg.text && <div className={`msg ${msg.type}`}>{msg.text}</div>}
          <form onSubmit={handleAuth}>
            {mode === 'register' && (
              <>
                <div className="field"><label>الاسم بالكامل</label><input type="text" required value={auth.fullName} onChange={(e) => setAuth({ ...auth, fullName: e.target.value })} placeholder="أحمد محمد" /></div>
                <div className="field"><label>رقم الموبايل / واتساب</label><input type="tel" required value={auth.phone} onChange={(e) => setAuth({ ...auth, phone: e.target.value })} placeholder="01012345678" /></div>
                <div className="field"><label>نوع الحساب</label>
                  <select value={auth.role} onChange={(e) => setAuth({ ...auth, role: e.target.value })}>
                    <option value="marketer">مسوّق بالعمولة</option>
                    <option value="merchant">تاجر / مورد</option>
                  </select>
                </div>
              </>
            )}
            <div className="field"><label>البريد الإلكتروني</label><input type="email" required value={auth.email} onChange={(e) => setAuth({ ...auth, email: e.target.value })} placeholder="name@example.com" /></div>
            <div className="field"><label>كلمة المرور</label><input type="password" required minLength={6} value={auth.password} onChange={(e) => setAuth({ ...auth, password: e.target.value })} placeholder="6 أحرف على الأقل" /></div>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'جاري التنفيذ...' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}</button>
          </form>
        </div>
      </main>
    );
  }

  const canAdd = profile?.role === 'merchant' || profile?.role === 'admin';
  const roleLabel = profile?.role === 'admin' ? 'مدير المنصة' : profile?.role === 'merchant' ? 'تاجر / مورد' : 'مسوّق بالعمولة';
  const stMap = { pending: 'قيد المراجعة', confirmed: 'تم التأكيد', shipped: 'مع الشحن', delivered: 'تم التسليم', cancelled: 'ملغي', returned: 'مرتجع' };

  return (
    <main className="container">
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="title" style={{ fontSize: '1.2rem' }}>أهلاً يا {profile?.full_name || user.email}</h1>
            <p className="subtitle" style={{ marginBottom: 0 }}>{roleLabel}</p>
          </div>
          <button onClick={() => supabase.auth.signOut()} style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '6px 12px', borderRadius: 8, cursor: 'pointer' }}>خروج</button>
        </div>
        <div className="wallet-grid" style={{ marginBottom: 0 }}>
          <div className="wallet-box"><span>رصيد معلق</span><strong>{profile?.wallet_pending ?? 0} ج.م</strong></div>
          <div className="wallet-box"><span>متاح للسحب</span><strong>{profile?.wallet_available ?? 0} ج.م</strong></div>
        </div>
      </div>

      {msg.text && <div className={`msg ${msg.type}`}>{msg.text}</div>}

      <div className="tabs">
        <button type="button" className={`tab ${tab === 'catalog' ? 'active' : ''}`} onClick={() => { setTab('catalog'); setSel(null); }}>الكتالوج ({products.length})</button>
        <button type="button" className={`tab ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>الطلبات ({orders.length})</button>
        {canAdd && <button type="button" className={`tab ${tab === 'add' ? 'active' : ''}`} onClick={() => setTab('add')}>+ منتج</button>}
      </div>

      {tab === 'catalog' && sel && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h2 className="title" style={{ fontSize: '1.1rem' }}>طلب: {sel.title}</h2>
          <p className="subtitle">جملة: {sel.wholesale_price} ج.م | أقل سعر: {sel.min_selling_price} ج.م</p>
          <form onSubmit={handleOrder}>
            <div className="field"><label>اسم العميل</label><input type="text" required value={ord.name} onChange={(e) => setOrd({ ...ord, name: e.target.value })} placeholder="اسم العميل ثلاثي" /></div>
            <div className="field"><label>موبايل العميل</label><input type="tel" required value={ord.phone} onChange={(e) => setOrd({ ...ord, phone: e.target.value })} placeholder="01xxxxxxxxx" /></div>
            <div className="field"><label>المحافظة</label>
              <select value={ord.gov} onChange={(e) => setOrd({ ...ord, gov: e.target.value })}>
                <option value="القاهرة">القاهرة</option><option value="الجيزة">الجيزة</option><option value="الإسكندرية">الإسكندرية</option>
                <option value="الدقهلية">الدقهلية</option><option value="الشرقية">الشرقية</option><option value="القليوبية">القليوبية</option>
                <option value="الغربية">الغربية</option><option value="المنوفية">المنوفية</option><option value="أخرى">محافظة أخرى</option>
              </select>
            </div>
            <div className="field"><label>العنوان بالتفصيل</label><input type="text" required value={ord.addr} onChange={(e) => setOrd({ ...ord, addr: e.target.value })} placeholder="الشارع، العمارة، علامة مميزة" /></div>
            <div className="wallet-grid" style={{ margin: '0 0 14px 0' }}>
              <div className="field" style={{ marginBottom: 0 }}><label>الكمية</label><input type="number" min={1} max={sel.stock} required value={ord.qty} onChange={(e) => setOrd({ ...ord, qty: e.target.value })} /></div>
              <div className="field" style={{ marginBottom: 0 }}><label>سعر البيع</label><input type="number" min={sel.min_selling_price} required value={ord.price} onChange={(e) => setOrd({ ...ord, price: e.target.value })} /></div>
            </div>
            <div className="msg success">ربحك المتوقع: <strong>{Math.max(0, (Number(ord.price || 0) - Number(sel.wholesale_price)) * Number(ord.qty || 1))} ج.م</strong></div>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'جاري الإرسال...' : 'تأكيد وإرسال الطلب'}</button>
            <button type="button" className="btn btn-outline" onClick={() => setSel(null)}>إلغاء</button>
          </form>
        </div>
      )}

      {tab === 'catalog' && !sel && (
        <div style={{ display: 'grid', gap: 12 }}>
          {products.length === 0 ? <div className="card">لا توجد منتجات مضافة حالياً.</div> : products.map((p) => (
            <div key={p.id} className="card" style={{ padding: 16 }}>
              {p.image_urls?.[0] && <img src={p.image_urls[0]} alt={p.title} style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 10, marginBottom: 12 }} />}
              <h3 style={{ fontSize: '1.1rem', marginBottom: 4 }}>{p.title}</h3>
              {p.description && <p className="subtitle" style={{ marginBottom: 10 }}>{p.description}</p>}
              <div style={{ fontSize: '0.9rem', color: '#cbd5e1', marginBottom: 12 }}>
                <div>سعر الجملة: {p.wholesale_price} ج.م | المقترح: {p.suggested_price} ج.م</div>
                <div>المتوفر: {p.stock} قطعة</div>
              </div>
              <button className="btn" disabled={p.stock < 1} onClick={() => { setSel(p); setOrd({ ...ord, price: String(p.suggested_price), qty: 1 }); }}>
                {p.stock < 1 ? 'نفذت الكمية' : 'اطلب لعميل'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'orders' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {orders.length === 0 ? <div className="card">لا توجد طلبات حتى الآن.</div> : orders.map((o) => (
            <div key={o.id} className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <strong>{o.order_code}</strong>
                <span style={{ color: '#38bdf8', fontSize: '0.85rem' }}>{stMap[o.status] || o.status}</span>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
                <div>المنتج: {o.products?.title || 'منتج'} (×{o.quantity})</div>
                <div>العميل: {o.customer_name} - {o.customer_phone} ({o.governorate})</div>
                <div>ربحك: {o.marketer_profit} ج.م</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'add' && canAdd && (
        <div className="card">
          <h2 className="title" style={{ fontSize: '1.1rem' }}>إضافة منتج جديد</h2>
          <form onSubmit={handleAddProd}>
            <div className="field"><label>اسم المنتج</label><input type="text" required value={prod.title} onChange={(e) => setProd({ ...prod, title: e.target.value })} placeholder="سماعة بلوتوث برو" /></div>
            <div className="field"><label>وصف مختصر</label><input type="text" value={prod.desc} onChange={(e) => setProd({ ...prod, desc: e.target.value })} placeholder="المميزات والمواصفات" /></div>
            <div className="field"><label>سعر الجملة (ج.م)</label><input type="number" required min={1} value={prod.wholesale} onChange={(e) => setProd({ ...prod, wholesale: e.target.value })} /></div>
            <div className="field"><label>أقل سعر بيع (ج.م)</label><input type="number" required min={1} value={prod.minPrice} onChange={(e) => setProd({ ...prod, minPrice: e.target.value })} /></div>
            <div className="field"><label>السعر المقترح (ج.م)</label><input type="number" required min={1} value={prod.suggested} onChange={(e) => setProd({ ...prod, suggested: e.target.value })} /></div>
            <div className="field"><label>الكمية</label><input type="number" required min={1} value={prod.stock} onChange={(e) => setProd({ ...prod, stock: e.target.value })} /></div>
            <div className="field"><label>رابط الصورة (اختياري)</label><input type="url" value={prod.img} onChange={(e) => setProd({ ...prod, img: e.target.value })} placeholder="https://..." /></div>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'جاري الحفظ...' : 'نشر المنتج'}</button>
          </form>
        </div>
      )}
    </main>
  );
    }
      
