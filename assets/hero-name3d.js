/* ============================================================
   HERO NAME 3D CURSOR TILT  (prefix: name3d)
   Vanilla JS. Remove the <script src> tag + this file to undo.
   ============================================================ */
(function () {
  'use strict';

  var hero = document.getElementById('hero');
  var el = hero && hero.querySelector('.name3d-inner');
  if (!hero || !el) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine   = window.matchMedia('(hover: hover) and (pointer: fine)');

  var MAX_ROT = 12;    // max tilt in degrees
  var MAX_SHIFT = 10;  // px the headline drifts toward the cursor
  var EASE = 0.12;

  var cur = { rx: 0, ry: 0, tx: 0, ty: 0 };
  var tgt = { rx: 0, ry: 0, tx: 0, ty: 0 };
  var running = false, rafId = 0, visible = true;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function onMove(e) {
    if (reduce.matches || e.pointerType === 'touch') return;
    var r = hero.getBoundingClientRect();
    var nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    var ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    tgt.ry = -nx * MAX_ROT;
    tgt.rx = ny * MAX_ROT;
    tgt.tx = nx * MAX_SHIFT;
    tgt.ty = ny * MAX_SHIFT;
  }

  function reset() { tgt.rx = tgt.ry = tgt.tx = tgt.ty = 0; }

  function apply() {
    el.style.transform =
      'translate3d(' + cur.tx.toFixed(2) + 'px,' + cur.ty.toFixed(2) + 'px,0)' +
      ' rotateX(' + cur.rx.toFixed(2) + 'deg)' +
      ' rotateY(' + cur.ry.toFixed(2) + 'deg)';
    el.style.setProperty('--name3d-shx', (-cur.ry * 0.7).toFixed(1) + 'px');
    el.style.setProperty('--name3d-shy', (cur.rx * 0.7).toFixed(1) + 'px');
  }

  function frame() {
    if (!running) return;
    cur.rx += (tgt.rx - cur.rx) * EASE;
    cur.ry += (tgt.ry - cur.ry) * EASE;
    cur.tx += (tgt.tx - cur.tx) * EASE;
    cur.ty += (tgt.ty - cur.ty) * EASE;
    apply();
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (!running && !reduce.matches && fine.matches && visible && !document.hidden) {
      running = true;
      rafId = requestAnimationFrame(frame);
    }
  }
  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  // pause when the hero is off-screen
  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible) start(); else stop();
  }, { threshold: 0 }).observe(hero);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', reset, { passive: true });

  reduce.addEventListener('change', function () {
    if (reduce.matches) {
      stop(); reset();
      cur.rx = cur.ry = cur.tx = cur.ty = 0;
      el.style.transform = 'none';
    } else {
      start();
    }
  });

  if (fine.addEventListener) {
    fine.addEventListener('change', function () {
      if (fine.matches) start();
      else { stop(); reset(); cur.rx = cur.ry = cur.tx = cur.ty = 0; el.style.transform = ''; }
    });
  }

  // touch-only phones never use the cursor tilt — skip the rAF loop entirely
  start();
})();
