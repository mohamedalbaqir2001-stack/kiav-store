document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  const form = $('editForm');
  const dialog = $('editor');
  const field = name => form.elements.namedItem(name);
  const labels = {products: 'المنتجات', categories: 'التصنيفات', inventory: 'المخزون', banners: 'البنرات'};
  const addLabels = {products: 'إضافة منتج', categories: 'إضافة تصنيف', banners: 'إضافة بنر'};
  let data = KiavCatalog.read();
  let tab = 'products';
  let editingId = null;
  let saving = false;
  const id = () => 'item-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const clone = value => JSON.parse(JSON.stringify(value));
  function message(text) { $('message').textContent = text; }
  async function commit(next, text) {
    if (saving) return false;
    saving = true;
    try {
      data = await KiavCatalog.saveToServer(next);
      render();
      message(text);
      return true;
    } catch (error) {
      try {
        data = KiavCatalog.save(next);
        render();
      } catch (_) {}
      message('تعذر الحفظ على السيرفر. حُفظ التعديل مؤقتاً في المتصفح، حاول مجدداً. ' + (error.message || ''));
      return false;
    } finally {
      saving = false;
    }
  }
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function action(label, fn, className) {
    const button = element('button', label, className);
    button.type = 'button';
    button.addEventListener('click', fn);
    return button;
  }
  function categoryName(key) { return data.categories.find(c => c.id === key)?.name || 'بدون تصنيف'; }
  function render() {
    $('sectionTitle').textContent = labels[tab];
    $('addItem').textContent = addLabels[tab] || '';
    $('addItem').hidden = tab === 'inventory';
    document.querySelectorAll('[data-tab]').forEach(button => {
      if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    const list = $('items');
    list.replaceChildren();
    const query = $('filter').value.trim().toLowerCase();
    const rows = tab === 'inventory' ? data.products : data[tab];
    const filtered = rows.filter(row => [row.title, row.name, row.category, categoryName(row.category)]
      .filter(Boolean).join(' ').toLowerCase().includes(query));
    if (!filtered.length) list.append(element('p', 'لا توجد عناصر للعرض.', 'notice'));
    for (const row of filtered) {
      const card = element('article', undefined, 'item');
      const head = element('div', undefined, 'item-head');
      if ((tab === 'products' || tab === 'banners') && row.image) {
        const thumb = document.createElement('img');
        const src = String(row.image).replace(/^\.\//, '');
        thumb.src = src.startsWith('http') || src.startsWith('data:') ? src : `../${src}`;
        thumb.alt = row.title || row.name || '';
        thumb.style.cssText = 'width:52px;height:52px;object-fit:cover;border-radius:12px;border:1px solid rgba(255,111,176,0.25);flex-shrink:0;';
        head.style.display = 'flex';
        head.style.alignItems = 'center';
        head.style.gap = '0.75rem';
        head.append(thumb);
      }
      head.append(element('h2', row.title || row.name));
      card.append(head);
      if (tab === 'products') {
        card.append(element('p', categoryName(row.category) + ' · ' + Math.round(row.price).toLocaleString('en-US') + ' د.ع'));
        card.append(element('p', row.description || 'بدون وصف'));
      } else if (tab === 'categories') {
        card.append(element('p', 'عدد المنتجات · ' + data.products.filter(p => p.category === row.id).length));
      } else if (tab === 'banners') {
        card.append(element('p', (row.active ? 'ظاهر في المتجر · ' : 'مخفي · ') + (row.description || '')));
      }
      const actions = element('div', undefined, 'actions');
      if (tab === 'inventory') {
        const input = element('input', undefined, 'stock-input');
        input.type = 'number'; input.min = '0'; input.step = '1';
        input.value = row.stock ?? ''; input.placeholder = 'غير محدد';
        input.setAttribute('aria-label', 'كمية ' + row.title);
        actions.append(input, action('حفظ الكمية', async () => {
          if (!input.reportValidity()) return;
          const next = clone(data);
          next.products.find(p => p.id === row.id).stock = input.value === '' ? null : Number(input.value);
          await commit(next, 'تم حفظ كمية المخزون مباشرة في المتجر ✓');
        }));
      } else {
        actions.append(action('تعديل', () => openEditor(row)));
        actions.append(action('حذف', () => remove(row), 'danger'));
      }
      card.append(actions);
      list.append(card);
    }
  }
  async function remove(row) {
    if (tab === 'categories' && data.products.some(p => p.category === row.id)) {
      message('انقل منتجات هذا التصنيف إلى تصنيف آخر أولاً.');
      return;
    }
    if (!confirm('هل تريد حذف هذا العنصر نهائياً من المتجر؟')) return;
    const next = clone(data);
    next[tab] = next[tab].filter(item => (row.id !== undefined ? item.id !== row.id : item.title !== row.title && item.name !== row.name));
    await commit(next, 'تم حذف العنصر مباشرة من المتجر ✓');
  }
  function openEditor(row) {
    editingId = row?.id || null;
    form.reset();
    const kind = tab === 'products' ? 'productFields' : tab === 'categories' ? 'categoryFields' : 'bannerFields';
    for (const name of ['productFields', 'categoryFields', 'bannerFields']) {
      const section = $(name);
      section.hidden = name !== kind;
      section.querySelectorAll('input,select,textarea').forEach(input => { input.disabled = name !== kind; });
    }
    $('dialogTitle').textContent = editingId ? 'تعديل العنصر' : addLabels[tab];
    if (tab === 'products') {
      if (!data.categories.length) { message('أضف تصنيفاً أولاً.'); return; }
      field('category').replaceChildren(...data.categories.map(c => {
        const option = element('option', c.name); option.value = c.id; return option;
      }));
      for (const key of ['title', 'titleEn', 'titleKu', 'price', 'oldPrice', 'stock', 'description', 'descriptionEn', 'descriptionKu']) field(key).value = row?.[key] ?? '';
      field('category').value = row?.category || data.categories[0].id;
      field('featured').checked = !!row?.featured;
      field('bestseller').checked = !!row?.bestseller;
    } else if (tab === 'categories') {
      field('categoryName').value = row?.name || '';
      field('categoryNameEn').value = row?.nameEn || '';
    } else {
      field('bannerTitle').value = row?.title || '';
      field('bannerDescription').value = row?.description || '';
      field('bannerTitleEn').value = row?.titleEn || '';
      field('bannerDescriptionEn').value = row?.descriptionEn || '';
      field('active').checked = row ? row.active : true;
    }
    dialog.showModal();
  }
  function readImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 800;
          let w = img.width, h = img.height;
          if (w > max || h > max) {
            if (w > h) { h = Math.round((h * max) / w); w = max; }
            else { w = Math.round((w * max) / h); h = max; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/webp', 0.82));
        };
        img.onerror = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('تعذر قراءة الصورة.'));
      reader.readAsDataURL(file);
    });
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const next = clone(data);
    const index = next[tab].findIndex(row => row.id === editingId);
    const previous = index >= 0 ? next[tab][index] : {};
    let row;
    try {
      if (tab === 'products') {
        const file = field('imageFile').files[0];
        const urlVal = field('imageUrl') ? field('imageUrl').value.trim() : '';
        const image = file ? await readImage(file) : (urlVal || previous.image || '');
        row = {...previous, id: editingId || id(), title: field('title').value.trim(), titleEn: field('titleEn').value.trim(),
          descriptionEn: field('descriptionEn').value.trim(),
          price: Number(field('price').value), oldPrice: field('oldPrice').value === '' ? null : Number(field('oldPrice').value),
          stock: field('stock').value === '' ? null : Number(field('stock').value), category: field('category').value,
          description: field('description').value, featured: field('featured').checked,
          bestseller: field('bestseller').checked, image};
      } else if (tab === 'categories') {
        row = {id: editingId || id(), name: field('categoryName').value.trim(), nameEn: field('categoryNameEn').value.trim()};
        if (!row.name) { alert('أدخل اسم التصنيف.'); return; }
      } else {
        row = {...previous, id: editingId || id(), title: field('bannerTitle').value.trim(),
          titleEn: field('bannerTitleEn').value.trim(), descriptionEn: field('bannerDescriptionEn').value.trim(),
          description: field('bannerDescription').value, active: field('active').checked};
        if (!row.title) { alert('أدخل عنوان البنر.'); return; }
      }
      if (index >= 0) next[tab][index] = row;
      else next[tab].push(row);
      const ok = await commit(next, 'تم الحفظ والنشر مباشرة في المتجر ✓');
      if (ok) dialog.close();
    } catch (error) { alert(error.message || 'تعذر حفظ التعديل.'); }
  });
  document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
    tab = button.dataset.tab; $('filter').value = ''; message(''); render();
  }));
  $('autoTranslateProductBtn')?.addEventListener('click', async () => {
    const btn = $('autoTranslateProductBtn');
    const titleAr = field('title')?.value.trim();
    const descAr = field('description')?.value.trim();
    if (!titleAr && !descAr) return;
    btn.disabled = true;
    btn.textContent = 'جاري الترجمة...';
    const tr = async (txt, tl) => {
      if (!txt) return '';
      const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=${tl}&dt=t&q=${encodeURIComponent(txt)}`);
      const json = await res.json();
      return Array.isArray(json?.[0]) ? json[0].map(x => x[0]).join('') : txt;
    };
    try {
      if (titleAr && !field('titleEn').value.trim()) field('titleEn').value = await tr(titleAr, 'en');
      if (titleAr && !field('titleKu').value.trim()) field('titleKu').value = await tr(titleAr, 'ckb');
      if (descAr && !field('descriptionEn').value.trim()) field('descriptionEn').value = await tr(descAr, 'en');
      if (descAr && !field('descriptionKu').value.trim()) field('descriptionKu').value = await tr(descAr, 'ckb');
      btn.textContent = '✓ تمت الترجمة';
      setTimeout(() => { btn.textContent = '✨ ترجمة الاسم والوصف تلقائياً'; }, 1800);
    } catch (_) {
      btn.textContent = '✨ ترجمة الاسم والوصف تلقائياً';
    } finally {
      btn.disabled = false;
    }
  });
  $('pickGalleryBtn')?.addEventListener('click', () => {
    const inp = $('catalogImageFile') || field('imageFile');
    if (inp) inp.click();
  });
  $('catalogImageFile')?.addEventListener('change', () => {
    const f = $('catalogImageFile').files[0];
    const btn = $('pickGalleryBtn');
    if (btn && f) btn.textContent = `✓ تم اختيار: ${f.name.slice(0, 22)}`;
  });
  $('addItem').addEventListener('click', () => openEditor(null));
  $('cancelEdit').addEventListener('click', () => dialog.close());
  $('filter').addEventListener('input', render);
  window.addEventListener('kiav:catalog-updated', event => {
    if (event.detail) { data = event.detail; render(); }
  });
  window.addEventListener('storage', event => {
    if (event.key === 'kiav.catalog.v1') { data = KiavCatalog.read(); render(); }
  });
  render();
});
