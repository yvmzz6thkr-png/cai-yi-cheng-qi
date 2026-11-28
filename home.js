(() => {
  "use strict";
  const slides = [...document.querySelectorAll('#workFlicker figure')];
  const pause = document.getElementById('pauseWorks');
  let index = 0;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;
  function show(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('active', index === i));
    document.getElementById('slideIndex').textContent = `${String(index + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    document.getElementById('activeMaterial').textContent = slides[index].dataset.material;
    document.getElementById('activeWorkLabel').textContent = slides[index].dataset.caption;
  }
  function schedule() {
    clearInterval(timer);
    pause.textContent = paused ? '继续轮播' : '暂停轮播';
    pause.setAttribute('aria-pressed', String(paused));
    if (!paused && !document.hidden) timer = setInterval(() => show(index + 1), 6000);
  }
  document.getElementById('previousWork').addEventListener('click', () => { show(index - 1); schedule(); });
  document.getElementById('nextWork').addEventListener('click', () => { show(index + 1); schedule(); });
  pause.addEventListener('click', () => { paused = !paused; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  show(0);
  schedule();
})();
