/* ============================================================
   ABOUT HANGING ID BADGE  (prefix: ab-id)
   Vanilla JS. Remove the <script src> tag + this file to undo.
   Verlet lanyard, drag/throw with pointer capture, 3D flip on
   tap/click/keyboard, pauses off-screen, still for reduced motion.
   ============================================================ */
(function () {
  'use strict';

  var rig = document.getElementById('abIdRig');
  var badge = document.getElementById('abIdBadge');
  if (!rig || !badge) return;

  var front = badge.querySelector('.ab-id-front');
  var back = badge.querySelector('.ab-id-back');
  var photo = badge.querySelector('.ab-id-photo');
  var paths = [
    document.getElementById('abIdLanyardShadow'),
    document.getElementById('abIdLanyardStrap'),
    document.getElementById('abIdLanyardStitch')
  ].filter(Boolean);

  if (photo) photo.addEventListener('dragstart', function (e) { e.preventDefault(); });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---- tuning ------------------------------------------------------------
  var SEG = 12;           // lanyard segment length (px)
  var N = 7;              // number of segments (longer lanyard = more drag room)
  var ANCHOR_Y = 10;      // fixed anchor inside the rig (px)
  var MAX_REACH = N * SEG - 0.5;
  var MIN_REACH = N * SEG * 0.6;
  var GRAVITY = 0.42;     // px / frame^2
  var DAMP = 0.986;
  var WIND = 0.065;
  var ITER = 10;          // constraint iterations per step
  var DRAG_THRESHOLD = 6;
  var STEP = 16.6667;     // fixed physics step (ms)

  // ---- state -------------------------------------------------------------
  var W = 0, H = 0, badgeW = 0, badgeH = 0, cx = 0;
  var vpLeftLocal = 0, vpRightLocal = 0, maxAngle = 45;
  var tilt = 0, tiltVel = 0; // badge swivel angle (radians, + = leans right)
  var pts = [];
  var running = false, rafId = 0, lastT = 0, visible = true;
  var time = 0, acc = 0;
  var flipped = false;
  var drag = null;
  var suppressClickUntil = 0;
  var resizeTimer = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function maxReachY() { return H - badgeH - 2; }

  function restChain(withOffset) {
    pts = [];
    var offset = withOffset ? 7 : 0;
    for (var i = 0; i <= N; i++) {
      var k = i / N;
      var x = cx + offset * k * k;
      var y = ANCHOR_Y + SEG * N * k;
      pts.push({ x: x, y: y, px: x, py: y });
    }
  }

  function computeBounds() {
    // The rig is the badge's dedicated play area. Reserve a horizontal travel
    // lane for the pivot (so it can be dragged around) and work out the
    // largest visual tilt that still fits inside the stage at any pivot in
    // that lane. These bounds are fixed, so the solver never fights itself.
    var margin = 2;
    var half = W / 2;
    var hw = badgeW / 2;
    var travel = Math.min(40, W * 0.12);
    var allowedExt = half - margin - travel;

    // On tiny stages keep at least a small visible tilt before giving up lane.
    var minRad = 6 * Math.PI / 180;
    var minExt = hw * Math.cos(minRad) + badgeH * Math.sin(minRad);
    if (allowedExt < minExt) {
      allowedExt = Math.min(minExt, half - margin);
      travel = Math.max(0, half - margin - allowedExt);
    }

    var lo = 0, hi = 45;
    for (var i = 0; i < 24; i++) {
      var mid = (lo + hi) / 2;
      var rad = mid * Math.PI / 180;
      var ext = hw * Math.cos(rad) + badgeH * Math.sin(rad);
      if (ext <= allowedExt) lo = mid; else hi = mid;
    }
    maxAngle = clamp(lo, 0, 45);

    var maxRad = maxAngle * Math.PI / 180;
    var extMax = hw * Math.cos(maxRad) + badgeH * Math.sin(maxRad);
    vpLeftLocal = margin + extMax;
    vpRightLocal = W - margin - extMax;
    if (vpLeftLocal > vpRightLocal) { vpLeftLocal = vpRightLocal = half; }
  }

  function measure() {
    W = rig.clientWidth || 1;
    H = rig.clientHeight || 1;
    badgeW = badge.offsetWidth || 200;
    badgeH = badge.offsetHeight || 300;
    cx = W / 2;
    computeBounds();
    tilt = 0; tiltVel = 0;
    restChain(!reduce.matches);
    solve(false);
  }

  function lanyardPath() {
    var d = 'M ' + pts[0].x.toFixed(2) + ' ' + pts[0].y.toFixed(2);
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i].x + pts[i + 1].x) / 2;
      var my = (pts[i].y + pts[i + 1].y) / 2;
      d += ' Q ' + pts[i].x.toFixed(2) + ' ' + pts[i].y.toFixed(2) +
           ' ' + mx.toFixed(2) + ' ' + my.toFixed(2);
    }
    var last = pts[pts.length - 1];
    return d + ' L ' + last.x.toFixed(2) + ' ' + last.y.toFixed(2);
  }

  function render() {
    var d = lanyardPath();
    for (var p = 0; p < paths.length; p++) paths[p].setAttribute('d', d);

    var end = pts[N];
    var angle = -tilt * 180 / Math.PI; // +tilt (pivot right) -> bottom leans right
    var tx = end.x - badgeW / 2;
    var ty = end.y - 2;
    badge.style.transform =
      'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)' +
      ' rotate(' + angle.toFixed(2) + 'deg)';
  }

  var MIN_Y = ANCHOR_Y + 30;

  function clampEnd() {
    var e = pts[N];
    e.x = clamp(e.x, vpLeftLocal, vpRightLocal);
    e.y = clamp(e.y, MIN_Y, maxReachY());
  }

  // Damped swivel spring: the badge hangs from its clip and follows the
  // lanyard's lean with a little lag/overshoot instead of being rigidly
  // welded to the last chain segment.
  function updateTilt() {
    var maxRad = maxAngle * Math.PI / 180;
    if (maxRad <= 0) { tilt = 0; tiltVel = 0; return; }

    var ex = pts[N].x - cx;
    var ey = Math.max(pts[N].y - ANCHOR_Y, 1);
    var lean = Math.atan2(ex, ey);

    // tiny independent breeze wobble so a vertical lanyard still feels alive
    var breeze = (Math.sin(time * 1.7 + 0.4) * 0.6 + Math.sin(time * 0.9) * 0.4) * maxRad * 0.08;
    var target = clamp(lean * 0.42 + breeze, -maxRad, maxRad);

    tiltVel += (target - tilt) * 0.012 - tiltVel * 0.09;
    tilt += tiltVel;
    if (tilt > maxRad) { tilt = maxRad; if (tiltVel > 0) tiltVel = 0; }
    else if (tilt < -maxRad) { tilt = -maxRad; if (tiltVel < 0) tiltVel = 0; }
  }

  function solve(active) {
    pts[0].x = cx; pts[0].y = ANCHOR_Y;
    pts[0].px = cx; pts[0].py = ANCHOR_Y;

    var end = pts[N];
    for (var it = 0; it < ITER; it++) {
      if (active && drag) {
        end.x = drag.targetX;
        end.y = drag.targetY;
      }
      // Gentle bending stiffness keeps the lanyard smooth instead of
      // zig-zagging when it has a little slack.
      for (var j = 1; j < N; j++) {
        var p0 = pts[j - 1], p1 = pts[j], p2 = pts[j + 1];
        p1.x += ((p0.x + p2.x) * 0.5 - p1.x) * 0.14;
        p1.y += ((p0.y + p2.y) * 0.5 - p1.y) * 0.14;
      }
      for (var i = 1; i <= N; i++) {
        var a = pts[i - 1], b = pts[i];
        var dx = b.x - a.x, dy = b.y - a.y;
        var d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
        var diff = (d - SEG) / d;
        if (i === 1) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          var ox = dx * diff * 0.5, oy = dy * diff * 0.5;
          a.x += ox; a.y += oy;
          b.x -= ox; b.y -= oy;
        }
      }
      if (active && drag) {
        end.x = drag.targetX;
        end.y = drag.targetY;
      }
    }

    // Stage bounds are fixed and generous; clamping here only catches the
    // free pendulum at the very edge of its lane.
    clampEnd();
    pts[0].x = cx; pts[0].y = ANCHOR_Y;
  }

  function step() {
    time += STEP / 1000;

    // gentle, irregular breeze
    var wind = (Math.sin(time * 1.3) * 0.55 +
                Math.sin(time * 2.15 + 0.7) * 0.28 +
                Math.sin(time * 0.47) * 0.35) * WIND;

    for (var i = 1; i <= N; i++) {
      var p = pts[i];
      var k = i / N;
      var vx = (p.x - p.px) * DAMP;
      var vy = (p.y - p.py) * DAMP;
      p.px = p.x; p.py = p.y;
      p.x += vx + wind * k;
      p.y += vy + GRAVITY;
    }

    solve(!!(drag && drag.active));
    updateTilt();
  }

  function frame(t) {
    if (!running) return;
    var dt = lastT ? Math.min(50, t - lastT) : STEP;
    lastT = t;
    acc += dt;
    var steps = 0;
    while (acc >= STEP && steps < 4) {
      step();
      acc -= STEP;
      steps++;
    }
    if (steps === 4) acc = 0;
    render();
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduce.matches || !visible || document.hidden) return;
    running = true;
    lastT = 0;
    acc = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  // ---- drag / throw ------------------------------------------------------
  function toLocal(e) {
    var r = rig.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function updateDragTarget(p) {
    if (!drag) return;
    var rawX = p.x - drag.offsetX;
    var rawY = p.y - drag.offsetY;
    // Keep the target on the lower semicircle around the anchor and within
    // the stage lane, at a radius between MIN_REACH and MAX_REACH so the
    // lanyard always has a little slack but never crumples.
    var dx = rawX - cx;
    var dy = Math.max(0, rawY - ANCHOR_Y);
    var dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
    var r = clamp(dist, MIN_REACH, MAX_REACH);
    var lean = Math.atan2(dx, dy > 0.0001 ? dy : 0.0001);
    var lane = Math.min(cx - vpLeftLocal, vpRightLocal - cx);
    var maxLean = Math.asin(clamp(lane / r, 0, 1));
    lean = clamp(lean, -maxLean, maxLean);
    drag.targetX = cx + Math.sin(lean) * r;
    drag.targetY = clamp(ANCHOR_Y + Math.cos(lean) * r, MIN_Y, maxReachY());
  }

  function beginDrag(e, p) {
    if (!drag) return;
    drag.active = true;
    drag.pending = false;
    badge.classList.add('ab-id-dragging');
    if (badge.setPointerCapture) {
      try { badge.setPointerCapture(e.pointerId); drag.captured = true; } catch (err) {}
    }
    updateDragTarget(p);
    if (!running && !reduce.matches && visible && !document.hidden) start();
  }

  function applyThrow(d) {
    var now = performance.now();
    var s = d.samples;
    if (!s.length) return;
    var last = s[s.length - 1];
    if (now - last.t > 100) return; // held still before release
    var idx = s.length - 1;
    while (idx > 0 && last.t - s[idx - 1].t < 120) idx--;
    var first = s[idx];
    var dt = Math.max(8, last.t - first.t);
    var vx = clamp((last.x - first.x) / dt, -0.9, 0.9) * 16.667;
    var vy = clamp((last.y - first.y) / dt, -0.9, 0.9) * 16.667;

    var end = pts[N], prev = pts[N - 1];
    end.px = end.x - vx;
    end.py = end.y - vy;
    prev.px = prev.x - vx * 0.35;
    prev.py = prev.y - vy * 0.35;
    tiltVel -= clamp(vx * 0.0007, -0.02, 0.02);
  }

  function finishDrag(doThrow) {
    if (!drag) return null;
    var d = drag;
    if (doThrow && d.active && d.moved) applyThrow(d);
    try {
      if (d.captured && badge.hasPointerCapture && badge.hasPointerCapture(d.pointerId)) {
        badge.releasePointerCapture(d.pointerId);
      }
    } catch (err) {}
    drag = null;
    badge.classList.remove('ab-id-dragging');
    return d;
  }

  function cancelDrag() {
    if (!drag) return;
    finishDrag(false);
  }

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (drag) return;
    suppressClickUntil = 0;

    var p = toLocal(e);
    drag = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: p.x, startY: p.y,
      offsetX: p.x - pts[N].x,
      offsetY: p.y - pts[N].y,
      targetX: pts[N].x, targetY: pts[N].y,
      active: false,
      moved: false,
      captured: false,
      disabled: reduce.matches,
      samples: [{ x: p.x, y: p.y, t: performance.now() }]
    };

    // Mouse/pen drag starts immediately; touch waits for horizontal intent
    // so a vertical swipe stays a native page scroll (touch-action: pan-y).
    // Under reduced motion, the badge stays put; movement only suppresses the click.
    if (!drag.disabled && e.pointerType !== 'touch') beginDrag(e, p);
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    var p = toLocal(e);
    var now = performance.now();
    drag.samples.push({ x: p.x, y: p.y, t: now });
    if (drag.samples.length > 10) drag.samples.shift();

    var dx = p.x - drag.startX, dy = p.y - drag.startY;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > DRAG_THRESHOLD) drag.moved = true;

    if (drag.disabled) return;

    if (!drag.active) {
      if (drag.pointerType === 'touch' && dist > DRAG_THRESHOLD + 1 &&
          Math.abs(dx) > Math.abs(dy) * 1.2) {
        drag.moved = true;
        beginDrag(e, p);
      }
      return;
    }
    updateDragTarget(p);
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    var moved = drag.moved;
    if (drag.active && moved) applyThrow(drag);
    finishDrag(false);
    if (moved) suppressClickUntil = performance.now() + 400;
  }

  function onPointerCancel(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    finishDrag(false);
  }

  function onLostCapture(e) {
    if (e.target !== badge) return; // implicit touch capture moves from child to badge
    if (drag && e.pointerId === drag.pointerId) {
      if (badge.hasPointerCapture && badge.hasPointerCapture(e.pointerId)) return;
      drag = null;
      badge.classList.remove('ab-id-dragging');
    }
  }

  // ---- flip --------------------------------------------------------------
  function setFlipped(next) {
    flipped = !!next;
    badge.classList.toggle('ab-id-flipped', flipped);
    badge.setAttribute('aria-pressed', flipped ? 'true' : 'false');
    if (front) front.setAttribute('aria-hidden', flipped ? 'true' : 'false');
    if (back) back.setAttribute('aria-hidden', flipped ? 'false' : 'true');
  }

  function toggleFlip() { setFlipped(!flipped); }

  badge.addEventListener('click', function (e) {
    if (performance.now() < suppressClickUntil) {
      e.preventDefault();
      return;
    }
    toggleFlip();
  });

  badge.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      toggleFlip();
    }
  });

  badge.addEventListener('pointerdown', onPointerDown);
  badge.addEventListener('pointermove', onPointerMove);
  badge.addEventListener('pointerup', onPointerUp);
  badge.addEventListener('pointercancel', onPointerCancel);
  badge.addEventListener('lostpointercapture', onLostCapture);

  // ---- lifecycle ---------------------------------------------------------
  function onReduceChange() {
    cancelDrag();
    if (reduce.matches) {
      stop();
      tilt = 0; tiltVel = 0;
      restChain(false);
      solve(false);
      render();
    } else {
      tilt = 0; tiltVel = 0;
      restChain(true);
      solve(false);
      render();
      if (visible && !document.hidden) start();
    }
  }
  if (reduce.addEventListener) reduce.addEventListener('change', onReduceChange);
  else if (reduce.addListener) reduce.addListener(onReduceChange);

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      cancelDrag();
      measure();
      render();
      if (!reduce.matches && visible && !document.hidden) start();
    }, 100);
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  if (window.ResizeObserver) {
    try { new ResizeObserver(onResize).observe(rig); } catch (err) {}
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(onResize);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = !!entries[0].isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: 0 }).observe(rig);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (visible) start();
  });

  // ---- init --------------------------------------------------------------
  measure();
  setFlipped(false);
  render();
  start();
})();
