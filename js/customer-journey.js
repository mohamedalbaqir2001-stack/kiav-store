// Customer-facing shopping and order guidance.
document.addEventListener('DOMContentLoaded', () => {
  const byId = id => document.getElementById(id);
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const closeButton = (label, action) => {
    const button = make('button', 'journey-exit', label);
    button.type = 'button';
    button.addEventListener('click', action);
    return button;
  };
  for (const [id, label] of [
    ['cartCloseBtn', 'خروج من السلة'], ['wishlistCloseBtn', 'خروج من المفضلة'],
    ['quickViewCloseBtn', 'إغلاق'], ['checkoutCloseBtn', 'خروج'],
    ['accountCloseBtn', 'خروج'], ['dashboardClose', 'خروج']
  ]) {
    const button = byId(id);
    if (!button) continue;
    button.classList.add('journey-close');
    button.setAttribute('aria-label', label);
    button.title = label;
    button.replaceChildren(make('span', '', '×'), make('span', 'journey-close-label', 'خروج'));
  }
  const authClose = document.querySelector('#authModal .account-close');
  if (authClose) {
    authClose.classList.add('journey-auth-exit');
    authClose.textContent = 'خروج ×';
    authClose.setAttribute('aria-label', 'خروج من نافذة الحساب');
  }
  const forgotClose = document.querySelector('#forgotPasswordModal button[onclick="hideForgotPassword()"]');
  if (forgotClose) {
    forgotClose.textContent = 'خروج ×';
    forgotClose.classList.add('journey-auth-exit');
    forgotClose.setAttribute('aria-label', 'خروج من نافذة استعادة الحساب');
  }
  const reviewClose = byId('closeReview');
  if (reviewClose) reviewClose.textContent = 'خروج';
  byId('reviewExitTop')?.addEventListener('click', () => byId('reviewDialog')?.close());

  const cartItems = byId('cartItemsContainer');
  const cartRec = make('section', 'journey-recommendations');
  if (cartItems) cartItems.after(cartRec);
  const checkout = byId('checkoutModal');
  const checkoutRec = make('section', 'journey-recommendations');
  const reviewStep = byId('checkoutForm')?.querySelector('[data-step="2"]');
  if (reviewStep) reviewStep.insertBefore(checkoutRec, reviewStep.querySelector('button[type="submit"]'));
  const reminder = make('p', 'journey-reminder', 'هداياك بانتظارك، راجع طلبك وخلي الفرحة توصل كاملة');
  const checkoutForm = byId('checkoutForm');
  if (checkoutForm) checkoutForm.before(reminder);

  function renderRecommendations() {
    const selected = new Set(state.cart.map(item => item.id));
    const categories = new Set(PRODUCTS.filter(p => selected.has(p.id)).map(p => p.category));
    const suggestions = PRODUCTS.filter(p => !selected.has(p.id))
      .sort((a, b) => Number(categories.has(b.category)) - Number(categories.has(a.category)))
      .slice(0, 3);
    for (const container of [cartRec, checkoutRec]) {
      container.replaceChildren();
      container.hidden = !selected.size || !suggestions.length;
      if (container.hidden) continue;
      container.append(make('h4', '', 'يمكن تكمل هديتك بهذه المنتجات'));
      container.append(make('p', '', 'نظرة سريعة قبل التأكيد، يمكن نسيت شي تحبه.'));
      const list = make('div', 'journey-rec-list');
      for (const product of suggestions) {
        const card = make('article', 'journey-rec-card');
        const image = make('img');
        image.src = product.image;
        image.alt = '';
        image.loading = 'lazy';
        const details = make('div', 'journey-rec-details');
        details.append(make('strong', '', product.title), make('span', '', formatPrice(product.price)));
        const add = make('button', 'journey-add', 'إضافة');
        add.type = 'button';
        add.setAttribute('aria-label', 'إضافة ' + product.title + ' إلى السلة');
        add.addEventListener('click', () => {
          addToCart(product.id, 1);
          renderRecommendations();
        });
        card.append(image, details, add);
        list.append(card);
      }
      container.append(list);
    }
  }
  if (cartItems) new MutationObserver(renderRecommendations).observe(cartItems, {childList: true});
  if (checkout) new MutationObserver(() => {
    if (!checkout.classList.contains('hidden')) renderRecommendations();
  }).observe(checkout, {attributes: true, attributeFilter: ['class']});
  renderRecommendations();

  function openWhatsAppUrl(url) {
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  }

  const dialog = make('dialog', 'journey-dialog');
  dialog.dir = document.documentElement.dir || 'rtl';
  dialog.setAttribute('aria-labelledby', 'journeyCancelTitle');
  document.body.append(dialog);
  function confirmCheckoutExit() {
    dialog.dir = document.documentElement.dir || 'rtl';
    dialog.replaceChildren();
    const title = make('h2', '', 'تحب تكمل طلبك؟');
    title.id = 'journeyCancelTitle';
    const intro = make('p', '', 'سلتك باقية مثل ما هي. إذا واجهتك مشكلة نحب نساعدك، ورأيك يهمنا.');
    const label = make('label', '', 'إذا تحب، شنو اللي منعك من إكمال الطلب؟');
    const reason = make('select');
    for (const value of ['', 'أحتاج وقتاً للتفكير', 'التوصيل أو العنوان', 'السعر أو الدفع', 'مشكلة أثناء الطلب', 'سبب آخر']) {
      const option = make('option', '', value || 'اختياري');
      option.value = value;
      reason.append(option);
    }
    label.append(reason);
    const noteLabel = make('label', '', 'ملاحظتك اختياري');
    const note = make('textarea');
    note.rows = 2;
    note.maxLength = 500;
    noteLabel.append(note);
    const actions = make('div', 'journey-actions');
    const resume = make('button', 'journey-primary', 'متابعة الطلب');
    resume.type = 'button';
    resume.onclick = () => dialog.close();
    const leave = make('button', 'journey-secondary', 'الخروج والاحتفاظ بالسلة');
    leave.type = 'button';
    leave.onclick = () => { dialog.close(); closeAllOverlays(); };
    const feedback = make('button', 'journey-secondary', 'إرسال ملاحظة عبر واتساب');
    feedback.type = 'button';
    feedback.onclick = () => {
      const selectedReason = reason.value.trim();
      const noteText = note.value.trim();
      if (!selectedReason && !noteText) {
        if (typeof showToast === 'function') {
          showToast({
            ar: 'اختر سبباً أو اكتب ملاحظتك أولاً قبل الإرسال.',
            en: 'Please choose a reason or write your note first.'
          }, 'alert-circle');
        }
        note.focus();
        return;
      }
      const message = ['ملاحظتي عن إكمال الطلب', selectedReason, noteText].filter(Boolean).join('\n');
      openWhatsAppUrl('https://wa.me/9647753973112?text=' + encodeURIComponent(message));
      dialog.close();
      closeAllOverlays();
    };
    actions.append(resume, leave, feedback);
    dialog.append(title, intro, label, noteLabel, actions);
    dialog.showModal();
  }
  byId('checkoutCloseBtn')?.addEventListener('click', event => {
    event.stopImmediatePropagation();
    confirmCheckoutExit();
  }, true);
  byId('overlayBackdrop')?.addEventListener('click', event => {
    if (checkout?.classList.contains('hidden')) return;
    event.stopImmediatePropagation();
    confirmCheckoutExit();
  }, true);
  function requestCancellation(order) {
    dialog.dir = document.documentElement.dir || 'rtl';
    dialog.replaceChildren();
    const title = make('h2', '', 'تحب نساعدك بخصوص طلبك؟');
    title.id = 'journeyCancelTitle';
    const intro = make('p', '', 'إذا تغيّر رأيك، تگدر ترسل لنا طلب إلغاء. وإذا أكو مشكلة نكدر نحاول نحلها وياك.');
    const label = make('label', '', 'شنو السبب؟ اختياري ويساعدنا نحسّن خدمتنا');
    const reason = make('select');
    for (const value of ['', 'غيّرت رأيي', 'التوصيل أو العنوان', 'السعر أو طريقة الدفع', 'أحتاج مساعدة', 'سبب آخر']) {
      const option = make('option', '', value || 'اختر سبباً إن أحببت');
      option.value = value;
      reason.append(option);
    }
    label.append(reason);
    const noteLabel = make('label', '', 'ملاحظتك اختياري');
    const note = make('textarea');
    note.rows = 2;
    note.maxLength = 500;
    noteLabel.append(note);
    const actions = make('div', 'journey-actions');
    const keep = make('button', 'journey-secondary', 'الاحتفاظ بالطلب');
    keep.type = 'button';
    keep.onclick = () => dialog.close();
    const confirm = make('button', 'journey-primary', 'تأكيد طلب الإلغاء');
    confirm.type = 'button';
    confirm.onclick = () => {
      const message = ['مرحباً، أود طلب إلغاء الطلب #' + order.code,
        reason.value && 'السبب: ' + reason.value, note.value.trim() && 'ملاحظتي: ' + note.value.trim()].filter(Boolean).join('\n');
      openWhatsAppUrl('https://wa.me/9647753973112?text=' + encodeURIComponent(message));
      dialog.close();
    };
    actions.append(keep, confirm);
    dialog.append(title, intro, label, noteLabel, actions,
      make('p', 'journey-dialog-note', 'بعد التأكيد تُفتح رسالة واتساب لإرسال الطلب للمتجر. يبقى الطلب قائماً حتى يؤكد المتجر إلغاءه.'));
    dialog.showModal();
  }
  window.requestKiavCancellation = requestCancellation;
});
