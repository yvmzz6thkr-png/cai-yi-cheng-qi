(() => {
  'use strict';
  const icons=new Map(window.CRAFT_ICONS.map(icon=>[icon.id,icon]));
  window.craftIconSvg=id=>{
    const icon=icons.get(id);
    if(!icon)return '';
    return `<svg class="craft-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor" fill-rule="evenodd" stroke="none" style="color:var(--icon-ink,${icon.color});--icon-secondary:${icon.secondary};--icon-accent:${icon.accent}" aria-hidden="true" focusable="false">${icon.body}</svg>`;
  };
})();
