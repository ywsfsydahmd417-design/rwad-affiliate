'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function HomePage() {
  const [mode, setMode] = useState('login');
  const [user, setUser] = useState(null);
  const [sessionToken, setSessionToken] = useState('');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('marketer');

  const [activeTab, setActiveTab] = useState('catalog');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [governorate, setGovernorate] = useState('القاهرة');
  const [address, setAddress] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sellingPrice, setSellingPrice] = useState('');

  const [prodTitle, setProdTitle] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodWholesale, setProdWholesale] = useState('');
  const [prodMinPrice, setProdMinPrice] = useState('');
  const [prodSuggested, setProdSuggested] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodImage, setProdImage] = useState('');

  async function loadUserData(userId) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    setProfile(prof);

    const { data: prods } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    setProducts(prods || []);

    const { data: ords } = await supabase
      .from('orders')
      .select('*, products(title)')
      .order('created_at', { ascending: false });
    setOrders(ords || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setSessionToken(session?.access_token ?? '');
      if (session?.user) {
        loadUserData(session.user.id);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setSessionToken(session?.access_token ?? '');
      if (session?.user) {
        loadUserData(session.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleAuth(e) {
    e.preventDefault();
    setSubmitting(true);
    setMessage({ type: '', text: '' });

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage({ type: 'error', text: error.message });
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, phone, role } },
      });
      if (error) {
        setMessage({ type: 'error', text: error.message });
      } else {
        setMessage({
          type: 'success',
          text: 'تم إنشاء الحساب! لو وصلك إيميل تأكيد اضغط عليه، أو سجل دخول مباشرة.',
        });
      }
    }
    setSubmitting(false);
  }

  async function handleCreateOrder(e) {
    e.preventDefault();
    if (!selectedProduct) return;
    setSubmitting(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          productId: selectedProduct.id,
          customerName,
          customerPhone,
          governorate,
          address,
          quantity: Number(quantity),
          sellingPrice: Number(sellingPrice),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'فشل تسجيل الطلب' });
      } else {
        setMessage({
          type: 'success',
          text: `تم تسجيل الطلب بنجاح! كود الطلب: ${data.order.order_code}`,
        });
        setSelectedProduct(null);
        setCustomerName('');
        setCustomerPhone('');
        setAddress('');
        setQuantity(1);
        await loadUserData(user.id);
        setActiveTab('orders');
      }
    } catch (_err) {
      setMessage({ type: 'error', text: 'حدث خطأ في الاتصال بالسيرفر' });
    }
    setSubmitting(false);
  }

  async function handleAddProduct(e) {
    e.preventDefault();
    setSubmitting(true);
    setMessage({ type: '', text: '' });

    const { error } = await supabase.from('products').insert({
      merchant_id: user.id,
      title: prodTitle,
      description: prodDesc,
      wholesale_price: Number(prodWholesale),
      min_selling_price: Number(prodMinPrice),
      suggested_price: Number(prodSuggested),
      stock: Number(prodStock),
      image_urls: prodImage ? [prodImage] : [],
      is_active: true,
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: 'تمت إضافة المنتج للكتالوج بنجاح!' });
      setProdTitle('');
      setProdDesc('');
      setProdWholesale('');
      setProdMinPrice('');
      setProdSuggested('');
      setProdImage('');
      await loadUserData(user.id);
      setActiveTab('catalog');
    }
    setSubmitting(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  if (loading) {
    return (
      <main className="container">
        <div className="card">جاري التحميل...</div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="container">
        <div className="card">
          <h1 className="title">رواد أفلييت</h1>
          <p className="subtitle">منصة الوساطة بين التجار والمسوقين في مصر</p>

          <div className="tabs">
            <button
              type="button"
              className={`tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => setMode('login')}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              className={`tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => setMode('register')}
            >
              حساب جديد
            </button>
          </div>

          {message.text && <div className={`msg ${message.type}`}>{message.text}</div>}

          <form onSubmit={handleAuth}>
            {mode === 'register' && (
              <>
                <div className="field">
                  <label>الاسم بالكامل</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="أحمد محمد"
                  />
                </div>
                <div className="field">
                  <label>رقم الموبايل / واتساب</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                  />
                </div>
                <div className="field">
                  <label>نوع الحساب</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="marketer">مسوّق بالعمولة</option>
                    <option value="merchant">تاجر / مورد</option>
                  </select>
                </div>
              </>
            )}

            <div className="field">
              <label>البريد الإلكتروني</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>

            <div className="field">
              <label>كلمة المرور</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 أحرف على الأقل"
              />
            </div>

            <button className="btn" type="submit" disabled={submitting}>
              {submitting ? 'جاري التنفيذ...' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const isMerchantOrAdmin = profile?.role === 'merchant' || profile?.role === 'admin';
  const roleLabel =
    profile?.role === 'admin'
      ? 'مدير المنصة (Admin)'
      : profile?.role === 'merchant'
      ? 'تاجر / مورد'
      : 'مسوّق بالعمولة';

  const statusLabels = {
    pending: 'قيد المراجعة والتأكيد',
    confirmed: 'تم التأكيد',
    shipped: 'مع شركة الشحن',
    delivered: 'تم التسليم',
    cancelled: 'ملغي',
    returned: 'مرتجع',
  };

  return (
    <main className="container">
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="title" style={{ fontSize: '1.2rem' }}>
              أهلاً يا {profile?.full_name || user.email}
            </h1>
            <p className="subtitle" style={{ marginBottom: 0 }}>
              {roleLabel}
            </p>
          </div>
          <button
            onClick={handleLogout}
            style={{
              background: 'transparent',
              border: '1px solid #ef4444',
              color: '#ef4444',
              padding: '6px 12px',
              borderRadius: 8,
              cursor: 'pointer',
            }}
          >
            خروج
          </button>
        </div>

        <div className="wallet-grid" style={{ marginBottom: 0 }}>
          <div className="wallet-box">
            <span>رصيد معلق</span>
            <strong>{profile?.wallet_pending ?? 0} ج.م</strong>
          </div>
          <div className="wallet-box">
            <span>متاح للسحب</span>
            <strong>{profile?.wallet_available ?? 0} ج.م</strong>
          </div>
        </div>
      </div>

      {message.text && <div className={`msg ${message.type}`}>{message.text}</div>}

      <div className="tabs">
        <button
          type="button"
          className={`tab ${activeTab === 'catalog' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('catalog');
            setSelectedProduct(null);
          }}
        >
          الكتالوج ({products.length})
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          الطلبات ({orders.length})
        </button>
        {isMerchantOrAdmin && (
          <button
            type="button"
            className={`tab ${activeTab === 'add' ? 'active' : ''}`}
            onClick={() => setActiveTab('add')}
          >
            + منتج
          </button>
        )}
      </div>

      {activeTab === 'catalog' && selectedProduct && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h2 className="title" style={{ fontSize: '1.1rem' }}>
            طلب: {selectedProduct.title}
          </h2>
          <p className="subtitle">
            سعر الجملة: {selectedProduct.wholesale_price} ج.م | أقل سعر بيع:{' '}
            {selectedProduct.min_selling_price} ج.م
          </p>

          <form onSubmit={handleCreateOrder}>
            <div className="field">
              <label>اسم العميل</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="اسم العميل ثلاثي"
              />
            </div>
            <div className="field">
              <label>موبايل العميل</label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
              />
            </div>
            <div className="field">
              <label>المحافظة</label>
              <select value={governorate} onChange={(e) => setGovernorate(e.target.value)}>
                <option value="القاهرة">القاهرة</option>
                <option value="الجيزة">الجيزة</option>
                <option value="الإسكندرية">الإسكندرية</option>
                <option value="الدقهلية">الدقهلية</option>
                <option value="الشرقية">الشرقية</option>
                <option value="القليوبية">القليوبية</option>
                <option value="الغربية">الغربية</option>
                <option value="المنوفية">المنوفية</option>
                <option value="أخرى">محافظة أخرى</option>
              </select>
            </div>
            <div className="field">
              <label>العنوان بالتفصيل</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="الشارع، رقم العمارة، علامة مميزة"
              />
            </div>
            <div className="wallet-grid" style={{ margin: '0 0 14px 0' }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>الكمية</label>
                <input
                  type="number"
                  min={1}
                  max={selectedProduct.stock}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>سعر البيع للقطعة</label>
                <input
                  type="number"
                  min={selectedProduct.min_selling_price}
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                />
              </div>
            </div>

            <div className="msg success">
              ربحك المتوقع من الطلب:{' '}
              <strong>
                {Math.max(
                  0,
                  (Number(sellingPrice || 0) - Number(selectedProduct.wholesale_price)) *
                    Number(quantity || 1)
                )}{' '}
                ج.م
              </strong>
            </div>

            <button className="btn" type="submit" disabled={submitting}>
              {submitting ? 'جاري إرسال الطلب...' : 'تأكيد وإرسال الطلب'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setSelectedProduct(null)}
            >
              إلغاء
            </button>
          </form>
        </div>
      )}

      {activeTab === 'catalog' && !selectedProduct && (
        <div style={{ display: 'grid', gap: 12 }}>
          {products.length === 0 ? (
            <div className="card">لا توجد منتجات مضافة حالياً.</div>
          ) : (
            products.map((p) => (
              <div key={p.id} className="card" style={{ padding: 16 }}>
                {p.image_urls?.[0] && (
                  <img
                    src={p.image_urls[0]}
                    alt={p.title}
                    style={{
                      width: '100%',
                      height: 180,
                      objectFit: 'cover',
                      borderRadius: 10,
                      marginBottom: 12,
                    }}
                  />
                )}
                <h3 style={{ fontSize: '1.1rem', marginBottom: 4 }}>{p.title}</h3>
                {p.description && (
                  <p className="subtitle" style={{ marginBottom: 10 }}>
                    {p.description}
                  </p>
                )}
                <div style={{ fontSize: '0.9rem', color: '#cbd5e1', marginBottom: 12 }}>
                  <div>سعر الجملة: {p.wholesale_price} ج.م</div>
                  <div>السعر المقترح: {p.suggested_price} ج.م</div>
                  <div>المتوفر في المخزون: {p.stock} قطعة</div>
                </div>
                <button
                  className="btn"
                  disabled={p.stock < 1}
                  onClick={() => {
                    setSelectedProduct(p);
                    setSellingPrice(String(p.suggested_price));
                    setQuantity(1);
                  }}
                >
                  {p.stock < 1 ? 'نفذت الكمية' : 'اطلب لعميل'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {orders.length === 0 ? (
            <div className="card">لا توجد طلبات حتى الآن.</div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong>{o.order_code}</strong>
                  <span style={{ color: '#38bdf8', fontSize: '0.85rem' }}>
                    {statusLabels[o.status] || o.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
                  <div>المنتج: {o.products?.title || 'منتج'} (×{o.quantity})</div>
                  <div>العميل: {o.customer_name} - {o.customer_phone}</div>
                  <div>المحافظة: {o.governorate}</div>
                  <div>ربحك: {o.marketer_profit} ج.م</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'add' && isMerchantOrAdmin && (
        <div className="card">
          <h2 className="title" style={{ fontSize: '1.1rem' }}>
            إضافة منتج جديد
          </h2>
          <form onSubmit={handleAddProduct}>
            <div className="field">
              <label>اسم المنتج</label>
              <input
                type="text"
                required
                value={prodTitle}
                onChange={(e) => setProdTitle(e.target.value)}
                placeholder="مثال: سماعة بلوتوث برو"
              />
            </div>
            <div className="field">
              <label>وصف مختصر</label>
              <input
                type="text"
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                placeholder="المميزات والمواصفات"
              />
            </div>
            <div className="field">
              <label>سعر الجملة (ج.م)</label>
              <input
                type="number"
                required
                min={1}
                value={prodWholesale}
                onChange={(e) => setProdWholesale(e.target.value)}
              />
            </div>
            <div className="field">
              <label>أقل سعر بيع مسموح (ج.م)</label>
              <input
                type="number"
                required
                min={1}
                value={prodMinPrice}
                onChange={(e) => setProdMinPrice(e.target.value)}
              />
            </div>
            <div cla
