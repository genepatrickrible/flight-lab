/* Lab website v2 behaviour: top bar, reveal on scroll, counters, hero cycle,
   slideshows, people popovers, publication filters, lightbox. No dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Top bar: shrink on scroll, burger menu
  var nav = $('.lab-nav');
  function onScroll() { if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 30); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var burger = $('.nav-burger'), links = $('.nav-links');
  if (burger && links) burger.addEventListener('click', function () {
    var open = links.classList.toggle('is-open'); burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // Reveal on scroll (staggered within a parent)
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, sib = el.parentNode ? $$(':scope > .reveal', el.parentNode) : [];
      var i = Math.max(0, sib.indexOf(el));
      el.style.transitionDelay = Math.min(i * 70, 420) + 'ms';
      el.classList.add('is-visible'); io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  $$('.reveal').forEach(function (el) { if (io && !reduce) io.observe(el); else el.classList.add('is-visible'); });

  // Count-up stats
  function countUp(el) {
    var to = parseInt(el.getAttribute('data-to'), 10) || 0, t0 = null, dur = 1400;
    if (reduce) { el.textContent = to; return; }
    function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  var cio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } });
  }, { threshold: 0.5 }) : null;
  $$('.stat-num').forEach(function (el) { if (cio) cio.observe(el); else countUp(el); });

  // Play videos only while visible (saves CPU, keeps pages smooth)
  var vio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target; if (v.closest('.slide') || v.closest('.hero-layer')) return;
      if (e.isIntersecting && !reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    });
  }, { threshold: 0.2 }) : null;
  $$('video').forEach(function (v) { if (vio) vio.observe(v); });

  // Home hero: cycle layers, caption chip follows
  var hero = $('.home-hero');
  if (hero) {
    var layers = $$('.hero-layer', hero), cap = $('.hc-text', hero), chip = $('.hero-caption', hero), hi = 0;
    var ms = parseInt(hero.getAttribute('data-interval'), 10) || 6500;
    function showLayer(n) {
      layers.forEach(function (l, i) {
        var on = i === n, v = $('video', l);
        l.classList.toggle('is-active', on);
        if (v) { if (on) { try { v.currentTime = 0; } catch (x) {} var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
      });
      var c = layers[n] && layers[n].getAttribute('data-caption');
      if (cap) cap.textContent = c || '';
      if (chip) { chip.style.opacity = c ? 1 : 0; var a = layers[n].getAttribute('data-area'); chip.href = 'research.html' + (a ? '#' + a : ''); }
    }
    showLayer(0);
    if (layers.length > 1 && !reduce) setInterval(function () { if (document.hidden) return; hi = (hi + 1) % layers.length; showLayer(hi); }, ms);
  }

  // Slideshows
  $$('.slideshow').forEach(function (ss) {
    var slides = $$('.slide', ss), dots = $$('.ss-dot', ss), i = 0, timer = null, visible = false, hover = false;
    var ms = parseInt(ss.getAttribute('data-interval'), 10) || 5500;
    ss.style.setProperty('--ss-ms', ms + 'ms');
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === i, v = $('video', s);
        s.classList.toggle('is-active', on);
        if (v) { if (on && visible) { try { v.currentTime = 0; } catch (x) {} var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
      });
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
      restart();
    }
    function restart() {
      clearTimeout(timer); ss.classList.remove('is-running'); void ss.offsetWidth;
      if (reduce || hover || !visible) return;
      var v = $('video', slides[i]), dur = ms;
      if (v && v.duration && isFinite(v.duration)) dur = Math.max(ms, Math.min(v.duration * 1000, 15000));
      ss.style.setProperty('--ss-ms', dur + 'ms'); ss.classList.add('is-running');
      timer = setTimeout(function () { go(i + 1); }, dur);
    }
    $('.ss-next', ss).addEventListener('click', function () { go(i + 1); });
    $('.ss-prev', ss).addEventListener('click', function () { go(i - 1); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
    ss.addEventListener('mouseenter', function () { hover = true; restart(); });
    ss.addEventListener('mouseleave', function () { hover = false; restart(); });
    var x0 = null;
    ss.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    ss.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      es.forEach(function (e) { visible = e.isIntersecting; var v = $('video', slides[i]);
        if (v) { if (visible) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); } restart(); });
    }, { threshold: 0.25 }).observe(ss);
    else { visible = true; restart(); }
  });

  // People: face popovers
  var faces = $$('.face');
  function closeAll(except) { faces.forEach(function (f) { if (f !== except) { f.classList.remove('is-open'); var b = $('.face-btn', f); if (b) b.setAttribute('aria-expanded', 'false'); } }); }
  faces.forEach(function (f) {
    var b = $('.face-btn', f);
    b.addEventListener('click', function (e) {
      e.stopPropagation(); var open = !f.classList.contains('is-open'); closeAll(f);
      f.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('.face-pop', f).addEventListener('click', function (e) { e.stopPropagation(); });
  });
  document.addEventListener('click', function () { closeAll(null); });
  if (location.hash) { var target = document.getElementById(location.hash.slice(1)); if (target && target.classList.contains('face')) setTimeout(function () { $('.face-btn', target).click(); }, 600); }

  // Publications: filter chips + search
  var tools = $('.pub-tools');
  if (tools) {
    var chips = $$('.chip', tools), input = $('input', tools), cards = $$('.pub-card'), years = $$('.year-title'), empty = $('.pub-empty');
    var kind = '';
    function apply() {
      var q = (input.value || '').toLowerCase().trim(), shown = 0;
      cards.forEach(function (c) {
        var ok = (!kind || kind.split('|').indexOf(c.getAttribute('data-kind')) >= 0) && (!q || c.getAttribute('data-text').indexOf(q) >= 0);
        c.classList.toggle('is-hidden', !ok); if (ok) shown++;
      });
      years.forEach(function (y) {
        var n = y.nextElementSibling, any = false;
        while (n && !n.classList.contains('year-title')) { if (n.classList.contains('pub-card') && !n.classList.contains('is-hidden')) any = true; n = n.nextElementSibling; }
        y.classList.toggle('is-hidden', !any);
      });
      if (empty) empty.hidden = shown > 0;
    }
    chips.forEach(function (c) { c.addEventListener('click', function () { chips.forEach(function (x) { x.classList.remove('is-active'); }); c.classList.add('is-active'); kind = c.getAttribute('data-filter'); apply(); }); });
    input.addEventListener('input', apply);
    // Deep links such as publications.html#filter=Journal or #filter=In%20preparation|Under%20review
    function fromHash() {
      var m = /^#filter=(.+)$/.exec(location.hash);
      if (!m) return;
      kind = decodeURIComponent(m[1]);
      chips.forEach(function (x) { x.classList.toggle('is-active', x.getAttribute('data-filter') === kind); });
      apply();
      tools.scrollIntoView({ block: 'start' });
    }
    fromHash();
    window.addEventListener('hashchange', fromHash);
  }

  // Lightbox for images (videos open too)
  var lb = document.createElement('div');
  lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  var close = document.createElement('button'); close.className = 'lightbox-close'; close.type = 'button'; close.setAttribute('aria-label', 'Close'); close.textContent = '×';
  var lcap = document.createElement('p'); lcap.className = 'lightbox-cap';
  lb.appendChild(close); lb.appendChild(lcap); document.body.appendChild(lb);
  var current = null;
  function openLb(el) {
    if (current) current.remove();
    if (el.tagName === 'VIDEO') { current = document.createElement('video'); current.src = (el.querySelector('source') || el).src; current.controls = true; current.muted = true; current.autoplay = true; current.loop = true; current.playsInline = true; }
    else { current = document.createElement('img'); current.src = el.currentSrc || el.src; current.alt = el.alt || ''; }
    lb.insertBefore(current, lcap);
    var fig = el.closest('figure'); var fc = fig && fig.querySelector('figcaption');
    lcap.textContent = fc ? fc.textContent : (el.alt || el.getAttribute('aria-label') || '');
    lb.classList.add('is-open'); document.body.style.overflow = 'hidden';
  }
  function closeLb() { lb.classList.remove('is-open'); document.body.style.overflow = ''; if (current) { current.remove(); current = null; } }
  $$('.zoomable').forEach(function (el) { el.addEventListener('click', function (e) { e.preventDefault(); openLb(el); }); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === close) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeLb(); closeAll(null); }
  });
})();
