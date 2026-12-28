// Helps /goruntu: names every page, the ones that cover the game first, and hides them one by one.
window.addEventListener('message', ({data}) => {
  if (data?.action !== 'pages') return;
  const solid = [], clear = [];
  for (const frame of parent.document.querySelectorAll('iframe')) {
    if (!data.hide) frame.style.visibility = '';
    else if (frame.name === data.hide) frame.style.visibility = 'hidden';
    const why = cover(frame);
    (why ? solid : clear).push({name: frame.name, why});
  }
  const names = [...solid, ...clear].map(page => page.name);
  fetch('https://' + GetParentResourceName() + '/pages', {method: 'POST', body: JSON.stringify({
    names, solid: solid.map(page => page.name + ' (' + page.why + ')').join(', ') || 'none'
  })});
});

// What a page paints over most of the screen, or nothing.
function cover(frame) {
  try {
    const page = frame.contentDocument, look = (node, part) => frame.contentWindow.getComputedStyle(node, part);
    // A dark scheme inside a normal page makes the browser paint an opaque ground.
    if (look(page.documentElement).colorScheme.includes('dark')) return 'color-scheme';
    for (const node of page.querySelectorAll('html, body, body *')) {
      const box = node.getBoundingClientRect();
      if (box.width * box.height < innerWidth * innerHeight * .6 || node.checkVisibility?.({opacityProperty: true, visibilityProperty: true}) === false) continue;
      for (const part of [null, '::before', '::after']) {
        const style = look(node, part);
        if (part && style.content === 'none') continue;
        if (style.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(style.backgroundColor)) return node.id || node.className || node.tagName;
      }
    }
  } catch { return '?'; }
}
