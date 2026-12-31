(() => {
  const $ = id => document.getElementById(id);
  const LOW_STOCK_THRESHOLD = 5;

  let catalogData = { products: [], categories: [], banners: [] };
  let ordersData = [];
  let filterState = { search: '', category: 'all', status: 'all' };

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function formatIQD(num) {
    return `${(Number(num) || 0).toLocaleString('en-US')} د.ع`;
  }

  function getStockStatus(stock) {
    if (stock === null || stock === undefined || stock === '') {
      return { key: 'unset', label: 'غير محدد', cls: 'bg-gray-100 text-gray-700' };
    }
    const n = Number(stock);
    if (n <= 0) {
      return { key: 'out', label: 'نافد (0)', cls: 'bg-red-100 text-red-700' };
    }
    if (n <= LOW_STOCK_THRESHOLD) {
      return { key: 'low', label: `منخفض (${n})`, cls: 'bg-amber-100 text-amber-800' };
    }
    return { key: 'ok', label: 'متوفر', cls: 'bg-emerald-100 text-emerald-700' };
  }

  function loadData() {
    if (window.KiavCatalog && typeof window.KiavCatalog.read === 'function') {
      catalogData = window.KiavCatalog.read();
    }
  }

  async function loadOrders() {
    try {
      const client = window.KiavAuth && typeof window.KiavAuth.getClient === 'function'
        ? window.KiavAuth.getClient()
        : null;
      if (client) {
        const session = await window.KiavAuth.getSession();
        if (session && session.user) {
          const { data, error } = await client.from('orders').select('*').order('created_at', { ascending: false });
          if (!error && Array.isArray(data)) ordersData = data;
        }
      }
    } catch (_) {
      ordersData = [];
    }
    renderSummary();
  }

  function getCategoryTitle(catId) {
    const cat = (catalogData.categories || []).find(c => c.id === catId);
    return cat ? (cat.name || cat.title || cat.id) : (catId || 'بدون قسم');
  }

  function renderSummary() {
    const products = catalogData.products || [];
    let totalUnits = 0;
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;

    products.forEach(p => {
      const price = Number(p.price) || 0;
      const stock = p.stock === null || p.stock === undefined || p.stock === '' ? null : Number(p.stock);
      if (stock !== null) {
        totalUnits += stock;
        totalValue += stock * price;
        if (stock <= 0) outCount++;
        else if (stock <= LOW_STOCK_THRESHOLD) lowCount++;
      }
    });

    if ($('invTotalProducts')) $('invTotalProducts').textContent = products.length.toLocaleString('en-US');
    if ($('invTotalUnits')) $('invTotalUnits').textContent = totalUnits.toLocaleString('en-US');
    if ($('invTotalValue')) $('invTotalValue').textContent = formatIQD(totalValue);
    if ($('invAlerts')) $('invAlerts').textContent = `${lowCount} منخفض / ${outCount} نافد`;

    const completedOrders = ordersData.filter(o => o.status === 'completed');
    const pendingOrders = ordersData.filter(o => o.status === 'pending' || !o.status);
    const totalSales = completedOrders.reduce((sum, o) => sum + (Number(o.total_amount ?? o.total) || 0), 0);
    if ($('invOrdersSummary')) {
      $('invOrdersSummary').textContent = `${ordersData.length} طلب (${pendingOrders.length} قيد الانتظار • ${completedOrders.length} مكتمل) — المبيعات المكتملة: ${formatIQD(totalSales)}`;
    }
  }

  function renderCategoryBreakdown() {
    const container = $('categoryBreakdownBody');
    if (!container) return;
    container.innerHTML = '';

    const map = new Map();
    (catalogData.categories || []).forEach(c => {
      map.set(c.id, { title: c.name || c.title || c.id, count: 0, units: 0, value: 0, lowOrOut: 0 });
    });

    (catalogData.products || []).forEach(p => {
      const key = p.category || 'other';
      if (!map.has(key)) {
        map.set(key, { title: getCategoryTitle(key), count: 0, units: 0, value: 0, lowOrOut: 0 });
      }
      const entry = map.get(key);
      entry.count++;
      const stock = p.stock === null || p.stock === undefined || p.stock === '' ? null : Number(p.stock);
      if (stock !== null) {
        entry.units += stock;
        entry.value += stock * (Number(p.price) || 0);
        if (stock <= LOW_STOCK_THRESHOLD) entry.lowOrOut++;
      }
    });

    map.forEach(entry => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="p-3 font-bold">${esc(entry.title)}</td>
        <td class="p-3">${entry.count}</td>
        <td class="p-3">${entry.units.toLocaleString('en-US')}</td>
        <td class="p-3 font-bold text-[#c2186a]">${formatIQD(entry.value)}</td>
        <td class="p-3">${entry.lowOrOut > 0 ? `<span class="px-2 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">${entry.lowOrOut} تنبيه</span>` : '<span class="text-emerald-600 text-xs font-bold">ممتاز</span>'}</td>
      `;
      container.appendChild(tr);
    });
  }

  function populateCategoryFilter() {
    const sel = $('invCategoryFilter');
    if (!sel) return;
    const current = sel.value || 'all';
    sel.innerHTML = '<option value="all">كل الأقسام</option>';
    (catalogData.categories || []).forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name || c.title || c.id;
      sel.appendChild(opt);
    });
    sel.value = current;
  }

  async function updateProductStock(productId, newStock) {
    const next = JSON.parse(JSON.stringify(catalogData));
    const prod = next.products.find(p => p.id === productId);
    if (!prod) return;
    prod.stock = newStock === '' || newStock === null ? null : Math.max(0, Math.floor(Number(newStock) || 0));
    try {
      catalogData = typeof window.KiavCatalog.saveToServer === 'function'
        ? await window.KiavCatalog.saveToServer(next)
        : window.KiavCatalog.save(next);
    } catch (_) {
      catalogData = window.KiavCatalog.save(next);
    }
    renderSummary();
    renderCategoryBreakdown();
    renderTable();
  }

  function renderTable() {
    const tbody = $('inventoryBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const q = filterState.search.trim().toLowerCase();
    const filtered = (catalogData.products || []).filter(p => {
      if (filterState.category !== 'all' && p.category !== filterState.category) return false;
      const st = getStockStatus(p.stock).key;
      if (filterState.status !== 'all' && st !== filterState.status) return false;
      if (q) {
        const hay = `${p.title || ''} ${p.titleEn || ''} ${getCategoryTitle(p.category)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td colspan="5" class="p-6 text-center text-[#9e0f55]">لا توجد منتجات مطابقة للفلتر الحالي.</td>';
      tbody.appendChild(tr);
      return;
    }

    filtered.forEach(p => {
      const status = getStockStatus(p.stock);
      const stockNum = p.stock === null || p.stock === undefined || p.stock === '' ? null : Number(p.stock);
      const rowValue = stockNum !== null ? stockNum * (Number(p.price) || 0) : 0;
      const rawImg = p.image ? String(p.image).replace(/^\.\//, '') : '';
      const imgSrc = !rawImg ? '../assets/favicon.png' : (rawImg.startsWith('http') || rawImg.startsWith('data:') ? rawImg : `../${rawImg}`);

      const tr = document.createElement('tr');
      tr.className = 'hover:bg-blush-50/50 transition';
      tr.innerHTML = `
        <td class="p-3">
          <div class="flex items-center gap-3">
            <img src="${esc(imgSrc)}" alt="" class="w-10 h-10 rounded-xl object-cover border border-blush-100" />
            <div>
              <div class="font-bold text-sm">${esc(p.title || 'منتج')}</div>
              <div class="text-xs text-[#7a4b61]">${esc(getCategoryTitle(p.category))}</div>
            </div>
          </div>
        </td>
        <td class="p-3 font-bold">${formatIQD(p.price)}</td>
        <td class="p-3">
          <div class="flex items-center gap-1">
            <button type="button" data-dec="${esc(p.id)}" class="w-7 h-7 rounded-full bg-blush-100 text-[#c2186a] font-bold hover:bg-blush-200">-</button>
            <input type="number" min="0" step="1" data-stock="${esc(p.id)}" value="${stockNum !== null ? stockNum : ''}" placeholder="غير محدد" class="w-20 text-center p-1.5 rounded-lg border border-blush-200 text-sm font-bold" />
            <button type="button" data-inc="${esc(p.id)}" class="w-7 h-7 rounded-full bg-blush-100 text-[#c2186a] font-bold hover:bg-blush-200">+</button>
          </div>
        </td>
        <td class="p-3 font-bold text-[#c2186a]">${stockNum !== null ? formatIQD(rowValue) : '—'}</td>
        <td class="p-3"><span class="px-2.5 py-1 rounded-full text-xs font-bold ${status.cls}">${esc(status.label)}</span></td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('button[data-inc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-inc');
        const prod = catalogData.products.find(p => p.id === id);
        const cur = prod && prod.stock !== null && prod.stock !== undefined ? Number(prod.stock) : 0;
        updateProductStock(id, cur + 1);
      });
    });

    tbody.querySelectorAll('button[data-dec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-dec');
        const prod = catalogData.products.find(p => p.id === id);
        const cur = prod && prod.stock !== null && prod.stock !== undefined ? Number(prod.stock) : 0;
        updateProductStock(id, Math.max(0, cur - 1));
      });
    });

    tbody.querySelectorAll('input[data-stock]').forEach(inp => {
      inp.addEventListener('change', () => {
        const id = inp.getAttribute('data-stock');
        updateProductStock(id, inp.value);
      });
    });
  }

  function sanitizeCsv(v) {
    const s = String(v ?? '').replace(/"/g, '""');
    return /^[=+\-@\t\r]/.test(s) ? `"'${s}"` : `"${s}"`;
  }

  function exportCSV() {
    const rows = [
      ['المنتج', 'القسم', 'السعر (د.ع)', 'الكمية بالمخزون', 'القيمة الإجمالية (د.ع)', 'الحالة']
    ];
    (catalogData.products || []).forEach(p => {
      const stockNum = p.stock === null || p.stock === undefined || p.stock === '' ? '' : Number(p.stock);
      const val = stockNum !== '' ? stockNum * (Number(p.price) || 0) : '';
      const status = getStockStatus(p.stock).label;
      rows.push([
        sanitizeCsv(p.title || ''),
        sanitizeCsv(getCategoryTitle(p.category)),
        Number(p.price) || 0,
        stockNum === '' ? 'غير محدد' : stockNum,
        val === '' ? '—' : val,
        sanitizeCsv(status)
      ]);
    });

    const csv = '\uFEFF' + rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiav-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function init() {
    loadData();
    populateCategoryFilter();
    renderSummary();
    renderCategoryBreakdown();
    renderTable();
    loadOrders();

    window.addEventListener('kiav:catalog-updated', event => {
      if (event.detail) {
        catalogData = event.detail;
        populateCategoryFilter();
        renderSummary();
        renderCategoryBreakdown();
        renderTable();
      }
    });
    window.addEventListener('kiav:admin-authenticated', loadOrders);

    $('invSearch')?.addEventListener('input', e => {
      filterState.search = e.target.value;
      renderTable();
    });
    $('invCategoryFilter')?.addEventListener('change', e => {
      filterState.category = e.target.value;
      renderTable();
    });
    $('invStatusFilter')?.addEventListener('change', e => {
      filterState.status = e.target.value;
      renderTable();
    });
    $('exportCsvBtn')?.addEventListener('click', exportCSV);
    $('exportWhatsAppBtn')?.addEventListener('click', async () => {
      const products = catalogData.products || [];
      const cats = catalogData.categories || [];
      const catMap = new Map(cats.map(c => [c.id, c.name || c.title || c.id]));
      let totalUnits = 0, totalValue = 0, lowList = [], outList = [];
      const byCat = new Map();
      products.forEach(p => {
        const price = Number(p.price) || 0;
        const stock = p.stock === null || p.stock === undefined || p.stock === '' ? null : Number(p.stock);
        const cName = catMap.get(p.category) || p.category || 'بدون قسم';
        if (!byCat.has(cName)) byCat.set(cName, { count: 0, units: 0, value: 0 });
        const ce = byCat.get(cName);
        ce.count++;
        if (stock !== null) {
          totalUnits += stock;
          totalValue += stock * price;
          ce.units += stock;
          ce.value += stock * price;
          if (stock <= 0) outList.push(p.title);
          else if (stock <= 5) lowList.push(`${p.title} (${stock})`);
        }
      });
      let senderInfo = 'المدير';
      try {
        if (window.KiavAuth && typeof window.KiavAuth.getSession === 'function') {
          const s = await window.KiavAuth.getSession();
          if (s && s.user) {
            const name = s.user.user_metadata?.name || '';
            const email = s.user.email || '';
            senderInfo = name && email ? `${name} (${email})` : (email || name || 'المدير');
          }
        }
      } catch (_) {}
      const completedOrders = ordersData.filter(o => o.status === 'completed');
      const pendingOrders = ordersData.filter(o => o.status === 'pending' || !o.status);
      const totalSales = completedOrders.reduce((sum, o) => sum + (Number(o.total_amount ?? o.total) || 0), 0);
      const now = new Date();
      const today = now.toLocaleDateString('ar-IQ');
      const timeStr = now.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' });
      let msg = `*تقرير الجرد الشامل — Kiav Store*\nالتاريخ: ${today}\nالوقت: ${timeStr}\nالمرسل: ${senderInfo}\n-----------------------------\n`;
      msg += `*أولاً: ملخص المخزون*\n• إجمالي المنتجات: *${products.length}*\n• إجمالي القطع بالمخزون: *${totalUnits.toLocaleString('en-US')}*\n• القيمة الإجمالية للمخزون: *${totalValue.toLocaleString('en-US')} د.ع*\n\n`;
      msg += `*ثانياً: ملخص الطلبات والمبيعات*\n• إجمالي الطلبات: *${ordersData.length}* (قيد الانتظار: ${pendingOrders.length} | مكتمل: ${completedOrders.length})\n• إجمالي المبيعات المكتملة: *${totalSales.toLocaleString('en-US')} د.ع*\n-----------------------------\n\n`;
      msg += `*ثالثاً: تفاصيل الأقسام:*\n`;
      byCat.forEach((v, k) => { msg += `• *${k}*: ${v.count} منتج | ${v.units} قطعة | ${v.value.toLocaleString('en-US')} د.ع\n`; });
      if (outList.length) msg += `\n*منتجات نافدة من المخزون:*\n${outList.slice(0, 10).join('، ')}\n`;
      if (lowList.length) msg += `\n*منتجات بمخزون منخفض (5 أو أقل):*\n${lowList.slice(0, 10).join('، ')}\n`;
      window.open(`https://wa.me/9647753973112?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });
    $('printInvBtn')?.addEventListener('click', () => window.print());
  }

  window.addEventListener('DOMContentLoaded', init);
})();


