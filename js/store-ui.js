    // ---------- Helpers ----------
    function escapeHtml(val) {
      return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function safeAssetUrl(url) {
      const str = String(url ?? '').trim();
      if (/^(?:https?:\/\/|assets\/|preview-art\/|data:image\/(?:png|jpeg|webp|gif|svg\+xml);)/i.test(str)) {
        return escapeHtml(str);
      }
      return '';
    }

    function formatPrice(val) {
      return Math.round(Number(val || 0)).toLocaleString('en-US') + ' د.ع';
    }

    function getShippingFee(city) {
      if (state.cart.length === 0) return 0;
      if (!city || city === 'بغداد') return 5000;
      return 6000;
    }

    function getCartTotals() {
      let subtotal = 0;
      state.cart.forEach(item => {
        const p = PRODUCTS.find(x => x.id === item.id);
        if (p) subtotal += p.price * item.qty;
      });
      const discount = state.promoCode === 'KIAV10' ? Math.round(subtotal * 0.10) : 0;
      const cityEl = document.getElementById('orderCity');
      const shipping = getShippingFee(cityEl ? cityEl.value : 'بغداد');
      const total = Math.max(0, subtotal - discount + shipping);
      return { subtotal, discount, shipping, delivery: shipping, total };
    }

    function isEnglishLang() {
      const lang = (document.documentElement.lang || '').toLowerCase();
      return lang.startsWith('en') || document.documentElement.dir === 'ltr';
    }

    function localizeError(err, fallbackAr, fallbackEn) {
      const en = isEnglishLang();
      const raw = String((err && (err.message || err.error_description)) || err || '').trim();
      const lower = raw.toLowerCase();
      if (!raw) return en ? fallbackEn : fallbackAr;
      if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed') || lower.includes('network request failed')) {
        return en
          ? 'Could not connect to the server. Check your internet connection or Supabase status.'
          : 'تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت أو من تفعيل مشروع Supabase.';
      }
      if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
        return en
          ? 'Incorrect email or password.'
          : 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
      }
      if (lower.includes('email not confirmed')) {
        return en
          ? 'Please confirm your email address before signing in.'
          : 'يرجى تأكيد بريدك الإلكتروني أولاً قبل تسجيل الدخول.';
      }
      if (lower.includes('user already registered') || lower.includes('already been registered')) {
        return en
          ? 'This email is already registered. Try signing in.'
          : 'هذا البريد مسجّل مسبقاً، جرّب تسجيل الدخول.';
      }
      if (lower.includes('password should be at least') || lower.includes('weak password')) {
        return en
          ? 'Password must be at least 6 characters.'
          : 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.';
      }
      if (lower.includes('rate limit') || lower.includes('too many requests')) {
        return en
          ? 'Too many attempts. Please wait a moment and try again.'
          : 'محاولات كثيرة متتالية، يرجى الانتظار قليلاً ثم المحاولة مجدداً.';
      }
      return en ? (fallbackEn || raw) : (fallbackAr || raw);
    }

    function showToast(msg, icon = 'check-circle') {
      const container = document.getElementById('toastContainer');
      if (!container) return;
      const text = (msg && typeof msg === 'object')
        ? (isEnglishLang() ? (msg.en || msg.ar || '') : (msg.ar || msg.en || ''))
        : String(msg ?? '');
      // Prevent duplicate stacked toasts with the exact same message
      [...container.children].forEach(existing => {
        if (existing.dataset.toastText === text) existing.remove();
      });
      while (container.children.length >= 3) {
        container.firstElementChild.remove();
      }
      const el = document.createElement('div');
      el.dataset.toastText = text;
      el.className = 'toast-anim pointer-events-auto bg-white border border-blush-200 shadow-lg rounded-full py-2.5 px-4 flex items-center gap-2 text-xs sm:text-sm font-bold text-[#a50b53]';
      const iconEl = document.createElement('i');
      iconEl.setAttribute('data-lucide', icon);
      iconEl.className = 'w-4 h-4 shrink-0 text-[#ff4f9d]';
      const textEl = document.createElement('span');
      textEl.textContent = text;
      el.append(iconEl, textEl);
      container.appendChild(el);
      if (window.lucide) lucide.createIcons({ nodes: [el] });
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        el.style.transition = 'all 0.25s ease';
        setTimeout(() => el.remove(), 260);
      }, 3200);
    }

    // ---------- Render Categories ----------
    let categoryIconSequence = 0;
    // Switch to categories-pastel to restore the previous illustration set.
    const categoryArtDirectory = 'assets/categories-kawaii';
    function renderCategoryIcon(svg) {
      const prefix = 'category-shading-' + (++categoryIconSequence);
      const gradients = new Map();
      function blend(hex, target, amount) {
        const full = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
        const rgb = [0, 2, 4].map((offset, i) => {
          const value = parseInt(full.slice(offset, offset + 2), 16);
          return Math.round(value + (target[i] - value) * amount).toString(16).padStart(2, '0');
        });
        return '#' + rgb.join('');
      }
      const shaded = svg.replace(/fill="#([0-9a-f]{6}|[0-9a-f]{3})"/gi, (match, hex) => {
        const full = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
        const brightness = parseInt(full.slice(0, 2), 16) + parseInt(full.slice(2, 4), 16) + parseInt(full.slice(4, 6), 16);
        if (brightness < 250) return match;
        if (!gradients.has(full)) gradients.set(full, prefix + '-' + gradients.size);
        return 'fill="url(#' + gradients.get(full) + ')"';
      });
      const gradientsMarkup = [...gradients].map(([hex, id]) =>
        '<radialGradient id="' + id + '" cx="30%" cy="22%" r="85%">' +
        '<stop offset="0%" stop-color="' + blend(hex, [255, 255, 255], .48) + '"/>' +
        '<stop offset="48%" stop-color="#' + hex + '"/>' +
        '<stop offset="100%" stop-color="' + blend(hex, [92, 30, 63], .27) + '"/>' +
        '</radialGradient>'
      ).join('');
      const depthId = prefix + '-depth';
      const depth = '<filter id="' + depthId + '" x="-25%" y="-25%" width="155%" height="160%" color-interpolation-filters="sRGB">' +
        '<feOffset in="SourceAlpha" dx="1" dy="1.5" result="edge1"/>' +
        '<feOffset in="SourceAlpha" dx="2" dy="3" result="edge2"/>' +
        '<feOffset in="SourceAlpha" dx="2.8" dy="4.5" result="edge3"/>' +
        '<feFlood flood-color="#97456e" result="shade"/>' +
        '<feComposite in="shade" in2="edge3" operator="in" result="base"/>' +
        '<feFlood flood-color="#c8759b" result="mid"/>' +
        '<feComposite in="mid" in2="edge2" operator="in" result="middle"/>' +
        '<feFlood flood-color="#eda5c5" result="rim"/>' +
        '<feComposite in="rim" in2="edge1" operator="in" result="topedge"/>' +
        '<feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="soft"/>' +
        '<feSpecularLighting in="soft" surfaceScale="3" specularConstant=".45" specularExponent="18" lighting-color="#fff5fa" result="shine">' +
        '<feDistantLight azimuth="225" elevation="55"/></feSpecularLighting>' +
        '<feComposite in="shine" in2="SourceAlpha" operator="in" result="maskedShine"/>' +
        '<feComposite in="SourceGraphic" in2="maskedShine" operator="arithmetic" k1="0" k2="1" k3=".38" k4="0" result="lit"/>' +
        '<feMerge><feMergeNode in="base"/><feMergeNode in="middle"/><feMergeNode in="topedge"/><feMergeNode in="lit"/></feMerge></filter>';
      return shaded.replace('>', '><defs>' + gradientsMarkup + depth + '</defs><g filter="url(#' + depthId + ')">')
        .replace('</svg>', '</g></svg>');
    }
    function showCategoryResults() {
      renderProducts();
      const grid = document.getElementById('productsGrid');
      [...grid.querySelectorAll('.product-card')].forEach((card, index) => {
        card.classList.add('category-result-enter');
        card.style.setProperty('--category-delay', Math.min(index * 35, 210) + 'ms');
      });
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('productsSection').scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth', block: 'start'
      });
    }

    function renderCategories() {
      const grid = document.getElementById('categoryGrid');
      const menu = document.getElementById('catsDropdownMenu');
      grid.innerHTML = CATEGORIES.map(cat => {
        const isActive = (state.filterMode === 'category' && state.activeCategory === cat.id) || (cat.id === 'all' && state.filterMode === 'all');
        const hasIllustration = ['all', 'gifts', 'kitty', 'accessories', 'mugs', 'plush', 'bags', 'decor'].includes(cat.id);
        const illustration = hasIllustration
          ? `<img class="category-art-image" src="${categoryArtDirectory}/${cat.id}.webp" alt="" width="96" height="96" decoding="async">`
          : renderCategoryIcon(window.KiavCategoryArt?.[cat.id] || cat.svg);
        return `
          <button type="button" data-cat-id="${escapeHtml(cat.id)}" class="cat-tile ${isActive ? 'active' : ''} bg-[#fceaf2]/95 border border-white rounded-2xl p-3 sm:p-3.5 flex flex-col items-center justify-center gap-2 shadow-sm text-center cursor-pointer">
            <div class="category-illustration" aria-hidden="true">${illustration}</div>
            <span class="text-xs sm:text-[13px] font-extrabold text-[#4e2236] leading-tight">${escapeHtml(cat.name)}</span>
          </button>
        `;
      }).join('');

      menu.innerHTML = CATEGORIES.map(cat => `
        <button type="button" data-menu-cat="${escapeHtml(cat.id)}" class="w-full text-right px-3.5 py-2 rounded-xl text-sm font-bold text-[#57263b] hover:bg-blush-100 hover:text-[#c2186a] transition flex items-center justify-between">
          <span class="category-menu-copy">
            <span>${escapeHtml(cat.name)}</span>
          </span>
          <i data-lucide="chevron-left" class="w-3.5 h-3.5 opacity-60"></i>
        </button>
      `).join('');

      grid.querySelectorAll('[data-cat-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-cat-id');
          state.searchQuery = '';
          syncSearchInputs('');
          if (id === 'all') {
            state.filterMode = 'all';
            state.activeCategory = 'all';
          } else {
            state.filterMode = 'category';
            state.activeCategory = id;
          }
          renderCategories();
          showCategoryResults();
        });
      });

      menu.querySelectorAll('[data-menu-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-menu-cat');
          menu.classList.add('hidden');
          state.searchQuery = '';
          syncSearchInputs('');
          state.filterMode = id === 'all' ? 'all' : 'category';
          state.activeCategory = id;
          renderCategories();
          showCategoryResults();
        });
      });

      const exit = document.createElement('button');
      exit.type = 'button';
      exit.className = 'category-menu-exit';
      exit.textContent = 'خروج من القائمة';
      exit.addEventListener('click', () => {
        menu.classList.add('hidden');
        document.getElementById('catsDropdownBtn').focus();
      });
      menu.append(exit);

      if (window.lucide) lucide.createIcons({ nodes: [menu] });
    }

    // ---------- Render Products ----------
    function getFilteredProducts() {
      let list = [...PRODUCTS];
      const q = state.searchQuery.trim().toLowerCase();
      if (q) {
        return list.filter(p =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      if (state.filterMode === 'featured') {
        return list.filter(p => p.featured);
      }
      if (state.filterMode === 'deals') {
        return list.filter(p => p.oldPrice !== null);
      }
      if (state.filterMode === 'bestsellers') {
        return list.filter(p => p.bestseller);
      }
      if (state.filterMode === 'category' && state.activeCategory !== 'all') {
        return list.filter(p => p.category === state.activeCategory);
      }
      if (state.filterMode === 'occasion' && typeof window.KiavFilterByOccasion === 'function') {
        return list.filter(p => window.KiavFilterByOccasion(p, state.activeOccasion));
      }
      return list;
    }

    function updateSectionHeader() {
      const titleEl = document.getElementById('productsTitle');
      const clearBtn = document.getElementById('clearFilterBtn');
      const viewAllLabel = document.getElementById('viewAllLabel');

      if (state.searchQuery.trim()) {
        titleEl.textContent = `نتائج البحث: "${state.searchQuery.trim()}"`;
        clearBtn.classList.remove('hidden');
        viewAllLabel.textContent = 'عرض الكل';
        return;
      }
      if (state.filterMode === 'featured') {
        titleEl.textContent = 'منتجات مميزة';
        clearBtn.classList.add('hidden');
        viewAllLabel.textContent = 'عرض الكل';
      } else if (state.filterMode === 'all') {
        titleEl.textContent = 'جميع المنتجات';
        clearBtn.classList.remove('hidden');
        viewAllLabel.textContent = 'عرض المميزة';
      } else if (state.filterMode === 'deals') {
        titleEl.textContent = 'عروض خاصة';
        clearBtn.classList.remove('hidden');
        viewAllLabel.textContent = 'عرض الكل';
      } else if (state.filterMode === 'bestsellers') {
        titleEl.textContent = 'الأكثر مبيعاً';
        clearBtn.classList.remove('hidden');
        viewAllLabel.textContent = 'عرض الكل';
      } else if (state.filterMode === 'category') {
        const cat = CATEGORIES.find(c => c.id === state.activeCategory);
        titleEl.textContent = cat ? cat.name : 'منتجات مميزة';
        clearBtn.classList.remove('hidden');
        viewAllLabel.textContent = 'عرض الكل';
      }
    }

    function renderProducts() {
      updateSectionHeader();
      const grid = document.getElementById('productsGrid');
      const empty = document.getElementById('emptyState');
      const list = getFilteredProducts();

      if (list.length === 0) {
        grid.innerHTML = '';
        empty.classList.remove('hidden');
        return;
      }
      empty.classList.add('hidden');

      grid.innerHTML = list.map(p => {
        const wished = state.wishlist.includes(p.id);
        const pid = escapeHtml(p.id);
        const lowStock = (p.stock != null && p.stock > 0 && p.stock <= 5) ? `باقي ${p.stock}` : '';
        const badgeText = p.badge || lowStock;
        return `
          <article class="product-card bg-white rounded-[22px] border border-blush-200/75 shadow-card p-2.5 flex flex-col">
            <div class="relative rounded-2xl overflow-hidden bg-blush-50 aspect-square mb-2.5 cursor-pointer" data-quick="${pid}">
              <img src="${safeAssetUrl(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" width="640" height="640" class="product-img w-full h-full object-cover" />
              ${badgeText ? `<span class="absolute top-2 right-2 bg-[#c81267] text-white text-[11px] font-black px-2.5 py-0.5 rounded-full shadow">${escapeHtml(badgeText)}</span>` : ''}
              <button type="button" data-wish="${pid}" aria-label="${wished ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}" aria-pressed="${wished}" class="absolute top-2 left-2 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-sm flex items-center justify-center transition">
                <i data-lucide="heart" class="w-4 h-4 ${wished ? 'text-[#ff4f9d] fill-[#ff4f9d]' : 'text-[#b56689]'}"></i>
              </button>
            </div>
            <button type="button" data-quick="${pid}" class="text-sm font-extrabold text-[#4a2335] hover:text-[#c2186a] text-center line-clamp-1 mb-1 transition">${escapeHtml(p.title)}</button>
            <div class="flex items-center justify-center gap-2 mb-3">
              <span class="text-base font-black text-[#e01e74]">${formatPrice(p.price)}</span>
              ${p.oldPrice ? `<span class="text-xs font-semibold text-[#b38b9d] line-through">${formatPrice(p.oldPrice)}</span>` : ''}
            </div>
            <button type="button" data-add="${pid}" class="mt-auto w-full btn-pink text-white text-xs font-extrabold py-2 rounded-full inline-flex items-center justify-center gap-1.5 shadow-sm">
              <i data-lucide="shopping-cart" class="w-3.5 h-3.5"></i>
              <span>أضف إلى السلة</span>
            </button>
          </article>
        `;
      }).join('');

      grid.querySelectorAll('[data-add]').forEach(btn => {
        btn.addEventListener('click', () => addToCart(btn.getAttribute('data-add'), 1));
      });
      grid.querySelectorAll('[data-wish]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleWishlist(btn.getAttribute('data-wish'));
        });
      });
      grid.querySelectorAll('[data-quick]').forEach(el => {
        el.addEventListener('click', () => openQuickView(el.getAttribute('data-quick')));
      });

      if (window.lucide) lucide.createIcons({ nodes: [grid] });
    }

    // ---------- Cart & Wishlist Logic ----------
    function addToCart(productId, qty = 1) {
      const p = PRODUCTS.find(x => x.id === productId);
      if (!p) return;
      const existing = state.cart.find(item => item.id === productId);
      if (existing) existing.qty += qty;
      else state.cart.push({ id: productId, qty });
      persistState();
      updateBadges();
      renderCartDrawer();
      showToast(`تمت إضافة "${p.title}" إلى السلة`, 'shopping-cart');
    }

    function updateCartQty(productId, delta) {
      const idx = state.cart.findIndex(item => item.id === productId);
      if (idx === -1) return;
      state.cart[idx].qty += delta;
      if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
      persistState();
      updateBadges();
      renderCartDrawer();
    }

    function removeFromCart(productId) {
      state.cart = state.cart.filter(item => item.id !== productId);
      persistState();
      updateBadges();
      renderCartDrawer();
    }

    function toggleWishlist(productId) {
      const p = PRODUCTS.find(x => x.id === productId);
      if (!p) return;
      const idx = state.wishlist.indexOf(productId);
      if (idx === -1) {
        state.wishlist.push(productId);
        showToast(`أضفت "${p.title}" للمفضلة`, 'bookmark-check');
      } else {
        state.wishlist.splice(idx, 1);
        showToast(`أزلت "${p.title}" من المفضلة`, 'bookmark-minus');
      }
      persistState();
      updateBadges();
      renderProducts();
      renderWishlistDrawer();
    }

    function updateBadges() {
      const cartCount = state.cart.reduce((sum, i) => sum + i.qty, 0);
      document.getElementById('cartBadge').textContent = cartCount;
      document.getElementById('cartDrawerCount').textContent = cartCount;
      document.getElementById('wishlistBadge').textContent = state.wishlist.length;
      document.getElementById('wishlistDrawerCount').textContent = state.wishlist.length;
    }

    function renderCartDrawer() {
      const box = document.getElementById('cartItemsContainer');
      const checkoutBtn = document.getElementById('checkoutOpenBtn');
      if (state.cart.length === 0) {
        box.innerHTML = `
          <div class="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <div class="w-16 h-16 rounded-full bg-blush-100 text-[#ff4f9d] flex items-center justify-center mb-3">
              <i data-lucide="shopping-bag" class="w-8 h-8"></i>
            </div>
            <p class="font-extrabold text-[#a50b53] mb-1">السلة فارغة حالياً</p>
            <p class="text-xs text-[#7a4b61]">اختار هداياك المفضلة وأضفها للسلة</p>
          </div>`;
        checkoutBtn.disabled = true;
      } else {
        checkoutBtn.disabled = false;
        box.innerHTML = state.cart.map(item => {
          const p = PRODUCTS.find(x => x.id === item.id);
          if (!p) return '';
          const pid = escapeHtml(p.id);
          return `
            <div class="flex gap-3 bg-blush-50/70 rounded-2xl p-2.5 border border-blush-100 items-center">
              <img src="${safeAssetUrl(p.image)}" alt="${escapeHtml(p.title)}" class="w-16 h-16 rounded-xl object-cover shrink-0 border border-white" />
              <div class="flex-1 min-w-0">
                <h4 class="text-sm font-extrabold text-[#4a2335] truncate">${escapeHtml(p.title)}</h4>
                <p class="text-xs font-black text-[#e01e74] mb-1.5">${formatPrice(p.price)}</p>
                <div class="flex items-center gap-2">
                  <button type="button" data-qty-minus="${pid}" class="w-6 h-6 rounded-full bg-white border border-blush-200 text-[#c2186a] font-bold flex items-center justify-center hover:bg-blush-100">-</button>
                  <span class="text-xs font-extrabold w-5 text-center">${Number(item.qty) || 1}</span>
                  <button type="button" data-qty-plus="${pid}" class="w-6 h-6 rounded-full bg-white border border-blush-200 text-[#c2186a] font-bold flex items-center justify-center hover:bg-blush-100">+</button>
                </div>
              </div>
              <button type="button" data-rm="${pid}" aria-label="حذف" class="w-8 h-8 rounded-full hover:bg-blush-200/70 text-[#b36c8d] hover:text-[#c2186a] flex items-center justify-center transition">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>`;
        }).join('');

        box.querySelectorAll('[data-qty-minus]').forEach(b => b.addEventListener('click', () => updateCartQty(b.getAttribute('data-qty-minus'), -1)));
        box.querySelectorAll('[data-qty-plus]').forEach(b => b.addEventListener('click', () => updateCartQty(b.getAttribute('data-qty-plus'), 1)));
        box.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => removeFromCart(b.getAttribute('data-rm'))));
      }

      const totals = getCartTotals();
      document.getElementById('cartSubtotal').textContent = formatPrice(totals.subtotal);
      document.getElementById('cartShipping').textContent = formatPrice(totals.shipping);
      document.getElementById('cartTotal').textContent = formatPrice(totals.total);
      document.getElementById('checkoutTotalDisplay').textContent = formatPrice(totals.total);

      const discountRow = document.getElementById('cartDiscountRow');
      if (totals.discount > 0) {
        discountRow.classList.remove('hidden');
        document.getElementById('promoCodeLabel').textContent = state.promoCode;
        document.getElementById('cartDiscountAmount').textContent = '-' + formatPrice(totals.discount);
      } else {
        discountRow.classList.add('hidden');
      }

      if (window.lucide) lucide.createIcons({ nodes: [box] });
    }

    function renderWishlistDrawer() {
      const box = document.getElementById('wishlistItemsContainer');
      if (state.wishlist.length === 0) {
        box.innerHTML = `
          <div class="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <div class="w-16 h-16 rounded-full bg-blush-100 text-[#ff4f9d] flex items-center justify-center mb-3">
              <i data-lucide="bookmark" class="w-8 h-8"></i>
            </div>
            <p class="font-extrabold text-[#a50b53] mb-1">قائمة المفضلة فارغة</p>
            <p class="text-xs text-[#7a4b61]">اضغط على أيقونة القلب لحفظ منتجاتك المفضلة</p>
          </div>`;
      } else {
        box.innerHTML = state.wishlist.map(id => {
          const p = PRODUCTS.find(x => x.id === id);
          if (!p) return '';
          const pid = escapeHtml(p.id);
          return `
            <div class="flex gap-3 bg-blush-50/70 rounded-2xl p-2.5 border border-blush-100 items-center">
              <img src="${safeAssetUrl(p.image)}" alt="${escapeHtml(p.title)}" class="w-16 h-16 rounded-xl object-cover shrink-0 border border-white" />
              <div class="flex-1 min-w-0">
                <h4 class="text-sm font-extrabold text-[#4a2335] truncate">${escapeHtml(p.title)}</h4>
                <p class="text-xs font-black text-[#e01e74] mb-1.5">${formatPrice(p.price)}</p>
                <button type="button" data-wish-to-cart="${pid}" class="btn-pink text-white text-[11px] font-bold px-3 py-1 rounded-full">أضف للسلة</button>
              </div>
              <button type="button" data-wish-rm="${pid}" aria-label="إزالة" class="w-8 h-8 rounded-full hover:bg-blush-200/70 text-[#ff4f9d] flex items-center justify-center">
                <i data-lucide="x" class="w-4 h-4"></i>
              </button>
            </div>`;
        }).join('');
        box.querySelectorAll('[data-wish-to-cart]').forEach(b => b.addEventListener('click', () => addToCart(b.getAttribute('data-wish-to-cart'), 1)));
        box.querySelectorAll('[data-wish-rm]').forEach(b => b.addEventListener('click', () => toggleWishlist(b.getAttribute('data-wish-rm'))));
      }
      if (window.lucide) lucide.createIcons({ nodes: [box] });
    }

