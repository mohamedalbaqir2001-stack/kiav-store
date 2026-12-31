(() => {
  const grid = document.getElementById('categoryGrid');
  if (!grid) return;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  let frame = 0;
  let point = null;

  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    point = null;
    if (active) {
      active.style.removeProperty('--tilt-x');
      active.style.removeProperty('--tilt-y');
      active.style.removeProperty('--light-x');
      active = null;
    }
  }

  function update() {
    frame = 0;
    if (!point || !active?.isConnected) {
      reset();
      return;
    }
    const rect = active.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(-1, Math.min(1, (point.x - rect.left) / rect.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (point.y - rect.top) / rect.height * 2 - 1));
    active.style.setProperty('--tilt-x', (-y * 5).toFixed(2) + 'deg');
    active.style.setProperty('--tilt-y', (x * 6).toFixed(2) + 'deg');
    active.style.setProperty('--light-x', ((x + 1) * 50).toFixed(1) + '%');
  }

  grid.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) return;
    const tile = event.target.closest('.cat-tile');
    if (!tile || !grid.contains(tile)) {
      reset();
      return;
    }
    if (tile !== active) {
      reset();
      active = tile;
    }
    point = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(update);
  });
  grid.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('resize', reset);
})();
