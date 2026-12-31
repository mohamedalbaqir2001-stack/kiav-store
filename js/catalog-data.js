// Browser-local catalog drafts shared by the storefront and catalog editor.
window.KiavCatalog = (() => {
  const key = 'kiav.catalog.v1';
  const copy = value => JSON.parse(JSON.stringify(value));
  function read() {
    try {
      const saved = localStorage.getItem(key);
      return saved ? normalize(JSON.parse(saved)) : copy(window.KIAV_CATALOG_SEED);
    } catch (error) {
      return copy(window.KIAV_CATALOG_SEED);
    }
  }
  function normalize(data) {
    if (!data || typeof data !== 'object') {
      throw new Error('صيغة الكتالوج غير صحيحة.');
    }
    data = { ...data, products: Array.isArray(data.products) ? data.products : [], categories: Array.isArray(data.categories) ? data.categories : [], banners: Array.isArray(data.banners) ? data.banners : [] };
    if (data.currency && data.currency !== 'IQD') throw new Error('عملة الكتالوج غير مدعومة.');
    const legacyRate = 1;
    const rawCats = Array.isArray(data.categories) && data.categories.length ? data.categories : (window.KIAV_CATALOG_SEED?.categories || []);
    const categories = rawCats.map(c => ({id: String(c.id || ''), name: String(c.name || '').trim(), nameEn: String(c.nameEn || '').trim()}));
    if (categories.some(c => !c.id || !c.name || c.id === 'all') || new Set(categories.map(c => c.id)).size !== categories.length) {
      throw new Error('تحقق من أسماء الأقسام ومعرفاتها.');
    }
    const ids = new Set(categories.map(c => c.id));
    const products = data.products.map(p => {
      const price = Number(p.price);
      const stock = p.stock === null || p.stock === '' || p.stock === undefined ? null : Number(p.stock);
      const oldPrice = p.oldPrice === null || p.oldPrice === '' || p.oldPrice === undefined ? null : Number(p.oldPrice);
      if (!p.id || !String(p.title || '').trim() || !Number.isFinite(price) || price < 0 ||
          (stock !== null && (!Number.isInteger(stock) || stock < 0)) ||
          (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0))) {
        throw new Error('تحقق من بيانات المنتجات والأسعار والكميات والأقسام.');
      }
      const normalizedImage = String(p.image || '').replace(/^(assets\/catalog\/(?:image-\d+|store-logo))\.svg$/i, '$1.webp');
      const fixedPrice = price >= 1000000 && price % 1510 === 0 ? Math.round(price / 1510) : Math.round(price);
      const fixedOldPrice = oldPrice === null ? null : (oldPrice >= 1000000 && oldPrice % 1510 === 0 ? Math.round(oldPrice / 1510) : Math.round(oldPrice));
      return {id: String(p.id), title: String(p.title).trim(), titleEn: String(p.titleEn || '').trim(),
        titleKu: String(p.titleKu || '').trim(),
        descriptionEn: String(p.descriptionEn || '').trim(), descriptionKu: String(p.descriptionKu || '').trim(), price: fixedPrice,
        oldPrice: fixedOldPrice, stock,
        category: p.category, description: String(p.description || ''), badge: String(p.badge || ''),
        featured: Boolean(p.featured), bestseller: Boolean(p.bestseller), image: normalizedImage};
    });
    if (new Set(products.map(p => p.id)).size !== products.length) throw new Error('معرفات المنتجات مكررة.');
    const banners = data.banners.map(b => ({id: String(b.id || ''), title: String(b.title || '').trim(),
      description: String(b.description || ''), titleEn: String(b.titleEn || '').trim(),
      descriptionEn: String(b.descriptionEn || '').trim(), active: Boolean(b.active),
      image: b.image ? String(b.image) : ''}));
    if (banners.some(b => !b.id || !b.title) || new Set(banners.map(b => b.id)).size !== banners.length) {
      throw new Error('تحقق من عناوين البنرات ومعرفاتها.');
    }
    return {currency: 'IQD', products, categories, banners};
  }
  function save(data) {
    const normalized = normalize(data);
    localStorage.setItem(key, JSON.stringify(normalized));
    try {
      if (window.KiavAuth && typeof window.KiavAuth.getIdToken === 'function') {
        window.KiavAuth.getIdToken().then(token => {
          if (!token) return;
          fetch('/api/catalog', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify(normalized)
          }).catch(() => {});
        }).catch(() => {});
      }
    } catch (_) {}
    return normalized;
  }
  async function saveToServer(data) {
    const normalized = normalize(data);
    localStorage.setItem(key, JSON.stringify(normalized));
    const token = window.KiavAuth && typeof window.KiavAuth.getIdToken === 'function'
      ? await window.KiavAuth.getIdToken()
      : null;
    if (!token) throw new Error('unauthorized');
    const res = await fetch('/api/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify(normalized)
    });
    if (!res.ok) throw new Error('server_save_failed');
    window.dispatchEvent(new CustomEvent('kiav:catalog-updated', { detail: normalized }));
    return normalized;
  }
  try {
    fetch('/api/catalog', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(remote => {
        if (!remote) return;
        const normalized = normalize(remote);
        localStorage.setItem(key, JSON.stringify(normalized));
        window.dispatchEvent(new CustomEvent('kiav:catalog-updated', { detail: normalized }));
      })
      .catch(() => {});
  } catch (_) {}
  return {read, save, saveToServer, normalize, seed: () => copy(window.KIAV_CATALOG_SEED)};
})();
