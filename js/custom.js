(() => {
  'use strict';

  const BAR_ID = 'skyline-reading-progress';
  let rafId = null;

  function ensureBar() {
    let bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
    return bar;
  }

  function updateProgress() {
    rafId = null;
    const bar = document.getElementById(BAR_ID);
    if (!bar) return;

    const article = document.getElementById('article-container');
    if (!article) {
      bar.classList.remove('is-active');
      bar.style.width = '0%';
      return;
    }

    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 100 || scrollTop <= 20) {
      bar.classList.remove('is-active');
      bar.style.width = '0%';
      return;
    }

    const percent = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
    bar.classList.add('is-active');
    bar.style.width = `${percent.toFixed(2)}%`;
  }

  function onScroll() {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(updateProgress);
  }

  function init() {
    ensureBar();
    updateProgress();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('pjax:complete', init);

  if (document.readyState !== 'loading') {
    init();
  }
})();
