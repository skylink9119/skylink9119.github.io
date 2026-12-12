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

// Keep the original pinned order available after sorting by date.
function setupSkyFeed() {
  const list = document.querySelector('#recent-posts .recent-post-items');
  if (!list || list.parentNode.querySelector('.sky-tools')) return;
  const posts = [...list.children].filter(el => el.matches('.recent-post-item'));
  const categories = new Map(posts.map(post => [post,
    [...post.querySelectorAll('.article-meta__categories')].map(link => link.textContent.trim())
  ]));
  const tools = document.createElement('div');
  tools.className = 'sky-tools';
  tools.innerHTML = '<div role="group" aria-label="按分类筛选"></div><select aria-label="文章排序"><option>置顶优先</option><option>最新发布</option></select><span role="status"></span>';
  const group = tools.firstChild;
  const sort = tools.querySelector('select');
  let active = '全部';
  function filter() {
    let count = 0;
    categories.forEach((tags, post) => {
      post.hidden = active !== '全部' && !tags.includes(active);
      if (!post.hidden) count++;
    });
    for (const button of group.children) {
      button.setAttribute('aria-pressed', button.textContent === active);
    }
    tools.lastChild.textContent = '共 ' + count + ' 篇';
  }
  for (const label of new Set(['全部', ...[...categories.values()].flat()])) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => { active = label; filter(); };
    group.append(button);
  }
  const date = post => Date.parse(post.querySelector('time').dateTime);
  sort.onchange = () => {
    const ordered = sort.selectedIndex ? [...posts].sort((a,b) => date(b) - date(a)) : posts;
    list.append(...ordered);
  };
  list.before(tools);
  filter();
}
setupSkyFeed();
document.addEventListener('pjax:complete', setupSkyFeed);

// A short comet trail and a radial pulse, independent of the PJAX content.
(() => {
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  if (!Element.prototype.animate || document.getElementById('sky-pointer')) return;

  const layer = document.createElement('div');
  layer.id = 'sky-pointer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;contain:strict;z-index:2147483646';
  let last = null;
  let sequence = 0;

  function emit(x, y, size, dx, dy, duration, style) {
    if (layer.childElementCount >= 48) layer.firstElementChild.remove();
    const bit = document.createElement('div');
    bit.style.cssText = `position:absolute;box-sizing:border-box;left:${x-size/2}px;top:${y-size/2}px;width:${size}px;height:${size}px;${style}`;
    layer.append(bit);
    bit.animate([
      { transform: 'scale(1)', opacity: 0.95 },
      { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: 0 }
    ], { duration, easing: 'ease-out' }).onfinish = () => bit.remove();
  }

  const dot = 'border-radius:50%;background:#c4f9ff;box-shadow:0 0 2px #0888c6,0 0 6px #34c9ff';
  const star = 'background:linear-gradient(135deg,#fff,#50dfff 60%,#2991ff);clip-path:polygon(50% 0,60% 39%,100% 50%,60% 61%,50% 100%,40% 61%,0 50%,40% 39%)';
  const skip = e => e.pointerType !== 'mouse' || e.target.closest?.('input, textarea, select, [contenteditable], video, iframe');

  function trail(e) {
    if (e.buttons || skip(e)) {
      last = null;
      return;
    }
    const { clientX: x, clientY: y, timeStamp: time } = e;
    if (last && time - last.time < 120) {
      const dx = x - last.x, dy = y - last.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 9 || time - last.time < 10) return;
      // Bound the work per event and avoid drawing across pointer jumps.
      if (distance < 140) {
        const steps = Math.min(4, Math.ceil(distance / 14));
        for (let i = 0; i < steps; i++) {
          const glint = ++sequence % 6 === 0;
          emit(last.x + dx*i/steps, last.y + dy*i/steps, glint ? 11 : 4,
            Math.random()*14-7, Math.random()*18-6, glint ? 450 : 330, glint ? star : dot);
        }
      }
    }
    last = { x, y, time };
  }

  function pulse(e) {
    if (e.button !== 0 || skip(e)) return;
    last = null;
    const { clientX: x, clientY: y } = e;
    const ring = document.createElement('div');
    ring.style.cssText = `position:absolute;left:${x-32}px;top:${y-32}px;width:64px;height:64px;box-sizing:border-box;border:2px solid #69dcff;border-radius:50%;box-shadow:0 0 8px #269fee99,inset 0 0 6px #269fee66`;
    layer.append(ring);
    ring.animate([
      { transform: 'scale(.12)', opacity: 1 },
      { transform: 'scale(1)', opacity: 0 }
    ], { duration: 430, easing: 'ease-out' }).onfinish = () => ring.remove();
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const radius = i % 2 ? 35 : 52;
      emit(x, y, i % 2 ? 4 : 13, Math.cos(angle)*radius, Math.sin(angle)*radius, 510, i % 2 ? dot : star);
    }
  }

  function reset() {
    last = null;
    layer.replaceChildren();
  }

  function sync() {
    reset();
    if (enabled.matches && !document.hidden) {
      document.body.append(layer);
      document.addEventListener('pointermove', trail, { passive: true });
      document.addEventListener('pointerdown', pulse, { passive: true });
    } else {
      document.removeEventListener('pointermove', trail);
      document.removeEventListener('pointerdown', pulse);
      layer.remove();
    }
  }

  enabled.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('pjax:send', reset);
  window.addEventListener('blur', reset);
  sync();
})();
