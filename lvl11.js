/* MOFIT level-11 identity layer: logo A, hand-drawn icons, locked nav motion.
   Additive and reversible: delete this file and its one <script> to go back. */
(function () {
  'use strict';

  var ICONS = {
    home: 'M8 32L32 10L56 32M14 28V54H50V28M26 54V38H38V54M44 14V24',
    train: 'M12 20V44M6 25V39M52 20V44M58 25V39M12 32H52M20 27V37M44 27V37',
    food: 'M8 30H56C56 46 46 56 32 56C18 56 8 46 8 30ZM22 22C22 17 26 17 26 12M34 22C34 17 38 17 38 12M42 22C42 18 46 18 46 14',
    habits: 'M32 8A24 24 0 1 0 56 32M22 32L30 40L50 16M50 8L56 14',
    body: 'M8 54H56M14 54V40M26 54V32M38 54V38M50 54V22M10 30L24 20L34 26L54 8M46 8H54V16',
    form: 'M32 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M32 18V38M16 26L32 22L48 26M32 38L22 56M32 38L42 56M44 44A14 14 0 0 1 36 52',
    ai: 'M30 6C32 22 38 28 56 32C38 36 32 42 30 58C28 42 22 36 6 32C22 28 28 22 30 6ZM50 8V16M46 12H54',
    flame: 'M32 58C18 58 12 46 16 34C20 24 30 20 28 6C40 14 50 26 50 40C50 50 42 58 32 58ZM32 52C26 52 24 46 27 41C30 37 34 36 34 30C38 34 40 40 39 45C38 49 36 52 32 52Z',
    play: 'M20 10C16 10 14 13 14 16V48C14 52 17 54 21 52L54 35C57 33 57 30 54 28L21 11Z',
    timer: 'M32 18A22 22 0 1 0 32.1 18ZM24 6H40M32 6V12M32 40V28M32 40L42 46M50 14L54 10'
  };

  function svg(path, w) {
    return '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">' +
      '<path d="' + path + '" stroke="currentColor" stroke-width="' + (w || 3.4) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + path + '" stroke="currentColor" stroke-width="1" stroke-opacity=".3" transform="translate(-1.2 -1.2)" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';
  }

  /* ---------- logo A in the header ---------- */
  function logo() {
    var el = document.querySelector('.top-row .logo');
    if (!el || el.getAttribute('data-l11') === '1') return;
    el.setAttribute('data-l11', '1');
    el.innerHTML = '<img class="l11-logo" src="logo-a.png" alt="MO FIT" width="264" height="88" decoding="async">';
  }

  /* ---------- nav ---------- */
  var nav = null, disc = null, idx = 0, busy = false, quiet = false, pending = null;

  function isPhone() {
    return window.matchMedia('(max-width:899px)').matches;
  }
  function buttons() {
    return nav ? Array.prototype.slice.call(nav.querySelectorAll('button')) : [];
  }
  function tabOf(b) {
    return (b && b.getAttribute('data-tab')) || '';
  }

  function paintIcons() {
    if (quiet && !nav) return;
    buttons().forEach(function (b) {
      var p = ICONS[tabOf(b)];
      if (!p || b.getAttribute('data-l11i') === '1') return;
      var span = b.querySelector('span');
      b.innerHTML = svg(p) + (span ? span.outerHTML : '');
      b.setAttribute('data-l11i', '1');
    });
  }

  function activeIndex(list) {
    for (var i = 0; i < list.length; i++) if (list[i].classList.contains('on')) return i;
    return 0;
  }

  function place(i, list) {
    var n = list.length || 1;
    nav.style.setProperty('--l11x', (((n - i - 0.5) / n) * 100).toFixed(3) + '%');
    if (disc) {
      var tb = tabOf(list[i]);
      if (disc.getAttribute('data-tab') !== tb) {
        disc.setAttribute('data-tab', tb);
        disc.innerHTML = svg(ICONS[tb] || ICONS.home, 3.4);
      }
      disc.style.left = '';
      disc.style.transform = '';
      disc.classList.remove('l11fly');
    }
  }

  function layout() {
    if (!nav) return;
    var list = buttons();
    if (document.body.classList.contains('coach-shell') || !list.length) {
      if (disc) { disc.remove(); disc = null; }
      return;
    }
    if (!disc) {
      disc = document.createElement('i');
      disc.id = 'l11disc';
      nav.appendChild(disc);
    }
    if (busy) return;
    idx = activeIndex(list);
    place(idx, list);
  }

  function slide(to, from, list) {
    var n = list.length;
    if (!disc || n < 2 || from === to) return;
    var w = nav.clientWidth, slot = w / n;
    var xf = w - (from + 0.5) * slot, xt = w - (to + 0.5) * slot;
    var oldIcon = svg(ICONS[tabOf(list[from])] || ICONS.home, 3.4);
    var newIcon = svg(ICONS[tabOf(list[to])] || ICONS.home, 3.4);
    disc.innerHTML = oldIcon;
    disc.classList.add('l11fly');
    nav.style.setProperty('--l11x', (((n - to - 0.5) / n) * 100).toFixed(3) + '%');
    disc.style.left = xf + 'px';
    var t0 = performance.now(), D = 430, swapped = false;
    busy = true;
    function ease(u) { return u <= 0 ? 0 : 1 - Math.exp(-7 * u) * Math.cos(13 * u); }
    function step(t) {
      var u = (t - t0) / D;
      if (u >= 1) {
        disc.style.left = '';
        disc.style.transform = '';
        disc.classList.remove('l11fly');
        disc.innerHTML = newIcon;
        busy = false;
        return;
      }
      var e = ease(u), e2 = ease(Math.min(1, u + 0.016));
      var x = xf + (xt - xf) * e;
      var v = Math.abs((e2 - e) * (xt - xf)) / (0.016 * D);
      var sx = 1 + Math.min(0.28, v / 1800);
      var sy = 1 - Math.min(0.14, v / 3600);
      var lift = -Math.sin(Math.min(1, u / 0.45) * Math.PI) * 8;
      disc.style.left = x + 'px';
      disc.style.transform = 'translateY(' + lift.toFixed(2) + 'px) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
      if (!swapped && u >= 0.45) { disc.innerHTML = newIcon; swapped = true; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function onNavClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!b || !nav || !nav.contains(b)) return;
    var list = buttons();
    var to = list.indexOf(b);
    if (to < 0 || document.body.classList.contains('coach-shell')) return;
    var from = idx;
    /* views.js re-renders the bar synchronously in its own handler; run after it */
    pending = { from: from, to: to };
    requestAnimationFrame(function () {
      if (!pending) return;
      var p = pending; pending = null;
      var l2 = buttons();
      if (!l2.length) return;
      idx = p.to;
      layout();
      slide(p.to, p.from, l2);
    });
  }

  /* ---------- wiring ---------- */
  function start() {
    nav = document.getElementById('nav');
    logo();
    if (nav) {
      paintIcons();
      layout();
      nav.addEventListener('click', onNavClick, true);
      var mo = new MutationObserver(function () {
        if (busy || quiet) return;
        quiet = true;
        requestAnimationFrame(function () {
          quiet = false;
          paintIcons();
          layout();
        });
      });
      mo.observe(nav, { childList: true, subtree: true });
    }
    var top = document.getElementById('top');
    if (top) new MutationObserver(logo).observe(top, { childList: true, subtree: true });
    window.addEventListener('resize', function () { idx = activeIndex(buttons()); layout(); });
    document.addEventListener('visibilitychange', function () {
      document.body.classList.toggle('l11-hidden', document.hidden);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  /* the app boots into its shell a beat after DOM ready */
  window.addEventListener('load', function () { setTimeout(function () { logo(); layout(); }, 900); });
})();
