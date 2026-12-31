(() => {
  const ns = 'http://www.w3.org/2000/svg';
  let heartId = 0;
  function decorate(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      const parent = root.parentElement;
      if (!parent || parent.closest('script, style, textarea, input, svg, .inline-heart')) return;
      const match = root.textContent.match(/^(.*?)[♡♥❤]\uFE0F?\s*$/s);
      if (!match) return;
      const heart = document.createElementNS(ns, 'svg');
      heart.setAttribute('viewBox', '0 0 40 40');
      heart.setAttribute('class', 'inline-heart');
      heart.setAttribute('aria-hidden', 'true');
      const gradientId = `inline-heart-pink-${++heartId}`;
      const defs = document.createElementNS(ns, 'defs');
      const gradient = document.createElementNS(ns, 'linearGradient');
      gradient.setAttribute('id', gradientId);
      gradient.setAttribute('x2', '.8');
      gradient.setAttribute('y2', '1');
      [['0%', '#ffb7d6'], ['48%', '#f64a99'], ['100%', '#b50959']].forEach(([offset, color]) => {
        const stop = document.createElementNS(ns, 'stop');
        stop.setAttribute('offset', offset);
        stop.setAttribute('stop-color', color);
        gradient.append(stop);
      });
      defs.append(gradient);
      heart.append(defs);
      const shape = document.createElementNS(ns, 'path');
      shape.setAttribute('d', 'M20 35 5.8 21C-3 12 9 1 17 9l3 3 3-3c8-8 20 3 11.2 12Z');
      shape.setAttribute('fill', `url(#${gradientId})`);
      heart.append(shape);
      root.replaceWith(document.createTextNode(match[1]), heart);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.matches('script, style, textarea, input, svg')) return;
    [...root.childNodes].forEach(decorate);
  }
  decorate(document.body);
  new MutationObserver(records => {
    records.forEach(record => {
      if (record.type === 'characterData') decorate(record.target);
      else record.addedNodes.forEach(decorate);
    });
  }).observe(document.body, {childList: true, characterData: true, subtree: true});
})();
