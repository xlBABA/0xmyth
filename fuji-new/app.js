/* Fuji San online menu: level filter (sushi only), active category, reveal on scroll, detail sheet (dishes, combos,
   and the rolls listed in the sushi boxes).
   The page is complete without this file; it only adds behaviour. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hasIO = 'IntersectionObserver' in window;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function behavior() { return reduce.matches ? 'auto' : 'smooth'; }

  /* ---------- reveal on scroll ---------- */
  var rv = $$('.rv');
  if (!hasIO || reduce.matches) {
    rv.forEach(function (e) { e.classList.add('in'); });
  } else {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    rv.forEach(function (e) { rio.observe(e); });
  }

  /* ---------- watermark only after the cover ---------- */
  var cover = $('#top');
  if (hasIO && cover) {
    new IntersectionObserver(function (es) {
      root.classList.toggle('past-cover', es[0].intersectionRatio < 0.35);
    }, { threshold: [0, 0.35, 0.6] }).observe(cover);
  } else {
    root.classList.add('past-cover');
  }

  /* ---------- active category in the sticky bar ---------- */
  var links = $$('.cats a[data-sec]');
  var bar = $('.cats-in');
  var secs = links.map(function (a) { return d.getElementById(a.dataset.sec); }).filter(Boolean);
  var current = null;
  function setActive(id) {
    if (id === current) return;
    current = id;
    links.forEach(function (a) {
      if (a.dataset.sec === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    var a = links.filter(function (l) { return l.dataset.sec === id; })[0];
    if (a && bar && bar.scrollWidth > bar.clientWidth + 2) {
      var r = a.getBoundingClientRect(), b = bar.getBoundingClientRect();
      bar.scrollBy({ left: (r.left + r.width / 2) - (b.left + b.width / 2), behavior: behavior() });
    }
  }
  if (hasIO && secs.length) {
    var vis = {};
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vis[e.target.id] = e.isIntersecting; });
      var s = secs.filter(function (x) { return vis[x.id]; })[0];
      setActive(s ? s.id : null);
    }, { rootMargin: '-28% 0px -66% 0px' });
    secs.forEach(function (s) { nio.observe(s); });
  }

  /* ---------- level filter (sushi only) ---------- */
  var grid = $('.g-sushi');
  var dishes = grid ? $$('.dish', grid) : [];
  var chips = $$('[data-filter]');
  var flt = $('.flt'), fltT = $('.flt-t');
  var sushi = $('#sushi');
  var names = {};
  $$('.lc').forEach(function (c) { names[c.dataset.filter] = c.querySelector('.lca').textContent.replace(/\s+/g, ' ').trim(); });
  var level = 'all', timer = 0;

  function show(lv) {
    var n = 0, k = 0;
    dishes.forEach(function (el) {
      var on = lv === 'all' || el.dataset.level === lv;
      el.hidden = !on;
      el.classList.remove('pop');
      el.style.animationDelay = '';
      if (on) { n++; el.classList.add('in'); }
    });
    if (flt) {
      flt.hidden = lv === 'all';
      fltT.textContent = lv === 'all' ? '' : names[lv] + ': عرض ' + n + ' من ' + dishes.length;
    }
    return n;
  }

  function applyFilter(lv, scroll) {
    level = lv;
    chips.forEach(function (c) {
      if (c.hasAttribute('aria-pressed')) c.setAttribute('aria-pressed', String(c.dataset.filter === lv));
    });
    if (scroll && sushi) {
      var top = sushi.getBoundingClientRect().top;
      if (top > window.innerHeight * 0.45 || top < -40) sushi.scrollIntoView({ behavior: behavior(), block: 'start' });
    }
    if (!grid) return;
    if (reduce.matches) { show(lv); return; }
    clearTimeout(timer);
    grid.classList.add('fading');
    timer = setTimeout(function () {
      show(lv);
      void grid.offsetWidth;
      var k = 0;
      dishes.forEach(function (el) {
        if (el.hidden) return;
        el.style.animationDelay = Math.min(k++, 9) * 35 + 'ms';
        el.classList.add('pop');
      });
      grid.classList.remove('fading');
    }, 200);
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var lv = c.dataset.filter;
      applyFilter(lv === level && lv !== 'all' ? 'all' : lv, true);
    });
  });

  /* ---------- dish detail sheet ---------- */
  var dlg = $('#sheet');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  var body = $('.sh-body', dlg), panel = $('.sh-panel', dlg), xBtn = $('.sh-x', dlg);
  var opener = null, closing = false, closeTimer = 0;

  function openSheet(card, from) {
    if (dlg.open) return;
    opener = from || card.querySelector('.open');
    var wrap = d.createElement('div');
    wrap.className = card.className.replace(/\b(rv|in|pop)\b/g, ' ').replace(/\s+/g, ' ').trim();
    wrap.setAttribute('style', card.getAttribute('style') || '');
    var pic = card.querySelector('.pic').cloneNode(true);
    var im = pic.querySelector('img');
    if (im) { im.removeAttribute('loading'); im.sizes = '(min-width: 768px) 560px, 100vw'; }
    var tx = card.querySelector('.tx').cloneNode(true);
    var h = tx.querySelector('.d-ar');
    var title = d.createElement('h2');
    title.className = h.className;
    title.id = 'sheet-title';
    title.textContent = h.textContent;
    h.parentNode.replaceChild(title, h);
    wrap.appendChild(pic);
    wrap.appendChild(tx);
    body.textContent = '';
    body.appendChild(wrap);
    panel.scrollTop = 0;
    clearTimeout(closeTimer);
    closing = false;
    dlg.showModal();
    root.classList.add('locked');
    xBtn.focus({ preventScroll: true });
    requestAnimationFrame(function () { requestAnimationFrame(function () { dlg.classList.add('on'); }); });
    try { history.pushState({ fujiSheet: 1 }, ''); } catch (e) { /* ignore */ }
  }

  function finishClose() {
    if (!dlg.open || closing) return;
    closing = true;
    panel.style.transform = '';
    dlg.classList.remove('on', 'drag');
    closeTimer = setTimeout(function () {
      dlg.close();
      closing = false;
      root.classList.remove('locked');
      if (opener) opener.focus({ preventScroll: true });
    }, reduce.matches ? 0 : 340);
  }

  function requestClose() {
    if (history.state && history.state.fujiSheet) history.back(); else finishClose();
  }

  window.addEventListener('popstate', function () { if (dlg.open) finishClose(); });
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); requestClose(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) requestClose(); });
  xBtn.addEventListener('click', requestClose);
  dlg.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = $$('button, [href], [tabindex]:not([tabindex="-1"])', dlg).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (f.indexOf(d.activeElement) < 0) { e.preventDefault(); first.focus(); }
  });

  /* swipe down to close (phones) */
  var y0 = null, dy = 0, t0 = 0;
  panel.addEventListener('touchstart', function (e) {
    if (window.innerWidth >= 768 || panel.scrollTop > 0 || e.touches.length > 1) { y0 = null; return; }
    y0 = e.touches[0].clientY; dy = 0; t0 = Date.now();
  }, { passive: true });
  panel.addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0) { dlg.classList.add('drag'); panel.style.transform = 'translateY(' + dy + 'px)'; }
  }, { passive: true });
  function endDrag() {
    if (y0 === null) return;
    var v = dy / Math.max(1, Date.now() - t0);
    y0 = null;
    dlg.classList.remove('drag');
    if (dy > 110 || (dy > 40 && v > 0.5)) requestClose(); else panel.style.transform = '';
  }
  panel.addEventListener('touchend', endDrag);
  panel.addEventListener('touchcancel', endDrag);

  d.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    /* a roll inside a sushi box opens that dish (without JS the link jumps to it) */
    var r = e.target.closest('.bx-a');
    if (r) {
      var dish = d.getElementById('d' + r.dataset.dish);
      if (dish) { e.preventDefault(); openSheet(dish, r); }
      return;
    }
    var b = e.target.closest('.open');
    if (!b || dlg.contains(b)) return;
    var card = b.closest('.dish');
    if (card) openSheet(card);
  });
})();
