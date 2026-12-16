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
      bar.style.transform = 'scaleX(0)';
      return;
    }

    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 100 || scrollTop <= 20) {
      bar.classList.remove('is-active');
      bar.style.transform = 'scaleX(0)';
      return;
    }

    const percent = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
    bar.classList.add('is-active');
    bar.style.transform = `scaleX(${percent / 100})`;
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
  function refreshList() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !list.animate) return;
    list.getAnimations().forEach(animation => animation.cancel());
    list.animate([{opacity:.58, transform:'translateY(7px)'}, {opacity:1, transform:'none'}],
      {duration:260, easing:'ease-out'});
  }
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
    button.onclick = () => { if (active !== label) { active = label; filter(); refreshList(); } };
    group.append(button);
  }
  const date = post => Date.parse(post.querySelector('time').dateTime);
  sort.onchange = () => {
    const ordered = sort.selectedIndex ? [...posts].sort((a,b) => date(b) - date(a)) : posts;
    list.append(...ordered);
    refreshList();
  };
  list.before(tools);
  filter();
}
setupSkyFeed();
document.addEventListener('pjax:complete', setupSkyFeed);

// Mark the current page in both menus, including the persistent mobile drawer.
function skyNavigation() {
  for (const link of document.querySelectorAll('#nav .menus_item a, #sidebar-menus .menus_item a')) {
    if (link.origin === location.origin && link.pathname === location.pathname) {
      link.setAttribute('aria-current', 'page');
    } else link.removeAttribute('aria-current');
  }
  for (const [id, name] of [['search-button', '搜索'], ['toggle-menu', '菜单']]) {
    const control = document.querySelector('#' + id + ' .site-page');
    if (!control || control.hasAttribute('role')) continue;
    control.setAttribute('aria-label', name);
    control.setAttribute('role', 'button');
    control.tabIndex = 0;
    control.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      control.click();
    });
  }
}
skyNavigation();
document.addEventListener('pjax:complete', skyNavigation);
function closeSkyDrawer() {
  if (document.querySelector('#sidebar-menus.open')) document.getElementById('menu-mask')?.click();
}
document.addEventListener('pjax:send', closeSkyDrawer);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeSkyDrawer();
});

// Content stays visible without JS. Reveal each card once, only near the viewport.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let observer;
  function start() {
    observer?.disconnect();
    if (!motion.matches || !window.IntersectionObserver) return;
    observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.style.setProperty('--sky-delay', Math.min(order++, 4) * 42 + 'ms');
        target.classList.add('sky-arrive');
      }
    });
    document.querySelectorAll('#recent-posts .recent-post-item, #aside-content .card-widget, .article-sort-item, #pagination .pagination-related, .download-card, .vps-card').forEach(el => {
      if (!el.classList.contains('sky-arrive')) observer.observe(el);
    });
  }
  start();
  motion.addEventListener('change', start);
  document.addEventListener('pjax:send', () => observer?.disconnect());
  document.addEventListener('pjax:complete', start);
})();

// Small, local SVG segments. No permanent animation loop or full-screen canvas.
(() => {
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  if (!Element.prototype.animate || document.getElementById('sky-pointer')) return;
  const layer = document.createElement('div');
  layer.id = 'sky-pointer';
  layer.setAttribute('aria-hidden', 'true');
  let last, previous, index = 0;
  const offsets = [-13, 7, -4, 16, -8, 11, 3];
  const skip = e => e.pointerType !== 'mouse' || e.target.closest?.(
    'input, textarea, select, [contenteditable], video, iframe, #article-container, pre, .search-dialog'
  );

  function sprite(x, y, markup, burst = false) {
    if (layer.childElementCount >= 14) layer.firstElementChild.remove();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '-64 -64 128 128');
    svg.style.left = x - 64 + 'px';
    svg.style.top = y - 64 + 'px';
    svg.innerHTML = markup;
    layer.append(svg);
    const frames = burst
      ? [{transform:'scale(.28) rotate(-12deg)', opacity:0}, {transform:'scale(.88)', opacity:1, offset:.3}, {transform:'scale(1.14) rotate(7deg)', opacity:0}]
      : [{opacity:0}, {opacity:1, offset:.1}, {opacity:0}];
    svg.animate(frames, {duration:burst ? 580 : 480, easing:'ease-out'}).onfinish = () => svg.remove();
  }

  function trail(e) {
    if (e.buttons || skip(e)) { last = previous = null; return; }
    const {clientX:x, clientY:y, timeStamp:t} = e;
    if (!last || t - last.t > 160 || Math.hypot(x-last.x, y-last.y) > 95) {
      previous = null;
      last = {x, y, t};
      return;
    }
    const dx = x-last.x, dy = y-last.y, d = Math.hypot(dx,dy);
    if (d < 20 || t - last.t < 22) return;
    const offset = offsets[index++ % offsets.length];
    const u = Math.round(last.x - dy*offset/d), v = Math.round(last.y + dx*offset/d);
    let links = '';
    if (previous) {
      const a = previous.x-u, b = previous.y-v;
      links = '<path d="M0 0L'+a+' '+b+'"/>';
      if (index % 3 === 0) {
        const c = Math.round(a*.5 - b*.55), f = Math.round(b*.5 + a*.55);
        links += '<path opacity=".55" d="M0 0L'+c+' '+f+' '+a+' '+b+'"/><circle cx="'+c+'" cy="'+f+'" r="1.6"/>';
      }
    }
    sprite(u, v, links + (index % 4 === 0
      ? '<path class="spark" d="M0-7 1.5-1.5 6 0 1.5 1.5 0 7-1.5 1.5-6 0-1.5-1.5Z"/>'
      : '<circle r="2.3"/>'));
    previous = {x:u, y:v};
    last = {x, y, t};
  }

  function pulse(e) {
    if (e.button !== 0 || skip(e)) return;
    last = previous = null;
    sprite(e.clientX, e.clientY,
      '<path d="M-40-10 -12-31 19-20 42 6 11 35 -23 20Z M-12-31 -23 20 19-20 11 35" opacity=".75"/>' +
      '<circle cx="-40" cy="-10" r="2"/><circle cx="19" cy="-20" r="2.5"/><circle cx="42" cy="6" r="2"/><circle cx="-23" cy="20" r="2"/>' +
      '<path class="spark" d="M-12-41 -10-33 -3-31 -10-29 -12-21 -14-29 -21-31 -14-33Z M11 27 13 33 19 35 13 37 11 43 9 37 3 35 9 33Z"/>', true);
  }

  function reset() {
    last = previous = null;
    layer.replaceChildren();
  }
  function sync() {
    reset();
    if (enabled.matches && !document.hidden) {
      document.body.append(layer);
      document.addEventListener('pointermove', trail, {passive:true});
      document.addEventListener('pointerdown', pulse, {passive:true});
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
