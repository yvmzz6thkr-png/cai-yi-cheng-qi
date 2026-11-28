(() => {
  'use strict';
  const storageKey = 'atlas-panel-positions-v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch {}
  const entries = [];
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {} };
  const visible = panel => !panel.hidden && panel.getClientRects().length > 0;
  const minTop = () => document.querySelector('.canvas-tools').getBoundingClientRect().bottom + 8;
  function place(entry, x, y) {
    const panel = entry.panel;
    if (!visible(panel)) return;
    const rect = panel.getBoundingClientRect();
    const top = Math.min(minTop(), innerHeight - 60);
    x = Math.max(8, Math.min(x, innerWidth - Math.min(rect.width, innerWidth - 16) - 8));
    y = Math.max(top, Math.min(y, innerHeight - Math.min(rect.height, innerHeight - top - 8) - 8));
    if (!panel.hasAttribute('data-panel-moved')) {
      panel.style.setProperty('--floating-width', `${rect.width}px`);
      panel.style.setProperty('--floating-height', `${rect.height}px`);
      if (panel.id === 'detailSheet' && !panel.style.getPropertyValue('--detail-height')) panel.style.setProperty('--detail-height', `${rect.height}px`);
      panel.dataset.panelMoved = 'true';
    }
    panel.style.setProperty('--floating-x', `${x}px`);
    panel.style.setProperty('--floating-y', `${y}px`);
    saved[panel.id] = { x, y };
  }
  function front(panel) {
    entries.forEach(entry => entry.panel.classList.toggle('panel-front', entry.panel === panel));
  }
  const configs = [
    ['filterRail', '.rail-heading', '筛选'],
    ['compositionPanel', '.stats-heading', '地区材料谱'],
    ['detailSheet', '.detail-rail-heading', '详情'],
    ['eraRibbon', '.era-label', '时间轴'],
    ['nlviPanel', 'header > div', '问图 AI']
  ];
  configs.forEach(([id, selector, name]) => {
    const panel = document.getElementById(id), handle = panel?.querySelector(selector);
    if (!handle) return;
    const entry = { panel, handle };
    entries.push(entry);
    panel.classList.add('floating-panel');
    handle.classList.add('panel-drag-handle');
    handle.tabIndex = 0;
    handle.setAttribute('role', 'button');
    handle.setAttribute('aria-label', `移动${name}：拖动或使用方向键`);
    handle.title = '拖动移动位置；方向键微调，Shift 加快';
    let drag = null;
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button, a, input, select')) return;
      event.preventDefault(); event.stopPropagation();
      const rect = panel.getBoundingClientRect();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
      front(panel);
      handle.focus({ preventScroll: true });
      handle.setPointerCapture(event.pointerId);
      handle.classList.add('is-dragging');
    });
    handle.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      event.stopPropagation();
      place(entry, drag.left + event.clientX - drag.x, drag.top + event.clientY - drag.y);
    });
    const finish = () => { if (drag) save(); drag = null; handle.classList.remove('is-dragging'); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => handle.addEventListener(type, finish));
    handle.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation();
      const rect = panel.getBoundingClientRect(), step = event.shiftKey ? 40 : 10;
      front(panel);
      place(entry, rect.left + (event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0),
        rect.top + (event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0));
      save();
    });
    panel.addEventListener('pointerdown', () => front(panel));
    const restore = () => {
      const position = saved[id];
      if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) place(entry, position.x, position.y);
    };
    new MutationObserver(restore).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    restore();
  });
  function fit() {
    entries.forEach(entry => {
      const position = saved[entry.panel.id];
      if (position) place(entry, position.x, position.y);
    });
  }
  window.addEventListener('resize', fit);
  new MutationObserver(fit).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  document.getElementById('detailSizeReset').addEventListener('click', () => {
    const panel = document.getElementById('detailSheet');
    delete saved.detailSheet; save();
    delete panel.dataset.panelMoved;
    panel.classList.remove('panel-front');
    ['--floating-x', '--floating-y', '--floating-width', '--floating-height'].forEach(prop => panel.style.removeProperty(prop));
  });
  document.getElementById('resetPanelLayout').addEventListener('click', () => {
    saved = {}; save();
    entries.forEach(({panel}) => {
      delete panel.dataset.panelMoved;
      panel.classList.remove('panel-front');
      ['--floating-x', '--floating-y', '--floating-width', '--floating-height'].forEach(prop => panel.style.removeProperty(prop));
    });
    document.getElementById('detailSizeReset').click();
  });
  window.AtlasPanelLayout = {
    resizeDetail(left) {
      const entry = entries.find(entry => entry.panel.id === 'detailSheet');
      if (entry?.panel.hasAttribute('data-panel-moved')) {
        place(entry, left, entry.panel.getBoundingClientRect().top); save();
      }
    }
  };
})();
