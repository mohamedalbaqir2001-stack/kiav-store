document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('checkoutForm');
  if (!form) return;
  const byId = id => document.getElementById(id);
  const group = id => byId(id).parentElement;
  const submit = form.querySelector('button[type=submit]');
  const total = group('checkoutTotalDisplay');
  const wallet = byId('walletFieldsContainer');
  const mastercardQr = byId('mastercardQrContainer');
  const city = group('orderCity');
  const payment = group('orderPayment');
  const sections = ['بيانات التوصيل', 'طريقة الدفع', 'مراجعة الطلب'].map((label, index) => {
    const section = document.createElement('section');
    section.className = 'checkout-step';
    section.dataset.step = index;
    section.setAttribute('aria-label', label);
    return section;
  });
  const progress = document.createElement('ol');
  progress.className = 'checkout-progress';
  for (const label of ['بيانات التوصيل', 'طريقة الدفع', 'مراجعة الطلب']) {
    const item = document.createElement('li');
    item.textContent = label;
    progress.append(item);
  }
  const review = document.createElement('dl');
  review.className = 'checkout-review';
  const reviewItems = document.createElement('div');
  reviewItems.className = 'checkout-review-items';
  const giftNotesGroup = byId('orderGiftNotes')?.parentElement;
  const area = byId('orderArea') ? group('orderArea') : null;
  sections[0].append(
    group('orderName'),
    group('orderPhone'),
    city,
    ...(area ? [area] : []),
    group('orderAddress'),
    ...(giftNotesGroup ? [giftNotesGroup] : [])
  );
  sections[1].append(payment, wallet, ...(mastercardQr ? [mastercardQr] : []));
  sections[2].append(review, reviewItems, total, submit);
  const controls = document.createElement('div');
  controls.className = 'checkout-controls';
  const back = document.createElement('button');
  back.type = 'button'; back.textContent = 'السابق';
  const next = document.createElement('button');
  next.type = 'button'; next.textContent = 'التالي';
  controls.append(back, next);
  form.replaceChildren(progress, ...sections, controls);
  let step = 0;
  function renderReviewSummary() {
    review.replaceChildren();
    const tr = text => (window.KiavTranslate ? window.KiavTranslate(text) : text);
    const addRow = (label, val) => {
      if (!val) return;
      const term = document.createElement('dt');
      const value = document.createElement('dd');
      term.textContent = label;
      value.textContent = val;
      review.append(term, value);
    };
    const paySelect = byId('orderPayment');
    const payDisplay = paySelect?.selectedOptions?.[0]?.textContent?.trim() || paySelect?.value || '';
    addRow('الاسم', byId('orderName')?.value.trim());
    addRow('الهاتف', byId('orderPhone')?.value.trim());
    addRow('المحافظة', byId('orderCity')?.value);
    addRow('المنطقة', byId('orderArea')?.value);
    addRow('العنوان', byId('orderAddress')?.value.trim());
    addRow('ملاحظات التجهيز', byId('orderGiftNotes')?.value.trim());
    addRow('الدفع', payDisplay);
    if (paySelect?.value === 'تحويل محفظة') {
      addRow('رقم المحفظة', byId('walletNumber')?.value.trim());
      addRow('صاحب المحفظة', byId('walletOwnerName')?.value.trim());
    } else if (paySelect?.value === 'ماستر كارد / سوبر كي') {
      addRow('صاحب البطاقة', byId('cardHolderName')?.value.trim());
    }

    reviewItems.replaceChildren();
    const summary = window.KiavGetCheckoutSummary ? window.KiavGetCheckoutSummary() : null;
    if (!summary || !summary.items.length) return;
    const heading = document.createElement('p');
    heading.className = 'checkout-review-items-title';
    heading.textContent = 'المنتجات المطلوبة';
    const list = document.createElement('ul');
    list.className = 'checkout-review-items-list';
    for (const item of summary.items) {
      const li = document.createElement('li');
      const nameSpan = document.createElement('span');
      nameSpan.className = 'checkout-review-item-name';
      nameSpan.textContent = `${tr(item.title)} ×${item.qty}`;
      const priceSpan = document.createElement('span');
      priceSpan.className = 'checkout-review-item-price';
      priceSpan.textContent = item.lineTotalFormatted;
      li.append(nameSpan, priceSpan);
      list.append(li);
    }
    const meta = document.createElement('div');
    meta.className = 'checkout-review-items-meta';
    const delivRow = document.createElement('div');
    delivRow.innerHTML = '<span>التوصيل</span><span></span>';
    delivRow.lastElementChild.textContent = summary.deliveryFormatted;
    meta.append(delivRow);
    if (summary.discount > 0) {
      const discRow = document.createElement('div');
      discRow.className = 'checkout-review-discount';
      discRow.innerHTML = '<span>الخصم</span><span></span>';
      discRow.lastElementChild.textContent = '-' + summary.discountFormatted;
      meta.append(discRow);
    }
    reviewItems.append(heading, list, meta);
  }
  function update() {
    sections.forEach((section, index) => {
      section.hidden = index !== step;
      section.querySelectorAll('input,select,textarea').forEach(input => { input.disabled = index !== step; });
      if (index === step) progress.children[index].setAttribute('aria-current', 'step');
      else progress.children[index].removeAttribute('aria-current');
    });
    back.hidden = step === 0;
    next.hidden = step === 2;
    controls.hidden = false;
    if (step === 2) renderReviewSummary();
  }
  sections[2].addEventListener('click', (e) => {
    if (e.target.closest('.journey-recommendations button')) {
      setTimeout(() => { if (step === 2) renderReviewSummary(); }, 30);
    }
  });
  function advance() {
    for (const input of sections[step].querySelectorAll('input,select,textarea')) {
      if (!input.disabled && !input.checkValidity()) { input.reportValidity(); return; }
    }
    if (step < 2) { step++; update(); }
  }
  next.addEventListener('click', advance);
  back.addEventListener('click', () => { if (step > 0) { step--; update(); } });
  form.addEventListener('submit', event => {
    if (step < 2) {
      event.preventDefault();
      event.stopImmediatePropagation();
      advance();
      return;
    }
    // The existing order handler reads the fields by ID.
    sections.forEach(section => section.querySelectorAll('input,select,textarea').forEach(input => { input.disabled = false; }));
  }, true);
  const modal = byId('checkoutModal');
  new MutationObserver(() => {
    if (modal.classList.contains('hidden')) { step = 0; update(); }
  }).observe(modal, {attributes: true, attributeFilter: ['class']});
  update();
});
