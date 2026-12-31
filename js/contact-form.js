document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contactForm');
  if (!form) return;
  const name = document.getElementById('contactName');
  const contact = document.getElementById('contactPhone');
  const message = document.getElementById('contactMsg');
  const label = document.getElementById('contactMethodLabel');
  const art = document.getElementById('contactMethodArt');
  const status = document.getElementById('contactStatus');
  const link = document.getElementById('contactWhatsAppLink');
  const methods = [...form.querySelectorAll('[name="contactMethod"]')];
  const method = () => methods.find(item => item.checked)?.value || 'phone';
  const clearStatus = () => {
    status.hidden = true;
    link.removeAttribute('href');
  };
  function updateMethod() {
    const instagram = method() === 'instagram';
    label.textContent = instagram ? 'معرّف إنستغرام' : 'رقم الهاتف';
    art.src = 'assets/categories/' + (instagram ? 'camera' : 'phone') + '.svg';
    contact.type = instagram ? 'text' : 'tel';
    contact.inputMode = instagram ? 'text' : 'tel';
    contact.autocomplete = instagram ? 'off' : 'tel';
    contact.placeholder = instagram ? '@username' : '07XX XXX XXXX';
    contact.value = '';
    contact.setCustomValidity('');
    clearStatus();
  }
  methods.forEach(item => item.addEventListener('change', updateMethod));
  form.addEventListener('input', event => {
    if (event.target.setCustomValidity) event.target.setCustomValidity('');
    clearStatus();
  });
  function westernDigits(value) {
    return value.replace(/[٠-٩۰-۹]/g, digit => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    clearStatus();
    const customer = name.value.trim();
    const body = message.value.trim();
    const instagram = method() === 'instagram';
    const raw = contact.value.trim();
    const value = instagram ? raw.replace(/^@/, '') : westernDigits(raw).replace(/[\s()-]/g, '');
    const tr = msg => (window.KiavTranslate ? window.KiavTranslate(msg) : msg);
    name.setCustomValidity(customer ? '' : tr('اكتب اسمك من فضلك.'));
    message.setCustomValidity(body ? '' : tr('اكتب رسالتك من فضلك.'));
    const validContact = instagram
      ? /^[a-zA-Z0-9._]{1,30}$/.test(value)
      : /^(?:07\d{9}|\+?9647\d{9})$/.test(value);
    contact.setCustomValidity(validContact ? '' : tr(instagram
      ? 'اكتب معرّف إنستغرام صحيحاً.'
      : 'اكتب رقم هاتف عراقي صحيحاً، مثل 07701234567.'));
    if (!form.reportValidity()) return;
    const reply = instagram ? '@' + value : value;
    const isEn = document.documentElement.lang === 'en';
    const text = isEn
      ? 'Hello KiAV Store 🌸\nWe are happy to assist you with your gift!\n\n' +
        'Name: ' + customer +
        '\nContact via ' + (instagram ? 'Instagram' : 'Phone') + ': ' + reply +
        '\n\nSubject / Description & Inquiry:\n' + body +
        '\n\nThank you, because your opinion matters to us and helps us grow 💛'
      : 'أهلاً وسهلاً بك في كَـاڤ ستور 🌸\nيسعدنا تواصلك معنا ومساعدتك في اختيار وتجهيز هديتك بأجمل صورة!\n\n' +
        'الاسم: ' + customer +
        '\nالتواصل عبر ' + (instagram ? 'إنستغرام' : 'الهاتف') + ': ' + reply +
        '\n\nعنوان الموضوع / الوصف والمشكلة أو الاستفسار:\n' + body +
        '\n\nشكراً لأن رأيك يهمنا ويساعدنا للتطور 💛';
    const url = 'https://wa.me/9647753973112?text=' + encodeURIComponent(text);
    link.href = url;
    status.hidden = false;
    // WhatsApp requires the customer to review and send the prepared message.
    window.open(url, '_blank', 'noopener,noreferrer');
  });
});
