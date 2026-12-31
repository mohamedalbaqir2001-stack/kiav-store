// Presentation enhancements for the existing storefront.
document.addEventListener('DOMContentLoaded', () => {
  const hero = document.getElementById('heroSection');
  if (hero) {
    const guide = document.createElement('div');
    guide.className = 'kiav-benefits';
    guide.setAttribute('aria-label', 'دليل التسوق');
    const track = document.createElement('div');
    track.className = 'benefit-track';
    const kitty = document.createElement('div');
    kitty.className = 'benefit-kitty';
    kitty.setAttribute('aria-hidden', 'true');
    const image = document.createElement('img');
    image.src = 'assets/guide-doll-pastel.png';
    image.alt = '';
    image.className = 'kitty-look';
    kitty.append(image);
    track.append(kitty);
    const speech = document.createElement('p');
    speech.className = 'benefit-speech';
    speech.setAttribute('aria-hidden', 'true');
    const cards = document.createElement('div');
    cards.className = 'benefit-cards';
    const benefits = [
      ['تصفح الهدايا حسب القسم', 'gift', 'اكتشف القسم الأقرب لذوقك', 'خلّينا نكتشف الهدايا سوا!'],
      ['احفظ منتجاتك في المفضلة', 'bookmark', 'ارجع لخياراتك المحببة بسهولة', 'عجبتك هدية؟ احفظها بالمفضلة'],
      ['راجع تفاصيل طلبك قبل التأكيد', 'review', 'تأكد من اختياراتك بكل راحة', 'راجع طلبك على راحتك قبل التأكيد']
    ];
    function benefitIcon(kind) {
      const art = {
        gift: '<path d="M10 21h28v17c0 2-2 4-4 4H14c-2 0-4-2-4-4z" fill="url(#BODY)"/><path d="M21 20h6v22h-6z" fill="#ffd5e5"/><rect x="7" y="16" width="34" height="8" rx="3" fill="url(#TOP)"/><path d="M21 17C7 17 11 7 16 9c4 1 6 5 8 8m3 0c14 0 10-10 5-8-4 1-6 5-8 8" fill="url(#TOP)" stroke="#bf5d87" stroke-width="1.3"/><circle cx="24" cy="17" r="3" fill="#ffc4db"/>',
        bookmark: '<path d="M13 10a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v30l-11-7-11 7V10z" fill="url(#BODY)" stroke="#bd5785" stroke-width="1.3" stroke-linejoin="round"/><path d="M18 13h12" stroke="#ffe3ee" stroke-width="2.4" stroke-linecap="round"/>',
        review: '<rect x="11" y="9" width="27" height="34" rx="5" fill="url(#BODY)"/><rect x="14" y="13" width="21" height="26" rx="3" fill="#fff1f7"/><rect x="19" y="6" width="12" height="8" rx="3" fill="url(#TOP)"/><path d="m19 25 4 4 8-9" fill="none" stroke="#c44e83" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 34h11" stroke="#e7a1bd" stroke-width="2" stroke-linecap="round"/>'
      };
      const id = `benefit-${kind}`;
      return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="${id}-body" x2=".8" y2="1"><stop stop-color="#ffc4dc"/><stop offset=".5" stop-color="#f58cb8"/><stop offset="1" stop-color="#ce528a"/></linearGradient><linearGradient id="${id}-top" x2=".7" y2="1"><stop stop-color="#ffe1ed"/><stop offset="1" stop-color="#f58bb5"/></linearGradient></defs>${art[kind].replaceAll('url(#BODY)', `url(#${id}-body)`).replaceAll('url(#TOP)', `url(#${id}-top)`)}</svg>`;
    }
    benefits.forEach(([label, icon, description]) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'benefit-card';
      const symbol = document.createElement('span');
      symbol.className = 'benefit-symbol';
      symbol.setAttribute('aria-hidden', 'true');
      symbol.innerHTML = benefitIcon(icon);
      const title = document.createElement('span');
      title.className = 'benefit-title';
      title.textContent = label;
      const detail = document.createElement('span');
      detail.className = 'benefit-detail';
      detail.textContent = description;
      item.append(symbol, title, detail);
      cards.append(item);
    });
    const pause = document.createElement('button');
    pause.type = 'button';
    pause.className = 'benefit-pause';
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paused = motion.matches;
    let hovering = false;
    let active = 0;
    let timer;
    const buttons = Array.from(cards.children);
    function show(index) {
      active = index;
      speech.textContent = benefits[index][3];
      track.style.setProperty('--benefit-index', String(index));
      buttons.forEach((button, i) => {
        button.classList.toggle('is-active', i === index);
        button.setAttribute('aria-pressed', String(i === index));
      });
    }
    function schedule() {
      window.clearInterval(timer);
      if (!paused && !hovering && !document.hidden) {
        timer = window.setInterval(() => show((active + 1) % buttons.length), 3600);
      }
    }
    function updatePause() {
      pause.textContent = paused ? 'تشغيل حركة الدمية' : 'إيقاف حركة الدمية';
      pause.setAttribute('aria-pressed', String(paused));
      guide.classList.toggle('is-paused', paused);
      schedule();
    }
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => { show(index); schedule(); });
      button.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') { hovering = true; show(index); schedule(); }
      });
      button.addEventListener('pointerleave', () => { hovering = false; schedule(); });
      button.addEventListener('focus', () => { show(index); window.clearInterval(timer); });
      button.addEventListener('blur', schedule);
    });
    pause.addEventListener('click', () => { paused = !paused; updatePause(); });
    motion.addEventListener('change', event => { paused = event.matches; updatePause(); });
    document.addEventListener('visibilitychange', schedule);
    guide.append(track, speech, cards, pause);
    show(0);
    updatePause();
    hero.insertAdjacentElement('afterend', guide);
  }
  const form = document.getElementById('checkoutForm');
  if (form) {
    const guide = document.createElement('p');
    guide.className = 'kiav-checkout-guide';
    guide.textContent = 'أدخل بيانات التوصيل، ثم اختر طريقة الدفع وراجع الإجمالي قبل تأكيد الطلب.';
    form.prepend(guide);
  }
});

// Lightweight Visitor & Device Tracker
(() => {
  try {
    if (sessionStorage.getItem('kiav_visit_logged')) return;
    sessionStorage.setItem('kiav_visit_logged', '1');
    const ua = navigator.userAgent || '';
    const device = /iPad|Tablet/i.test(ua)
      ? 'tablet'
      : /Mobi|Android|iPhone/i.test(ua)
        ? 'mobile'
        : 'desktop';
    const key = 'kiav_visitor_stats';
    const stats = JSON.parse(localStorage.getItem(key) || '{"total":0,"mobile":0,"desktop":0,"tablet":0,"guest":0,"google":0}');
    stats.total = (Number(stats.total) || 0) + 1;
    stats[device] = (Number(stats[device]) || 0) + 1;
    const checkAuth = async () => {
      let auth = 'guest';
      try {
        if (window.KiavAuth && typeof window.KiavAuth.getSession === 'function') {
          const s = await window.KiavAuth.getSession();
          if (s && s.user && s.user.email) auth = 'google';
        }
      } catch (_) {}
      stats[auth] = (Number(stats[auth]) || 0) + 1;
      localStorage.setItem(key, JSON.stringify(stats));
      fetch(`/api/visit?device=${encodeURIComponent(device)}&auth=${auth}`, { method: 'POST', keepalive: true }).catch(() => {});
    };
    checkAuth();
  } catch (_) {}
})();

