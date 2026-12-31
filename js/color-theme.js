(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('colorThemeToggle');
  if (!toggle) return;
  const label = toggle.querySelector('.color-theme-label');
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let hasPreference = false;
  let transitionTimer;
  try {
    hasPreference = ['light', 'dark'].includes(localStorage.getItem('kiav-color-theme'));
  } catch (_) {}

  function updateButton() {
    const dark = root.dataset.theme === 'dark';
    const action = dark ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي';
    label.textContent = dark ? 'ليلي' : 'نهاري';
    toggle.setAttribute('aria-label', action);
    toggle.title = action;
  }

  function applyTheme(theme) {
    root.classList.add('theme-changing');
    root.dataset.theme = theme;
    updateButton();
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => root.classList.remove('theme-changing'), 450);
  }

  toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    hasPreference = true;
    try { localStorage.setItem('kiav-color-theme', next); } catch (_) {}
    applyTheme(next);
  });

  const onSystemChange = event => {
    if (!hasPreference) applyTheme(event.matches ? 'dark' : 'light');
  };
  if (system.addEventListener) system.addEventListener('change', onSystemChange);
  else if (system.addListener) system.addListener(onSystemChange);
  updateButton();
})();
