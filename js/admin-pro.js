(() => {
  const LOG_KEY = 'kiav_admin_activity_log';

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function logActivity(action, detail = '') {
    try {
      const list = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
      list.unshift({
        time: new Date().toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString('ar-IQ'),
        action,
        detail
      });
      localStorage.setItem(LOG_KEY, JSON.stringify(list.slice(0, 25)));
      renderActivityLog();
    } catch (_) {}
  }

  function renderActivityLog() {
    const el = document.getElementById('adminActivityList');
    if (!el) return;
    try {
      const list = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
      if (!list.length) {
        el.innerHTML = '<li class="text-xs text-[#7a4b61] py-2">لا توجد نشاطات مسجلة بعد.</li>';
        return;
      }
      el.innerHTML = list.map(item => `
        <li class="flex items-center justify-between py-2 border-b border-blush-100 text-xs">
          <div>
            <span class="font-bold text-[#c2186a]">${esc(item.action)}</span>
            ${item.detail ? `<span class="text-[#7a4b61] mr-1">— ${esc(item.detail)}</span>` : ''}
          </div>
          <span class="text-[#9e0f55] font-mono">${esc(item.time)}</span>
        </li>
      `).join('');
    } catch (_) {}
  }

  function renderAnalytics(orders) {
    const govEl = document.getElementById('analyticsGovs');
    const statusEl = document.getElementById('analyticsStatus');
    if (!govEl || !statusEl || !Array.isArray(orders)) return;

    // Top Governorates
    const govMap = new Map();
    orders.forEach(o => {
      const g = (o.city || o.governorate || 'غير محدد').trim();
      govMap.set(g, (govMap.get(g) || 0) + 1);
    });
    const sortedGovs = [...govMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maxGov = sortedGovs[0]?.[1] || 1;
    govEl.innerHTML = sortedGovs.length
      ? sortedGovs.map(([gov, count]) => `
        <div class="mb-2.5">
          <div class="flex justify-between text-xs font-bold mb-1">
            <span>${esc(gov)}</span>
            <span class="text-[#c2186a]">${count} طلب</span>
          </div>
          <div class="w-full h-2 bg-blush-100 rounded-full overflow-hidden">
            <div class="h-full bg-[#ff4f9d] rounded-full" style="width:${Math.round((count / maxGov) * 100)}%"></div>
          </div>
        </div>
      `).join('')
      : '<p class="text-xs text-[#7a4b61]">لا توجد بيانات كافية.</p>';

    // Status Breakdown
    const counts = { pending: 0, shipping: 0, completed: 0, cancelled: 0 };
    orders.forEach(o => {
      const s = o.status || 'pending';
      counts[s] = (counts[s] || 0) + 1;
    });
    const total = orders.length || 1;
    const labels = [
      { key: 'completed', name: 'مكتملة', color: '#10b981' },
      { key: 'pending', name: 'قيد الانتظار', color: '#ff4f9d' },
      { key: 'shipping', name: 'قيد التوصيل', color: '#f59e0b' },
      { key: 'cancelled', name: 'ملغاة', color: '#ef4444' }
    ];
    statusEl.innerHTML = labels.map(l => `
      <div class="mb-2.5">
        <div class="flex justify-between text-xs font-bold mb-1">
          <span>${l.name}</span>
          <span>${counts[l.key] || 0} (${Math.round(((counts[l.key] || 0) / total) * 100)}%)</span>
        </div>
        <div class="w-full h-2 bg-blush-100 rounded-full overflow-hidden">
          <div class="h-full rounded-full" style="width:${Math.round(((counts[l.key] || 0) / total) * 100)}%;background:${l.color}"></div>
        </div>
      </div>
    `).join('');

    // Update Bell Badge
    const bellBadge = document.getElementById('adminBellBadge');
    if (bellBadge) {
      const pending = counts.pending || 0;
      bellBadge.textContent = pending;
      bellBadge.hidden = pending === 0;
      bellBadge.style.display = pending > 0 ? 'inline-block' : 'none';
    }
  }

  function deductStockForOrder(order) {
    if (!order || !Array.isArray(order.items) || !window.KiavCatalog) return;
    try {
      const data = window.KiavCatalog.read();
      let changed = false;
      order.items.forEach(item => {
        const qty = Number(item.qty) || 1;
        const prod = data.products.find(p => p.id === item.id || p.title === (item.name || item.title));
        if (prod && prod.stock !== null && prod.stock !== undefined && prod.stock !== '') {
          prod.stock = Math.max(0, Number(prod.stock) - qty);
          changed = true;
        }
      });
      if (changed) {
        if (typeof window.KiavCatalog.saveToServer === 'function') {
          window.KiavCatalog.saveToServer(data).catch(() => {});
        } else {
          window.KiavCatalog.save(data);
        }
        logActivity('خصم مخزون تلقائي', `طلب #${order.order_id || order.order_number || order.id}`);
      }
    } catch (_) {}
  }

  function formatWhatsAppPhone(phone) {
    let p = String(phone || '').replace(/\D/g, '');
    if (p.startsWith('07')) p = '964' + p.slice(1);
    else if (p.startsWith('7') && p.length === 10) p = '964' + p;
    return p;
  }

  function openOrderModal(order) {
    const dlg = document.getElementById('orderDetailsModal');
    if (!dlg || !order) return;
    const num = order._seq || order.order_id || order.order_number || order.id || '—';
    const phone = order.customer_phone || order.phone || '';
    const city = order.city || order.governorate || '—';
    document.getElementById('odTitle').textContent = `تفاصيل الطلب #${num}`;
    document.getElementById('odCustomer').textContent = `${order.customer_name || '—'} • ${phone || '—'}`;
    document.getElementById('odAddress').textContent = `${city} — ${order.address || '—'}`;
    document.getElementById('odTotal').textContent = `${(Number(order.total_amount ?? order.total) || 0).toLocaleString('en-US')} د.ع`;
    const itemsList = Array.isArray(order.items) ? order.items : [];
    document.getElementById('odItems').innerHTML = itemsList.length
      ? itemsList.map(i => `<li>• ${esc(i.name || i.title || 'منتج')} × ${Number(i.qty) || 1}</li>`).join('')
      : '<li>لا توجد منتجات مسجلة</li>';

    const waPhone = formatWhatsAppPhone(phone);
    const name = order.customer_name || 'زبوننا العزيز';
    const confirmMsg = encodeURIComponent(`مرحباً ${name} 🌸\nتم تأكيد طلبك رقم #${num} من متجر كَـاڤ ستور بنجاح، وجاري تجهيزه بكل حب 🎁`);
    const shipMsg = encodeURIComponent(`مرحباً ${name} 🚚\nتم توديع طلبك رقم #${num} عبر شركة التوصيل بتاريخ اليوم، وسيصلك قريباً إن شاء الله 🌸`);

    const btnConfirm = document.getElementById('odWaConfirm');
    const btnShip = document.getElementById('odWaShip');
    if (btnConfirm) btnConfirm.href = `https://wa.me/${waPhone}?text=${confirmMsg}`;
    if (btnShip) btnShip.href = `https://wa.me/${waPhone}?text=${shipMsg}`;

    const btnCopy = document.getElementById('odCopyPhone');
    if (btnCopy) {
      btnCopy.onclick = () => {
        if (phone && navigator.clipboard) navigator.clipboard.writeText(phone).catch(() => {});
        btnCopy.textContent = phone ? `تم نسخ ${phone} ✓` : 'لا يوجد رقم';
        setTimeout(() => { btnCopy.textContent = 'نسخ رقم الهاتف'; }, 1800);
      };
    }

    document.querySelectorAll('#odQuickStatus [data-od-status]').forEach(btn => {
      const st = btn.getAttribute('data-od-status');
      btn.classList.toggle('is-active', (order.status || 'pending') === st);
      btn.onclick = () => {
        const sel = document.querySelector(`.status-select[data-id="${order.id}"]`);
        if (sel) {
          sel.value = st;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          dlg.close();
        }
      };
    });

    if (typeof dlg.showModal === 'function') dlg.showModal();
  }

  window.KiavAdminPro = {
    logActivity,
    renderAnalytics,
    deductStockForOrder,
    openOrderModal
  };

  window.addEventListener('DOMContentLoaded', () => {
    renderActivityLog();
    document.getElementById('adminBellBtn')?.addEventListener('click', () => {
      const pendingPill = document.querySelector('#orderStatusPills [data-status="pending"]');
      pendingPill?.click();
      document.getElementById('ordersSection')?.scrollIntoView({ behavior: 'smooth' });
    });
  });
})();

// Render Visitor & Device Analytics (Live from /api/visit)
window.addEventListener('DOMContentLoaded', async () => {
  const el = document.getElementById('analyticsVisitors');
  if (!el) return;
  let stats = { total: 0, mobile: 0, desktop: 0, tablet: 0 };
  try {
    const res = await fetch('/api/visit', { cache: 'no-store' });
    if (res.ok) stats = await res.json();
    else stats = JSON.parse(localStorage.getItem('kiav_visitor_stats') || '{"total":0,"mobile":0,"desktop":0,"tablet":0}');
  } catch (_) {
    try { stats = JSON.parse(localStorage.getItem('kiav_visitor_stats') || '{"total":0,"mobile":0,"desktop":0,"tablet":0}'); } catch (_) {}
  }
  const total = Number(stats.total) || 0;
  const denom = total || 1;
  const devices = [
    { key: 'mobile', label: 'هاتف', color: '#ff4f9d' },
    { key: 'desktop', label: 'لابتوب / كمبيوتر', color: '#c2186a' },
    { key: 'tablet', label: 'تابلت', color: '#f59e0b' }
  ];
  const authTypes = [
    { key: 'google', label: 'حساب Google', color: '#10b981' },
    { key: 'guest', label: 'ضيف (بدون تسجيل)', color: '#9e0f55' }
  ];
  el.innerHTML = `
    <div class="mb-3 pb-2 border-b border-blush-100 flex justify-between items-center">
      <span class="text-xs text-[#7a4b61]">إجمالي الزيارات</span>
      <span class="text-xl font-black text-[#c2186a]">${total.toLocaleString('en-US')}</span>
    </div>
    ${devices.map(d => {
      const val = Number(stats[d.key]) || 0;
      const pct = Math.round((val / denom) * 100);
      return `
        <div class="mb-2">
          <div class="flex justify-between text-xs font-bold mb-1">
            <span>${d.label}</span>
            <span>${val} (${pct}%)</span>
          </div>
          <div class="w-full h-2 bg-blush-100 rounded-full overflow-hidden">
            <div class="h-full rounded-full" style="width:${pct}%;background:${d.color}"></div>
          </div>
        </div>
      `;
    }).join('')}
    <div class="mt-3 pt-2 border-t border-blush-100">
      ${authTypes.map(a => {
        const val = Number(stats[a.key]) || 0;
        const pct = Math.round((val / denom) * 100);
        return `
          <div class="mb-2">
            <div class="flex justify-between text-xs font-bold mb-1">
              <span>${a.label}</span>
              <span>${val} (${pct}%)</span>
            </div>
            <div class="w-full h-2 bg-blush-100 rounded-full overflow-hidden">
              <div class="h-full rounded-full" style="width:${pct}%;background:${a.color}"></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
});

// Custom Rounded Dropdown Enhancer for all <select> in Admin
(() => {
  function enhanceSelect(sel) {
    if (!sel || sel.dataset.kiavEnhanced) return;
    sel.dataset.kiavEnhanced = '1';
    sel.style.display = 'none';

    const wrap = document.createElement('div');
    wrap.className = 'kiav-select-wrap';
    sel.parentNode.insertBefore(wrap, sel.nextSibling);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kiav-select-btn';

    const menu = document.createElement('div');
    menu.className = 'kiav-select-menu';
    menu.hidden = true;

    function syncUI() {
      const activeOpt = sel.options[sel.selectedIndex];
      btn.innerHTML = `<span>${activeOpt ? activeOpt.textContent : 'اختر'}</span><span style="font-size:0.7rem;opacity:0.8;">▾</span>`;
      menu.innerHTML = '';
      Array.from(sel.options).forEach(opt => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'kiav-select-opt' + (opt.value === sel.value ? ' is-selected' : '');
        item.textContent = opt.textContent;
        item.addEventListener('click', e => {
          e.stopPropagation();
          sel.value = opt.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          syncUI();
          menu.hidden = true;
        });
        menu.appendChild(item);
      });
    }

    sel.addEventListener('change', syncUI);

    btn.addEventListener('click', e => {
      e.stopPropagation();
      const wasHidden = menu.hidden;
      document.querySelectorAll('.kiav-select-menu').forEach(m => { m.hidden = true; });
      if (wasHidden) {
        const rect = btn.getBoundingClientRect();
        menu.style.position = 'fixed';
        menu.style.top = `${rect.bottom + 6}px`;
        menu.style.left = `${rect.left}px`;
        menu.style.right = 'auto';
        menu.style.minWidth = `${Math.max(rect.width, 140)}px`;
        menu.style.zIndex = '9995';
        menu.hidden = false;
      }
    });

    wrap.append(btn, menu);
    syncUI();
  }

  function enhanceAll() {
    document.querySelectorAll('select').forEach(enhanceSelect);
  }

  document.addEventListener('click', () => {
    document.querySelectorAll('.kiav-select-menu').forEach(m => { m.hidden = true; });
  });

  window.addEventListener('DOMContentLoaded', () => {
    enhanceAll();
    const obs = new MutationObserver(enhanceAll);
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
