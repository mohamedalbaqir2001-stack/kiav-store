// Preview category contents beside the hovered or keyboard-focused category.
document.addEventListener('DOMContentLoaded', () => {
  const preview = document.createElement('aside');
  preview.className = 'category-preview';
  preview.dir = document.documentElement.dir || 'rtl';
  preview.setAttribute('aria-hidden', 'true');
  document.body.append(preview);
  let current = null;
  const selector = '[data-menu-cat], [data-cat-id]';
  function hide() {
    current = null;
    preview.classList.remove('is-visible');
  }
  function position(button) {
    const rect = button.closest('#catsDropdownMenu')?.getBoundingClientRect() || button.getBoundingClientRect();
    const width = preview.offsetWidth;
    const height = preview.offsetHeight;
    const leftSpace = rect.left - width - 10;
    const rightSpace = rect.right + 10;
    const left = leftSpace >= 8 ? leftSpace : rightSpace + width <= innerWidth - 8 ? rightSpace :
      Math.max(8, Math.min(rect.left, innerWidth - width - 8));
    preview.style.left = left + 'px';
    preview.style.top = Math.max(8, Math.min(button.getBoundingClientRect().top, innerHeight - height - 8)) + 'px';
  }
  function show(button) {
    if (button === current || typeof PRODUCTS === 'undefined' || typeof CATEGORIES === 'undefined') return;
    const id = button.dataset.menuCat || button.dataset.catId;
    const category = CATEGORIES.find(item => item.id === id);
    if (!category) return;
    const products = id === 'all' ? PRODUCTS : PRODUCTS.filter(product => product.category === id);
    const title = document.createElement('h4');
    title.textContent = category.name;
    const count = document.createElement('p');
    count.className = 'category-preview-count';
    count.textContent = products.length.toLocaleString('ar-IQ') + ' منتج في القسم';
    const list = document.createElement('div');
    list.className = 'category-preview-list';
    products.slice(0, 3).forEach(product => {
      const row = document.createElement('div');
      row.className = 'category-preview-row';
      const image = document.createElement('img');
      image.src = product.image;
      image.alt = '';
      const name = document.createElement('span');
      name.textContent = product.title;
      row.append(image, name);
      list.append(row);
    });
    preview.replaceChildren(title, count, list);
    current = button;
    position(button);
    preview.classList.add('is-visible');
  }
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    const button = event.target.closest?.(selector);
    if (button) show(button);
  });
  document.addEventListener('pointerout', event => {
    if (event.pointerType !== 'mouse' || !current) return;
    if (current.contains(event.target) && !current.contains(event.relatedTarget)) hide();
  });
  document.addEventListener('focusin', event => {
    const button = event.target.closest?.(selector);
    if (button && button.matches(':focus-visible')) show(button);
    else if (current && !current.contains(event.target)) hide();
  });
  document.addEventListener('focusout', event => {
    if (current?.contains(event.target) && !current.contains(event.relatedTarget)) hide();
  });
  document.addEventListener('click', hide, true);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  document.addEventListener('scroll', hide, true);
  window.addEventListener('resize', hide);
});
