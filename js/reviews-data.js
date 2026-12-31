window.KiavReviews = (() => {
  const key = 'kiav.reviews.drafts.v1';
  function normalize(items) {
    if (!Array.isArray(items)) return [];
    return items.filter(item => item && typeof item === 'object').map(item => ({
      id: String(item.id || ''),
      name: String(item.name || '').trim().slice(0, 60),
      city: String(item.city || '').trim().slice(0, 60),
      text: String(item.text || '').trim().slice(0, 600),
      rating: Math.max(1, Math.min(5, Math.round(Number(item.rating) || 5))),
      date: /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : '',
      productId: String(item.productId || ''),
      published: item.published === true,
      verified: item.verified === true
    })).filter(item => item.id && item.name && item.text);
  }
  function drafts() {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) return normalize(JSON.parse(saved));
    } catch (_) {}
    return normalize((window.KIAV_PUBLISHED_REVIEWS || []).map(item => ({...item, published: true})));
  }
  function save(items) {
    const normalized = normalize(items);
    localStorage.setItem(key, JSON.stringify(normalized));
    return normalized;
  }
  function published(items) {
    return normalize(items).filter(item => item.published).map(({id, name, city, text, rating, date, productId, verified}) =>
      ({id, name, city, text, rating, date, productId, verified}));
  }
  async function fetchFromServer(onlyPublished = false) {
    const url = onlyPublished ? '/api/reviews?published=1' : '/api/reviews';
    const headers = {};
    if (!onlyPublished && window.KiavAuth && typeof window.KiavAuth.getIdToken === 'function') {
      try {
        const token = await window.KiavAuth.getIdToken();
        if (token) headers['Authorization'] = 'Bearer ' + token;
      } catch (_) {}
    }
    const res = await fetch(url, { cache: 'no-store', headers });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? normalize(data) : null;
  }
  async function saveToServer(items) {
    const normalized = save(items);
    const token = window.KiavAuth && typeof window.KiavAuth.getIdToken === 'function'
      ? await window.KiavAuth.getIdToken()
      : null;
    if (!token) throw new Error('unauthorized');
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify(normalized)
    });
    if (!res.ok) throw new Error('server_save_failed');
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data.items) ? normalize(data.items) : normalized;
  }
  return {normalize, drafts, save, published, fetchFromServer, saveToServer};
})();
