'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function HomePage() {
  const [mode, setMode] = useState('login');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('marketer');

  async function loadProfile(userId) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    setProfile(data);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setMessage({ type: '', text: '' });

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage({ type: 'error', text: error.message });
      }
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone,
            role,
          },
        },
      });
      if (error) {
        setMessage({ type: 'error', text: error.message });
      } else {
        setMessage({
          type: 'success',
          text: 'تم إنشاء الحساب بنجاح! لو وصلك إيميل تأكيد اضغط عليه، أو سجل دخول مباشرة.',
        });
      }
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

  if (user) {
    const roleLabel =
      profile?.role === 'admin'
        ? 'مدير المنصة (Admin)'
        : profile?.role === 'merchant'
        ? 'تاجر / مورد'
        : 'مسوّق بالعمولة';

    return (
      <main className="container">
        <div className="card">
          <h1 className="title">أهلاً يا {profile?.full_name || user.email}</h1>
          <p className="subtitle">نوع الحساب: {roleLabel}</p>

          <div className="wallet-grid">
            <div className="wallet-box">
              <span>رصيد معلق (Pending)</span>
              <strong>{profile?.wallet_pending ?? 0} ج.م</strong>
            </div>
            <div className="wallet-box">
              <span>رصيد متاح للسحب</span>
              <strong>{profile?.wallet_available ?? 0} ج.م</strong>
            </div>
          </div>

          <p className="subtitle">
            تم ربط حسابك بقاعدة البيانات بنجاح. في الخطوة الجاية هنضيف كتالوج المنتجات ونظام الطلبات هنا.
          </p>

          <button className="btn btn-outline" onClick={handleLogout}>
            تسجيل الخروج
          </button>
        </div>
      </main>
    );
  }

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

        <form onSubmit={handleSubmit}>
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
      
