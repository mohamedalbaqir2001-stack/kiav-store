(() => {
  const list = document.getElementById('adminReviewList');
  const dialog = document.getElementById('reviewEditor');
  const form = document.getElementById('adminReviewForm');
  const message = document.getElementById('reviewMessage');
  let items = KiavReviews.drafts();
  let editing = null;
  let saving = false;

  function refreshProducts() {
    const select = form.elements.productId;
    const currentVal = select.value;
    while (select.options.length > 1) select.remove(1);
    const products = (window.KiavCatalog && KiavCatalog.read().products) || [];
    products.forEach(product => select.add(new Option(product.title, product.id)));
    select.value = currentVal;
  }
  refreshProducts();
  window.addEventListener('kiav:catalog-updated', refreshProducts);

  function node(tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function action(label, callback) {
    const button = node('button', label);
    button.type = 'button';
    button.addEventListener('click', callback);
    return button;
  }
  function showStatus(text) {
    if (message) message.textContent = text;
  }
  async function persist(successText) {
    if (saving) return false;
    saving = true;
    try {
      items = await KiavReviews.saveToServer(items);
      showStatus(successText || 'تم الحفظ والنشر مباشرة في المتجر ✓');
      render();
      return true;
    } catch (_) {
      try { KiavReviews.save(items); } catch (_) {}
      showStatus('تعذر الاتصال بالسيرفر للحفظ المباشر. حُفظ التعديل محلياً مؤقتاً، حاول مجدداً.');
      render();
      return false;
    } finally {
      saving = false;
    }
  }
  function edit(item) {
    editing = item ? item.id : null;
    form.reset();
    document.getElementById('reviewEditorTitle').textContent = item ? 'تعديل الرأي' : 'إضافة رأي';
    const today = new Date().toISOString().slice(0, 10);
    const values = item ? { ...item, date: item.date || today } : {name: '', city: '', rating: 5, date: today, productId: '', text: '', published: true, verified: false};
    for (const key of ['name', 'city', 'rating', 'date', 'productId', 'text']) form.elements[key].value = values[key] || '';
    form.elements.published.checked = Boolean(values.published);
    form.elements.verified.checked = Boolean(values.verified);
    dialog.showModal();
  }
  function render() {
    list.replaceChildren();
    if (!items.length) list.append(node('p', 'لا توجد آراء بعد. أضف رأياً للبدء.'));
    items.forEach(item => {
      const card = node('article');
      card.className = 'admin-review-card';
      card.append(node('h2', item.name + (item.city ? ' — ' + item.city : '')));
      const meta = '★'.repeat(item.rating) + ' · ' + (item.published ? 'منشور في المتجر ✓' : 'مخفي (بانتظار الموافقة)') + (item.verified ? ' · شراء موثّق' : '');
      card.append(node('p', meta));
      card.append(node('p', item.text));
      const actions = node('div');
      actions.className = 'review-card-actions';
      actions.append(action('تعديل', () => edit(item)));
      actions.append(action(item.published ? 'إخفاء من المتجر' : 'نشر في المتجر', async () => {
        item.published = !item.published;
        await persist(item.published ? 'تم نشر الرأي مباشرة في المتجر ✓' : 'تم إخفاء الرأي من المتجر ✓');
      }));
      actions.append(action('حذف', async () => {
        if (!confirm('هل تريد حذف هذا الرأي نهائياً؟')) return;
        const previous = items.slice();
        items = items.filter(row => row.id !== item.id);
        const ok = await persist('تم حذف الرأي مباشرة من المتجر ✓');
        if (!ok) items = previous;
      }));
      card.append(actions);
      list.append(card);
    });
  }

  async function loadInitial() {
    render();
    try {
      const remote = await KiavReviews.fetchFromServer(false);
      if (remote !== null) {
        items = remote;
        KiavReviews.save(items);
        render();
      }
    } catch (_) {}
  }

  document.getElementById('addReview')?.addEventListener('click', () => edit(null));
  document.getElementById('cancelReview')?.addEventListener('click', () => dialog.close());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const fields = form.elements;
    const item = {
      id: editing || ('review-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)),
      name: fields.name.value.trim(), city: fields.city.value.trim(), text: fields.text.value.trim(),
      rating: Number(fields.rating.value), date: fields.date.value, productId: fields.productId.value,
      published: fields.published.checked, verified: fields.verified.checked
    };
    if (!item.name || !item.city || !item.text) return;
    const previous = items.slice();
    items = editing ? items.map(row => row.id === editing ? item : row) : [item, ...items];
    const ok = await persist(editing ? 'تم تحديث الرأي مباشرة في المتجر ✓' : 'تمت إضافة الرأي وحفظه مباشرة في المتجر ✓');
    if (ok) dialog.close();
    else items = previous;
  });

  document.getElementById('exportReviews')?.addEventListener('click', () => {
    const publicItems = KiavReviews.published(items);
    const source = '// Public reviews backup exported from Kiav Store admin.\nwindow.KIAV_PUBLISHED_REVIEWS = ' +
      JSON.stringify(publicItems, null, 2).replace(/</g, '\\u003c') + ';\n';
    const url = URL.createObjectURL(new Blob([source], {type: 'text/javascript;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reviews-published.js';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus('تم تنزيل نسخة احتياطية من الآراء المنشورة.');
  });

  document.getElementById('exportReviewsExcel')?.addEventListener('click', () => {
    const safe = v => {
      const s = String(v ?? '').replace(/"/g, '""');
      return /^[=+\-@\t\r]/.test(s) ? `"'${s}"` : `"${s}"`;
    };
    const rows = [['الاسم', 'المحافظة', 'التقييم', 'التاريخ', 'الحالة', 'موثّق', 'نص الرأي']];
    items.forEach(r => {
      rows.push([
        safe(r.name),
        safe(r.city),
        Number(r.rating) || 5,
        safe(r.date || ''),
        safe(r.published ? 'منشور' : 'مخفي'),
        safe(r.verified ? 'نعم' : 'لا'),
        safe(r.text)
      ]);
    });
    const csv = '\uFEFF' + rows.map(row => row.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiav-reviews-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showStatus('تم تصدير آراء الزبائن بصيغة Excel (CSV).');
  });

  loadInitial();
})();
