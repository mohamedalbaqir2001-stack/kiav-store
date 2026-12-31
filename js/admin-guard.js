// Kiav Shop - Unified Admin Authentication Gate
// يحمي صفحات لوحة الإدارة (admin.html, catalog.html, reviews.html) من الوصول غير المصرح به
(function () {
  const gateStyle = document.createElement('style');
  gateStyle.textContent = `
    html.admin-locked body {
      display: block !important;
      padding: 0 !important;
      margin: 0 !important;
    }
    html.admin-locked body > *:not(#kiavAdminAuthGate) {
      display: none !important;
    }
    #kiavAdminAuthGate {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.25rem;
      font-family: 'Cairo', system-ui, -apple-system, sans-serif;
      background: radial-gradient(circle at 18% 20%, rgba(255, 198, 224, 0.45) 0%, transparent 40%),
                  radial-gradient(circle at 82% 80%, rgba(255, 182, 214, 0.45) 0%, transparent 42%),
                  #fff5fa;
      color: #4a2335;
      direction: rtl;
    }
    #kiavAdminAuthGate[hidden] {
      display: none !important;
    }
    .kiav-gate-card {
      width: 100%;
      max-width: 420px;
      background: #ffffff;
      border: 1px solid #ffd5e7;
      border-radius: 26px;
      padding: 2rem 1.75rem;
      box-shadow: 0 18px 42px -12px rgba(194, 24, 106, 0.18);
    }
    .kiav-gate-badge {
      display: inline-block;
      background: #ffeaf3;
      color: #c2186a;
      font-size: 0.78rem;
      font-weight: 800;
      padding: 0.25rem 0.85rem;
      border-radius: 999px;
      margin-bottom: 0.65rem;
    }
    .kiav-gate-card h1 {
      margin: 0 0 0.35rem;
      font-size: 1.45rem;
      font-weight: 900;
      color: #a50b53;
    }
    .kiav-gate-card p.kiav-gate-sub {
      margin: 0 0 1.35rem;
      font-size: 0.88rem;
      color: #7a4b61;
      line-height: 1.6;
    }
    .kiav-gate-field {
      margin-bottom: 0.95rem;
    }
    .kiav-gate-field label {
      display: block;
      font-size: 0.82rem;
      font-weight: 700;
      color: #7a3152;
      margin-bottom: 0.35rem;
    }
    .kiav-gate-field input {
      width: 100%;
      box-sizing: border-box;
      padding: 0.7rem 0.95rem;
      border-radius: 13px;
      border: 1px solid #f3b6d2;
      background: #fff6fa;
      color: #4a2335;
      font: inherit;
      font-size: 0.92rem;
      outline: none;
    }
    .kiav-gate-field input:focus {
      border-color: #ff4f9d;
      box-shadow: 0 0 0 3px rgba(255, 79, 157, 0.18);
    }
    .kiav-gate-btn {
      width: 100%;
      padding: 0.8rem 1rem;
      border: 0;
      border-radius: 999px;
      background: linear-gradient(135deg, #e63384 0%, #a50b53 100%);
      color: #ffffff;
      font: inherit;
      font-size: 0.95rem;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 8px 20px rgba(165, 11, 83, 0.25);
    }
    .kiav-gate-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .kiav-gate-error {
      margin: 0 0 1rem;
      padding: 0.7rem 0.9rem;
      border-radius: 12px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
      font-size: 0.84rem;
      font-weight: 700;
    }
    .kiav-gate-back {
      display: block;
      margin-top: 1.15rem;
      text-align: center;
      font-size: 0.84rem;
      font-weight: 700;
      color: #c2186a;
      text-decoration: none;
    }
    .kiav-gate-back:hover {
      text-decoration: underline;
    }
  `;
  document.head.appendChild(gateStyle);
  document.documentElement.classList.add('admin-locked');

  function isAllowedAdmin(user) {
    if (!user) return false;
    const allow = window.KIAV_CONFIG && Array.isArray(window.KIAV_CONFIG.adminEmails)
      ? window.KIAV_CONFIG.adminEmails.map(e => String(e).trim().toLowerCase()).filter(Boolean)
      : [];
    const role = user.app_metadata && user.app_metadata.role;
    if (role === 'admin') return true;
    if (allow.length > 0) {
      return allow.includes(String(user.email || '').trim().toLowerCase());
    }
    return true;
  }

  function ensureGateElement() {
    let gate = document.getElementById('kiavAdminAuthGate');
    if (gate) return gate;
    gate = document.createElement('div');
    gate.id = 'kiavAdminAuthGate';
    gate.innerHTML = `
      <div class="kiav-gate-card" role="dialog" aria-labelledby="kiavGateTitle">
        <div style="text-align:center">
          <span class="kiav-gate-badge">منطقة الإدارة المحمية 🔒</span>
          <h1 id="kiavGateTitle">تسجيل دخول الإدارة</h1>
          <p class="kiav-gate-sub">يرجى تسجيل الدخول بحساب مدير المتجر للوصول إلى لوحة التحكم.</p>
        </div>
        <p id="kiavGateError" class="kiav-gate-error" role="alert" hidden></p>
        <form id="kiavGateForm">
          <button id="kiavGateSubmit" class="kiav-gate-btn" type="submit">دخول بحساب Google (المدير)</button>
          <a class="kiav-gate-back" href="https://accounts.google.com/signin/recovery" target="_blank" rel="noopener" style="margin-top:0.5rem;display:block;text-align:center;">نسيت كلمة المرور؟ (استرداد حساب Google)</a>
        </form>
        <a class="kiav-gate-back" href="../index.html">العودة إلى واجهة المتجر ←</a>
      </div>
    `;
    document.body.prepend(gate);

    const form = gate.querySelector('#kiavGateForm');
    const errEl = gate.querySelector('#kiavGateError');
    const btn = gate.querySelector('#kiavGateSubmit');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.hidden = true;
      if (!window.KiavAuth || !window.KiavAuth.getClient()) {
        errEl.textContent = 'خدمة المصادقة غير متصلة حالياً. تحقق من اتصال الإنترنت.';
        errEl.hidden = false;
        return;
      }
      btn.disabled = true;
      btn.textContent = 'جاري التحقق عبر Google...';
      try {
        const res = await window.KiavAuth.signInWithGoogle();
        const session = (res && res.session) || (await window.KiavAuth.getSession());
        if (!session || !isAllowedAdmin(session.user)) {
          await window.KiavAuth.signOut();
          errEl.textContent = 'هذا الحساب لا يملك صلاحية الدخول للوحة الإدارة.';
          errEl.hidden = false;
          return;
        }
        unlockAdmin(session);
      } catch (_) {
        errEl.textContent = 'تعذر تسجيل الدخول بحساب Google. تأكد من السماح بالنوافذ المنبثقة.';
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = 'دخول بحساب Google (المدير)';
      }
    });

    return gate;
  }

  function unlockAdmin(session) {
    const gate = document.getElementById('kiavAdminAuthGate');
    if (gate) gate.hidden = true;
    document.documentElement.classList.remove('admin-locked');
    window.dispatchEvent(new CustomEvent('kiav:admin-authenticated', { detail: { session } }));
  }

  function lockAdmin(reason) {
    document.documentElement.classList.add('admin-locked');
    const gate = ensureGateElement();
    gate.hidden = false;
    if (reason) {
      const errEl = gate.querySelector('#kiavGateError');
      if (errEl) {
        errEl.textContent = reason;
        errEl.hidden = false;
      }
    }
  }

  async function verifySession() {
    if (!window.KiavAuth || !window.KiavAuth.getClient()) {
      lockAdmin();
      return;
    }
    try {
      const session = await window.KiavAuth.getSession();
      if (session && session.user && isAllowedAdmin(session.user)) {
        unlockAdmin(session);
      } else {
        if (session && session.user) await window.KiavAuth.signOut();
        lockAdmin();
      }
      window.KiavAuth.onAuthStateChange((_event, nextSession) => {
        if (nextSession && nextSession.user && isAllowedAdmin(nextSession.user)) {
          unlockAdmin(nextSession);
        } else {
          lockAdmin();
        }
      });
    } catch (_) {
      lockAdmin();
    }
  }

  window.KiavAdminGuard = { isAllowedAdmin };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', verifySession);
  } else {
    verifySession();
  }
})();

