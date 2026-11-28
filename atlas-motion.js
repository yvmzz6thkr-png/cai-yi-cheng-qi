(() => {
  'use strict';
  const gsap = window.gsap, reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const panels = new WeakMap(), eras = new WeakMap();
  if (gsap) document.documentElement.classList.add('gsap-motion');
  const duration = seconds => reduced.matches || !gsap ? 0 : seconds;
  function enter(node, seconds = .42) {
    if (!node || !duration(seconds)) return;
    const interrupted=gsap.isTweening(node),opacity=interrupted?Number(gsap.getProperty(node,'opacity')):.5,y=interrupted?Number(gsap.getProperty(node,'y')):8;
    gsap.killTweensOf(node);
    gsap.fromTo(node, {opacity,y}, {opacity:1, y:0, duration:seconds, ease:'back.out(0.9)', overwrite:true, clearProps:'opacity,transform'});
  }
  function panel(node, open) {
    const previous = panels.get(node); panels.set(node, open);
    if (previous === undefined && !open) {node.hidden=true;node.inert=true;node.setAttribute('aria-hidden','true');return;}
    if (previous === open) return;
    node.inert = !open; node.setAttribute('aria-hidden', String(!open));
    if (!duration(.3)) { node.hidden = !open; return; }
    gsap.killTweensOf(node);
    if (open) {
      if (node.hidden) { node.hidden = false; gsap.set(node, {autoAlpha:0, x:8}); }
      gsap.to(node, {autoAlpha:1, x:0, duration:.42, ease:'back.out(0.9)', overwrite:true, clearProps:'opacity,visibility,transform'});
    } else if (!node.hidden) {
      gsap.to(node, {autoAlpha:0, x:6, duration:.22, ease:'power2.inOut', overwrite:true, onComplete(){if(panels.get(node) === false) {node.hidden=true;gsap.set(node,{clearProps:'opacity,visibility,transform'});}}});
    }
  }
  function text(node, value) { if (node.textContent === value) return; node.textContent = value; enter(node,.28); }
  function era(node, index, total, direct = false) {
    let state = eras.get(node);
    if (!state) {state={value:Number(node.value)||0,target:null};eras.set(node,state);}
    if (state.target === index && !direct) return;
    state.target=index;
    const write=()=>{node.value=String(state.value);node.style.setProperty('--era-progress',`${state.value/total*100}%`);};
    if (gsap) gsap.killTweensOf(state);
    if (direct || !duration(.6)) {state.value=index;write();return;}
    gsap.to(state,{value:index,duration:.6,ease:'power2.inOut',overwrite:true,onUpdate:write,onComplete:write});
  }
  window.AtlasMotion = {enter,panel,text,era,duration};
  // Let navigation finish before changing documents; later clicks replace earlier destinations.
  document.addEventListener('click', event => {
    const anchor=event.target.closest('a[href]');
    if (!anchor || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || anchor.download || (anchor.target && anchor.target!=='_self')) return;
    const url=new URL(anchor.href,location.href);
    if(url.origin!==location.origin || !/\.html$/.test(url.pathname) || (url.pathname===location.pathname&&url.search===location.search) || !duration(.18))return;
    event.preventDefault();gsap.to(document.body,{opacity:0,duration:.18,ease:'power1.in',overwrite:true,onComplete:()=>location.assign(url.href)});
  });
  window.addEventListener('pageshow',()=>{if(gsap)gsap.set(document.body,{clearProps:'opacity,visibility'});});
  document.addEventListener('click',event=>{const tab=event.target.closest('[data-category]');if(tab)requestAnimationFrame(()=>enter(document.getElementById('toolStage')));});
  document.addEventListener('DOMContentLoaded',()=>enter(document.querySelector('main'),.5));
})();
