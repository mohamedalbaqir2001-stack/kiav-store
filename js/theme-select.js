// Storefront select controls with a themed, keyboard-accessible option list.
document.addEventListener('DOMContentLoaded', () => {
  let current = null;
  let serial = 0;
  function enhance(select) {
    if (select.classList.contains('theme-select-native') || select.multiple || select.size > 1) return;
    const id = 'theme-select-list-' + ++serial;
    const wrapper = document.createElement('span');
    wrapper.className = 'theme-select';
    select.after(wrapper);
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'theme-select-trigger';
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-controls', id);
    trigger.setAttribute('aria-expanded', 'false');
    const label = select.labels?.[0];
    const labelText = label && [...label.childNodes].filter(n => n.nodeType === Node.TEXT_NODE)
      .map(n => n.textContent.trim()).join(' ').trim();
    trigger.setAttribute('aria-label', select.getAttribute('aria-label') || labelText || 'اختيار');
    const menu = document.createElement('div');
    menu.id = id;
    menu.className = 'theme-select-menu';
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', labelText || 'الخيارات');
    menu.dir = document.documentElement.dir || 'rtl';
    const popover = typeof menu.showPopover === 'function';
    if (popover) menu.setAttribute('popover', 'manual');
    else menu.hidden = true;
    wrapper.append(trigger, menu);
    select.classList.add('theme-select-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    let opened = false;
    let active = -1;
    function sync() {
      trigger.textContent = select.selectedOptions[0]?.textContent || 'اختر';
      trigger.disabled = select.disabled;
      if (select.disabled && opened) close();
    }
    function position() {
      const rect = trigger.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const upwards = below < 180 && above > below;
      const height = Math.max(70, Math.min(360, upwards ? above : below));
      menu.style.width = Math.min(rect.width, window.innerWidth - 16) + 'px';
      menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)) + 'px';
      menu.style.maxHeight = height + 'px';
      menu.style.top = upwards ? Math.max(8, rect.top - Math.min(menu.scrollHeight + 2, height) - 5) + 'px' : rect.bottom + 5 + 'px';
    }
    function mark(index, scroll = true) {
      const options = [...menu.children];
      if (!options.length) return;
      active = Math.max(0, Math.min(index, options.length - 1));
      options.forEach((option, i) => option.classList.toggle('is-active', i === active));
      trigger.setAttribute('aria-activedescendant', options[active].id);
      if (scroll) {
        const item = options[active];
        if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
        else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight)
          menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight;
      }
    }
    function choose(index) {
      const option = select.options[index];
      if (!option || option.disabled) return;
      const changed = select.selectedIndex !== index;
      select.selectedIndex = index;
      sync();
      close();
      trigger.focus();
      if (changed) {
        select.dispatchEvent(new Event('input', {bubbles: true}));
        select.dispatchEvent(new Event('change', {bubbles: true}));
      }
    }
    function close() {
      if (!opened) return;
      opened = false;
      if (popover) menu.hidePopover();
      else menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-activedescendant');
      if (current === close) current = null;
    }
    function open() {
      if (opened || select.disabled) return;
      if (current) current();
      current = close;
      opened = true;
      menu.replaceChildren();
      [...select.options].forEach((option, index) => {
        const item = document.createElement('div');
        item.id = id + '-' + index;
        item.className = 'theme-select-option';
        item.textContent = option.textContent;
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(index === select.selectedIndex));
        if (option.disabled) item.setAttribute('aria-disabled', 'true');
        item.addEventListener('mousedown', event => event.preventDefault());
        item.addEventListener('click', () => choose(index));
        menu.append(item);
      });
      if (popover) menu.showPopover();
      else menu.hidden = false;
      position();
      trigger.setAttribute('aria-expanded', 'true');
      mark(Math.max(0, select.selectedIndex));
    }
    trigger.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (opened) close(); else open();
    });
    if (label) {
      label.addEventListener('click', event => {
        if (wrapper.contains(event.target)) return;
        event.preventDefault();
        trigger.focus();
        if (opened) close(); else open();
      });
    }
    trigger.addEventListener('keydown', event => {
      if (event.key === 'Escape' && opened) { event.preventDefault(); event.stopPropagation(); close(); return; }
      if (event.key === 'Tab') { close(); return; }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        if (!opened) { open(); return; }
        const index = event.key === 'Home' ? 0 : event.key === 'End' ? select.options.length - 1 :
          active + (event.key === 'ArrowDown' ? 1 : -1);
        mark(index);
      } else if (opened && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault(); choose(active);
      } else if (opened && event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
        const index = [...select.options].findIndex(o => o.textContent.trim().toLowerCase().startsWith(event.key.toLowerCase()));
        if (index >= 0) mark(index);
      }
    });
    select.addEventListener('change', sync);
    select.addEventListener('focus', () => trigger.focus());
    select.addEventListener('invalid', event => { event.preventDefault(); trigger.focus(); });
    select.form?.addEventListener('reset', () => setTimeout(sync, 0));
    new MutationObserver(sync).observe(select, {attributes: true, attributeFilter: ['disabled'], childList: true, subtree: true});
    document.addEventListener('pointerdown', event => { if (opened && !wrapper.contains(event.target)) close(); });
    window.addEventListener('resize', () => { if (opened) position(); });
    document.addEventListener('scroll', event => { if (opened && event.target !== menu) close(); }, true);
    sync();
  }
  const scan = root => {
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches('select')) enhance(root);
    root.querySelectorAll('select').forEach(enhance);
  };
  scan(document.body);
  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(scan)))
    .observe(document.body, {childList: true, subtree: true});
});