// Sync admin dark mode across all admin pages
window.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('kiav_admin_dark') === '1') {
    document.body.classList.add('admin-dark');
  }
});

// Wire adminDarkBtn on any admin page
window.addEventListener('DOMContentLoaded', () => {
  const darkBtn = document.getElementById('adminDarkBtn');
  if (!darkBtn) return;
  if (localStorage.getItem('kiav_admin_dark') === '1') {
    document.body.classList.add('admin-dark');
    darkBtn.textContent = 'الوضع النهاري ☀️';
  }
  darkBtn.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('admin-dark');
    localStorage.setItem('kiav_admin_dark', isDark ? '1' : '0');
    darkBtn.textContent = isDark ? 'الوضع النهاري ☀️' : 'الوضع الليلي 🌙';
  });
});

// Back & Forward Navigation Buttons inside Admin Topbar Menu
window.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('kiavNavArrows')) return;
  const host = document.querySelector('.admin-topbar, .bar');
  const box = document.createElement('div');
  box.id = 'kiavNavArrows';
  box.style.cssText = 'display:inline-flex;gap:4px;align-items:center;margin-inline-start:0.5rem;';
  const btnStyle = 'height:32px;padding:0 11px;border-radius:9999px;border:1px solid rgba(194,24,106,0.28);background:#fff0f7;color:#c2186a;font-weight:800;font-size:0.78rem;cursor:pointer;display:inline-flex;align-items:center;gap:4px;';
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.title = 'رجوع';
  backBtn.setAttribute('aria-label', 'رجوع');
  backBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg><span>رجوع</span>';
  backBtn.style.cssText = btnStyle;
  backBtn.onclick = () => window.history.back();

  const fwdBtn = document.createElement('button');
  fwdBtn.type = 'button';
  fwdBtn.title = 'تقدم';
  fwdBtn.setAttribute('aria-label', 'تقدم');
  fwdBtn.innerHTML = '<span>تقدم</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>';
  fwdBtn.style.cssText = btnStyle;
  fwdBtn.onclick = () => window.history.forward();

  box.append(backBtn, fwdBtn);
  if (host) {
    host.appendChild(box);
  } else {
    box.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:9990;display:flex;gap:6px;background:rgba(255,255,255,0.92);padding:5px;border-radius:9999px;';
    document.body.appendChild(box);
  }
});
