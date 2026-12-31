document.addEventListener('DOMContentLoaded', () => {
  if (!window.KiavCatalog || typeof PRODUCTS === 'undefined' || typeof CATEGORIES === 'undefined') return;
  const originalProducts = new Map(PRODUCTS.map(p => [p.id, p]));
  const originalCategories = new Map(CATEGORIES.map(c => [c.id, c]));
  const fallbackImage = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" fill="#fff0f7"/><rect x="55" y="95" width="130" height="90" rx="12" fill="#ff9ac7"/><rect x="48" y="78" width="144" height="25" rx="8" fill="#ff69a8"/><path d="M110 78h20v107h-20z" fill="#c2186a"/><path d="M120 78C75 78 80 37 99 48c12 7 21 30 21 30zm0 0c45 0 40-41 21-30-12 7-21 30-21 30z" fill="#e63384"/></svg>');
  const genericSvg = originalCategories.get('gifts')?.svg || originalCategories.get('all')?.svg;
  const all = originalCategories.get('all');

  const originalAdd = addToCart;
  addToCart = (id, qty = 1) => {
    const product = PRODUCTS.find(p => p.id === id);
    const current = state.cart.find(item => item.id === id)?.qty || 0;
    if (product?.stock != null && current + qty > product.stock) {
      showToast('الكمية المطلوبة تتجاوز المتوفر', 'alert-circle');
      return;
    }
    originalAdd(id, qty);
  };
  const originalUpdate = updateCartQty;
  updateCartQty = (id, delta) => {
    const product = PRODUCTS.find(p => p.id === id);
    const current = state.cart.find(item => item.id === id)?.qty || 0;
    if (delta > 0 && product?.stock != null && current + delta > product.stock) {
      showToast('الكمية المطلوبة تتجاوز المتوفر', 'alert-circle');
      return;
    }
    originalUpdate(id, delta);
  };

  function applyCatalog(catalog) {
    if (!catalog) return;
    PRODUCTS.splice(0, PRODUCTS.length, ...catalog.products.map(p => ({
      ...p, image: p.image || originalProducts.get(p.id)?.image || fallbackImage
    })));
    CATEGORIES.splice(0, CATEGORIES.length, ...(all ? [all] : []), ...catalog.categories.map(c => ({
      ...c, svg: originalCategories.get(c.id)?.svg || genericSvg
    })));
    state.cart = state.cart.filter(item => PRODUCTS.some(p => p.id === item.id && p.stock !== 0))
      .map(item => {
        const product = PRODUCTS.find(p => p.id === item.id);
        return {...item, qty: product.stock == null ? item.qty : Math.min(item.qty, product.stock)};
      });
    state.wishlist = state.wishlist.filter(id => PRODUCTS.some(p => p.id === id));
    persistState();
    renderCategories();
    renderProducts();
    updateBadges();
    renderCartDrawer();

    document.querySelectorAll('.kiav-campaigns').forEach(el => el.remove());
    const active = (catalog.banners || []).filter(b => b.active);
    const hero = document.getElementById('heroSection');
    if (hero && active.length) {
      const strip = document.createElement('section');
      strip.className = 'kiav-campaigns';
      strip.setAttribute('aria-label', 'إعلانات المتجر');
      active.forEach(b => {
        const card = document.createElement('article');
        const title = document.createElement('strong');
        const description = document.createElement('p');
        title.textContent = b.title;
        description.textContent = b.description;
        card.append(title, description);
        strip.append(card);
      });
      hero.insertAdjacentElement('afterend', strip);
    }
  }

  applyCatalog(KiavCatalog.read());
  window.addEventListener('kiav:catalog-updated', event => {
    if (event.detail) applyCatalog(event.detail);
  });
});
