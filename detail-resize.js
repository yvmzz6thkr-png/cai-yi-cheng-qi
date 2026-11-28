(() => {
  'use strict';
  const panel = document.getElementById('detailSheet');
  const grip = document.getElementById('detailResize');
  const reset = document.getElementById('detailSizeReset');
  const mobile = matchMedia('(max-width: 700px)');
  let drag = null;
  let size = null;

  function applySize(width, height) {
    const rect = panel.getBoundingClientRect();
    const moved = panel.hasAttribute('data-panel-moved');
    const parent = panel.parentElement.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(panel).top) || 0;
    const margin = mobile.matches ? 8 : 16;
    const maxWidth = Math.max(0, moved ? rect.right - margin : parent.width - margin * 2);
    const maxHeight = Math.max(0, parent.height - top - margin);
    size = {
      width: Math.max(Math.min(280, maxWidth), Math.min(width, maxWidth)),
      height: Math.max(Math.min(180, maxHeight), Math.min(height, maxHeight))
    };
    panel.style.setProperty('--detail-width', `${size.width}px`);
    panel.style.setProperty('--detail-height', `${size.height}px`);
    if (moved) window.AtlasPanelLayout?.resizeDetail(rect.right - size.width);
  }

  grip.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    const rect = panel.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: rect.width, height: rect.height };
    grip.setPointerCapture(event.pointerId);
    grip.focus({ preventScroll: true });
    panel.classList.add('is-resizing');
  });
  grip.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    applySize(drag.width + drag.x - event.clientX, drag.height + event.clientY - drag.y);
  });
  function finish() { drag = null; panel.classList.remove('is-resizing'); }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => grip.addEventListener(type, finish));
  grip.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const rect = panel.getBoundingClientRect(), step = event.shiftKey ? 40 : 10;
    applySize(rect.width + (event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0),
      rect.height + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0));
  });
  reset.addEventListener('click', () => {
    size = null;
    panel.style.removeProperty('--detail-width');
    panel.style.removeProperty('--detail-height');
  });
  window.addEventListener('resize', () => { if (size) applySize(size.width, size.height); });
})();
