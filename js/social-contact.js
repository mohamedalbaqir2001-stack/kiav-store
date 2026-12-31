(() => {
  const stack = document.querySelector('.social-contact-stack');
  if (!stack) return;
  const links = [...stack.querySelectorAll('a')];
  let touchLink = null;

  function collapse(except) {
    links.forEach(link => {
      if (link !== except) link.classList.remove('is-expanded');
    });
  }

  links.forEach(link => {
    link.addEventListener('pointerdown', event => {
      touchLink = event.pointerType === 'touch' || event.pointerType === 'pen' ? link : null;
    });
    link.addEventListener('click', event => {
      if (event.detail && touchLink === link && !link.classList.contains('is-expanded')) {
        event.preventDefault();
        collapse(link);
        link.classList.add('is-expanded');
      } else {
        collapse();
      }
      touchLink = null;
    });
  });

  document.addEventListener('pointerdown', event => {
    if (!stack.contains(event.target)) {
      collapse();
      touchLink = null;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') collapse();
  });
  window.addEventListener('pageshow', () => collapse());
})();
