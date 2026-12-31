(() => {
  const section = document.getElementById('reviewsSection');
  if (!section) return;
  const preview = new URLSearchParams(location.search).get('reviewsPreview') === '1';
  const summary = document.getElementById('reviewsSummary');
  const list = document.getElementById('reviewsList');
  const all = document.getElementById('showAllReviews');
  const prev = document.getElementById('reviewsPrev');
  const next = document.getElementById('reviewsNext');
  const dialog = document.getElementById('reviewDialog');
  const form = document.getElementById('reviewForm');

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  const stars = count => '★'.repeat(count) + '☆'.repeat(5 - count);

  function renderReviews(reviews) {
    summary.replaceChildren();
    list.replaceChildren();

    const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
    const score = node('div', 'review-score');
    score.append(node('strong', '', reviews.length ? average.toFixed(1) + ' / 5' : 'لا توجد تقييمات بعد'));
    if (reviews.length) {
      score.append(node('span', 'review-stars', stars(Math.round(average))));
      score.append(node('small', '', reviews.length + ' تقييم'));
    }
    summary.append(score);
    if (reviews.length) {
      const bars = node('div', 'review-bars');
      for (let n = 5; n >= 1; n--) {
        const count = reviews.filter(r => r.rating === n).length;
        const row = node('div', 'review-bar-row');
        const track = node('span', 'review-bar-track');
        const fill = node('span', 'review-bar-fill');
        fill.style.width = (count / reviews.length * 100) + '%';
        track.append(fill);
        row.append(node('span', '', n + ' ★'), track, node('small', '', String(count)));
        bars.append(row);
      }
      summary.append(bars);
    }
    if (!reviews.length) list.append(node('p', 'review-empty', 'بعد ماكو آراء منشورة. تقدر تكون أول من يشارك تجربته.'));
    reviews.forEach(review => {
      const card = node('article', 'review-card');
      const rating = node('div', 'review-stars', stars(review.rating));
      rating.setAttribute('aria-label', review.rating + ' من 5 نجوم');
      card.append(rating, node('p', 'review-quote', review.text));
      const author = node('div', 'review-author');
      author.append(node('span', 'review-avatar', review.name.charAt(0)));
      const info = node('div', '');
      info.append(node('strong', '', review.name), node('small', '', review.city || ''));
      author.append(info);
      if (review.verified) author.append(node('span', 'review-verified', 'شراء موثّق ✓'));
      card.append(author);
      if (review.date) card.append(node('small', 'review-date', review.date));
      const product = typeof PRODUCTS !== 'undefined' && PRODUCTS.find(p => p.id === review.productId);
      if (product) {
        const button = node('button', 'review-product');
        button.type = 'button';
        const image = node('img');
        image.src = product.image;
        image.alt = '';
        image.loading = 'lazy';
        button.append(image, node('span', '', product.title), node('small', '', 'عرض المنتج ←'));
        button.addEventListener('click', () => openQuickView(product.id));
        card.append(button);
      }
      list.append(card);
    });
    const hasCards = reviews.length > 1;
    all.hidden = !hasCards;
    prev.hidden = next.hidden = !hasCards;
  }

  const initialReviews = preview
    ? KiavReviews.published(KiavReviews.drafts())
    : KiavReviews.published((window.KIAV_PUBLISHED_REVIEWS || []).map(r => ({...r, published: true})));
  renderReviews(initialReviews);

  if (!preview && typeof KiavReviews.fetchFromServer === 'function') {
    KiavReviews.fetchFromServer(true)
      .then(remote => {
        if (remote !== null) renderReviews(KiavReviews.published(remote.map(r => ({...r, published: true}))));
      })
      .catch(() => {});
  }

  all.addEventListener('click', () => {
    const expanded = list.classList.toggle('show-all');
    all.textContent = expanded ? 'عرض كسلايدر' : 'عرض جميع الآراء';
    all.setAttribute('aria-expanded', String(expanded));
  });
  const scroll = direction => list.scrollBy({
    left: direction * list.clientWidth * 0.75,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  });
  prev.addEventListener('click', () => scroll(1));
  next.addEventListener('click', () => scroll(-1));
  document.getElementById('writeReview').addEventListener('click', () => {
    if (typeof PRODUCTS !== 'undefined' && form.elements.product.options.length === 1) {
      PRODUCTS.forEach(p => form.elements.product.add(new Option(p.title, p.id)));
    }
    dialog.showModal();
  });
  document.getElementById('closeReview').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(form);
    const productId = String(values.get('product') || '');
    const product = typeof PRODUCTS !== 'undefined' && PRODUCTS.find(p => p.id === productId);
    const payload = {
      name: String(values.get('name') || '').trim(),
      city: String(values.get('city') || '').trim(),
      productId,
      rating: Number(values.get('rating')) || 5,
      text: String(values.get('text') || '').trim()
    };
    fetch('/api/reviews/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});
    const message = [
      'تقييم جديد لمتجر Kiav Store',
      'الاسم: ' + payload.name,
      'المحافظة: ' + payload.city,
      'المنتج: ' + (product ? product.title : 'المتجر'),
      'التقييم: ' + payload.rating + '/5',
      'الرأي: ' + payload.text
    ].join('\n');
    window.open('https://wa.me/9647753973112?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
    dialog.close();
    form.reset();
  });
})();
