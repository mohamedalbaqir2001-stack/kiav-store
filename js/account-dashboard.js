// Persistent customer account dashboard (localStorage + automatic checkout prefill).
(() => {
  const dialog = document.getElementById('accountDashboard');
  const content = document.getElementById('dashboardContent');
  if (!dialog || !content) return;
  const tabs = [...dialog.querySelectorAll('[data-dashboard-tab]')];
  const ADDRESS_KEY = 'kiav_saved_address';
  let store;
  let products = [];
  let address = '';
  let city = '';
  let active = 'overview';

  function loadSavedAddress() {
    try {
      const parsed = JSON.parse(localStorage.getItem(ADDRESS_KEY) || 'null');
      if (parsed && typeof parsed === 'object') {
        city = String(parsed.city || '').trim();
        address = String(parsed.address || '').trim();
      }
    } catch (_) {}
  }

  function applyAddressToCheckout() {
    const cityEl = document.getElementById('orderCity');
    const addrEl = document.getElementById('orderAddress');
    if (city && cityEl) {
      const matchingOption = [...cityEl.options].find(opt => opt.value === city || opt.textContent.trim() === city);
      if (matchingOption) cityEl.value = matchingOption.value;
    }
    if (address && addrEl && !addrEl.value.trim()) {
      addrEl.value = address;
    }
  }

  loadSavedAddress();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyAddressToCheckout);
  } else {
    applyAddressToCheckout();
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function heading(title, description) {
    content.append(element('h3', 'dashboard-section-title', title));
    content.append(element('p', 'dashboard-muted', description));
  }

  function money(value) {
    return new Intl.NumberFormat('ar-IQ', { maximumFractionDigits: 0 }).format(Number(value) || 0) + ' د.ع';
  }

  function render() {
    content.replaceChildren();
    tabs.forEach(tab => {
      const selected = tab.dataset.dashboardTab === active;
      tab.setAttribute('aria-pressed', String(selected));
    });
    if (active === 'overview') {
      heading('لوحة حسابي', 'ملخص طلباتك ومفضلتك وعنوان التوصيل المحفوظ على هذا الجهاز.');
      const statusCard = element('div', 'dashboard-row');
      statusCard.style.marginBottom = '0.9rem';
      const statusInfo = element('div', 'dashboard-product-details');
      statusInfo.append(
        element('strong', '', 'حالة الحساب'),
        element('span', 'dashboard-price', 'جاري التحقق...')
      );
      statusCard.append(statusInfo);
      content.append(statusCard);

      window.KiavAuth?.getSession?.().then((session) => {
        statusCard.replaceChildren();
        if (session?.user) {
          const meta = session.user.user_metadata || {};
          const displayName = meta.full_name || meta.name || session.user.email?.split('@')[0] || 'عميل كَـاڤ';
          const email = session.user.email || '';
          const avatarUrl = meta.avatar_url || '';

          const left = element('div', 'flex items-center gap-3');
          if (avatarUrl) {
            const img = document.createElement('img');
            img.src = avatarUrl;
            img.alt = displayName;
            img.className = 'w-11 h-11 rounded-full object-cover border border-blush-200';
            img.referrerPolicy = 'no-referrer';
            left.append(img);
          } else {
            const initial = element('div', 'w-11 h-11 rounded-full bg-blush-100 text-[#c2186a] font-black flex items-center justify-center', displayName.charAt(0).toUpperCase());
            left.append(initial);
          }
          const details = element('div', 'dashboard-product-details');
          const tr = t => (window.KiavTranslate ? window.KiavTranslate(t) : t);
          details.append(
            element('strong', '', displayName + ' • ' + tr('متصل بحساب Google ✓')),
            element('span', 'dashboard-price', email)
          );
          left.append(details);
          statusCard.append(left);

          const outBtn = element('button', 'journey-secondary', 'تسجيل الخروج');
          outBtn.type = 'button';
          outBtn.addEventListener('click', () => window.showKiavSignOutConfirm?.());
          statusCard.append(outBtn);
        } else {
          const details = element('div', 'dashboard-product-details');
          details.append(
            element('strong', '', 'تصفح كضيف'),
            element('span', 'dashboard-price', 'سجّل الدخول بحساب Google لحفظ طلباتك ومزامنتها')
          );
          statusCard.append(details);
          const inBtn = element('button', 'journey-primary', 'تسجيل الدخول');
          inBtn.type = 'button';
          inBtn.addEventListener('click', () => {
            if (typeof dialog.close === 'function') dialog.close();
            document.getElementById('signInBtn')?.click();
          });
          statusCard.append(inBtn);
        }
      }).catch(() => {});

      const grid = element('div', 'dashboard-stats');
      for (const [label, count, tab] of [
        ['طلباتي المحفوظة', store.orders.length, 'orders'],
        ['منتجات المفضلة', store.wishlist.length, 'wishlist'],
        ['عنوان التوصيل', address ? 'محفوظ ✓' : 'غير مضاف', 'address']
      ]) {
        const card = element('button', 'dashboard-stat');
        card.type = 'button';
        card.append(element('strong', '', String(count)), element('span', '', label));
        card.addEventListener('click', () => { active = tab; render(); });
        grid.append(card);
      }
      content.append(grid);
      content.append(element('p', 'dashboard-note', 'تُحفظ طلباتك ومفضلتك وعنوانك تلقائياً في متصفحك لتسهيل تسوقك في أي وقت.'));
    } else if (active === 'orders') {
      heading('طلباتي', 'سجل الطلبات التي أرسلتها من هذا الجهاز.');
      if (!store.orders.length) {
        content.append(element('p', 'dashboard-empty', 'لا توجد طلبات مسجلة حتى الآن.'));
      }
      store.orders.forEach(order => {
        const card = element('article', 'dashboard-row');
        const info = element('div', 'dashboard-product-details');
        info.append(
          element('strong', '', 'طلب #' + order.code),
          element('span', 'dashboard-price', money(order.total) + (order.city ? ` • ${order.city}` : ''))
        );
        card.append(info);
        if (order.status !== 'cancelled') {
          const cancel = element('button', 'journey-secondary', 'مساعدة أو طلب إلغاء');
          cancel.type = 'button';
          cancel.addEventListener('click', () => window.requestKiavCancellation?.(order));
          card.append(cancel);
        }
        content.append(card);
      });
    } else if (active === 'wishlist') {
      heading('المفضلة', 'المنتجات التي حفظتها في قائمة أمنياتك.');
      const wishes = store.wishlist.map(id => products.find(product => product.id === id)).filter(Boolean);
      if (!wishes.length) content.append(element('p', 'dashboard-empty', 'لم تضف أي منتج إلى المفضلة بعد.'));
      wishes.forEach(product => {
        const card = element('article', 'dashboard-row');
        const image = element('img', 'dashboard-product-image');
        image.src = product.image;
        image.alt = product.title || '';
        image.loading = 'lazy';
        const details = element('div', 'dashboard-product-details');
        details.append(element('strong', '', product.title), element('span', 'dashboard-price', money(product.price)));
        card.append(image, details);
        content.append(card);
      });
    } else if (active === 'address') {
      heading('عنوان التوصيل', 'احفظ عنوانك ليُعبّأ تلقائياً عند إتمام الطلب.');
      const form = element('form', 'dashboard-form');
      const cityLabel = element('label', '', 'المحافظة');
      const citySelect = element('select');
      const checkoutCityEl = document.getElementById('orderCity');
      const cities = checkoutCityEl
        ? [...checkoutCityEl.options].map(o => o.value).filter(Boolean)
        : ['بغداد', 'البصرة', 'نينوى', 'أربيل', 'النجف', 'كربلاء', 'بابل', 'الأنبار', 'ديالى', 'كركوك', 'ذي قار', 'ميسان', 'المثنى', 'القادسية', 'واسط', 'صلاح الدين', 'دهوك', 'السليمانية'];
      cities.forEach(c => {
        const opt = element('option', '', c);
        opt.value = c;
        if (c === (city || 'بغداد')) opt.selected = true;
        citySelect.append(opt);
      });
      cityLabel.append(citySelect);

      const addressLabel = element('label', '', 'العنوان بالتفصيل');
      const addressInput = element('textarea');
      addressInput.value = address;
      addressInput.required = true;
      addressInput.maxLength = 300;
      addressInput.rows = 3;
      addressInput.placeholder = 'المنطقة، الشارع، أقرب نقطة دالة';
      addressLabel.append(addressInput);

      const save = element('button', 'dashboard-save', 'حفظ العنوان');
      save.type = 'submit';
      form.append(cityLabel, addressLabel, save);
      form.addEventListener('submit', event => {
        event.preventDefault();
        city = citySelect.value.trim();
        address = addressInput.value.trim();
        try {
          localStorage.setItem(ADDRESS_KEY, JSON.stringify({ city, address }));
        } catch (_) {}
        applyAddressToCheckout();
        form.querySelectorAll('.dashboard-note').forEach(n => n.remove());
        const status = element('p', 'dashboard-note', 'تم حفظ العنوان بنجاح وسيظهر تلقائياً عند الطلب ✓');
        form.append(status);
      });
      content.append(form);
    }
  }

  tabs.forEach(tab => tab.addEventListener('click', () => {
    active = tab.dataset.dashboardTab;
    render();
  }));
  document.getElementById('dashboardClose')?.addEventListener('click', () => dialog.close());
  window.openAccountDashboard = (state, catalog) => {
    loadSavedAddress();
    store = state;
    products = catalog;
    active = 'overview';
    render();
    if (!dialog.open) dialog.showModal();
  };
})();
