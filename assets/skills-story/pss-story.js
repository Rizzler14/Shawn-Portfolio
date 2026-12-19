/* ============================================================
   SKILLS PINNED SCROLL STORY  (prefix: pss)
   Vanilla JS. Remove the <script src> tag + this file to undo.
   The flight path is a winding/serpentine line through the islands;
   the plane travels along that line, climbing and diving.
   ============================================================ */
(function () {
  'use strict';

  var section = document.getElementById('skills');
  var track   = document.getElementById('pss-track');
  var stage   = document.getElementById('pss-stage');
  if (!section || !track || !stage) return;

  var media   = document.getElementById('pss-media-img');
  var draw    = document.getElementById('pss-ribbon-draw');
  var baseP   = document.getElementById('pss-ribbon-base');
  var plane   = document.getElementById('pss-plane');
  var headEl  = stage.querySelector('.pss-head');
  var meterEl = stage.querySelector('.pss-meter');
  var stops   = Array.prototype.slice.call(document.querySelectorAll('#pss-stops .pss-stop'));
  var countEl = document.getElementById('pss-count');
  var curEl   = document.getElementById('pss-current');
  var fillEl  = document.getElementById('pss-meter-fill');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine   = window.matchMedia('(hover: hover) and (pointer: fine)');
  // Static layout: reduced motion, landscape phones, narrow short tablets
  var short  = window.matchMedia('(max-height: 540px), (min-width: 768px) and (max-width: 980px) and (max-height: 900px)');

  function isStatic() { return reduce.matches || short.matches; }

  // --- islands (waypoints of the winding path, viewBox units) ---
  var VBW = 1200, VBH = 700;
  var ISLANDS = [
    { x: 90,   y: 540 },
    { x: 300,  y: 380 },
    { x: 510,  y: 560 },
    { x: 720,  y: 300 },
    { x: 930,  y: 540 },
    { x: 1140, y: 220 }
  ];
  var TITLES = ['Back-end', 'Front-end', 'Mobile', 'Database', 'DevOps & Tools', 'AI & Other'];

  var bend = { x: 0, y: 0 }, bendTo = { x: 0, y: 0 };
  var progress = 0, total = 0;
  var running = false, rafId = 0, visible = true, lastT = 0;
  var mobileTop = [];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // --- fix ancestors whose overflow would break position:sticky ---
  (function fixAncestorOverflow() {
    var n = track.parentElement;
    while (n && n !== document.documentElement) {
      var cs = getComputedStyle(n);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        if (n === document.body) {
          n.style.overflowX = 'clip';
          n.style.overflowY = 'visible';
        } else {
          n.style.overflowX = 'visible';
          n.style.overflowY = 'visible';
        }
      }
      n = n.parentElement;
    }
  })();

  // On phones the cards share one fixed panel. Place it inside the space
  // between the heading and the meter so it never overlaps either one.
  function layoutMobile() {
    mobileTop = [];
    if (isStatic() || (stage.clientWidth || 1) >= 768) return;
    var H = stage.clientHeight || 1;
    var sr = stage.getBoundingClientRect();
    var hb = headEl ? headEl.getBoundingClientRect().bottom - sr.top : H * 0.25;
    var mt = meterEl ? meterEl.getBoundingClientRect().top - sr.top : H * 0.85;
    var center = (hb + mt) / 2;
    for (var i = 0; i < stops.length; i++) {
      var card = stops[i].querySelector('.pss-stop-card');
      var ch = card ? card.offsetHeight : 96;
      var minC = hb + 12 + ch / 2;
      var maxC = mt - 12 - ch / 2;
      mobileTop[i] = (minC <= maxC) ? clamp(center, minC, maxC) : (minC + maxC) / 2;
    }
  }

  // bend the whole winding path toward the cursor (ends stay put)
  function bentPoints() {
    var n = ISLANDS.length, pts = [];
    for (var i = 0; i < n; i++) {
      var env = Math.sin(Math.PI * i / (n - 1));
      pts.push({
        x: ISLANDS[i].x + bend.x * env,
        y: ISLANDS[i].y + bend.y * env
      });
    }
    return pts;
  }

  // smooth Catmull-Rom style spline through the island points
  function buildPath(pts) {
    var d = 'M ' + pts[0].x + ' ' + pts[0].y;
    var segs = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i];
      var p1 = pts[i];
      var p2 = pts[i + 1];
      var p3 = pts[i + 2] || pts[i + 1];
      var c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
      var c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
      d += ' C ' + c1.x + ' ' + c1.y + ' ' + c2.x + ' ' + c2.y + ' ' + p2.x + ' ' + p2.y;
      segs.push({ p1: p1, c1: c1, c2: c2, p2: p2 });
    }
    return { d: d, segs: segs };
  }

  function cubicPoint(seg, t) {
    var mt = 1 - t;
    var a = mt * mt * mt, b = 3 * mt * mt * t, c = 3 * mt * t * t, d = t * t * t;
    return {
      x: a * seg.p1.x + b * seg.c1.x + c * seg.c2.x + d * seg.p2.x,
      y: a * seg.p1.y + b * seg.c1.y + c * seg.c2.y + d * seg.p2.y
    };
  }

  // arclength fraction of each island along the path (cached per frame)
  function islandFracs(segs) {
    var cum = [0], totalLen = 0;
    for (var s = 0; s < segs.length; s++) {
      var prev = cubicPoint(segs[s], 0), len = 0;
      for (var k = 1; k <= 24; k++) {
        var pt = cubicPoint(segs[s], k / 24);
        len += Math.hypot(pt.x - prev.x, pt.y - prev.y);
        prev = pt;
      }
      totalLen += len;
      cum.push(totalLen);
    }
    for (var i = 0; i < cum.length; i++) cum[i] /= (totalLen || 1);
    return cum;
  }

  function progressValue() {
    var travel = track.offsetHeight - stage.offsetHeight;
    if (travel <= 0) return 0;
    var r = track.getBoundingClientRect();
    return clamp(-r.top / travel, 0, 1);
  }

  function render() {
    var pts = bentPoints();
    var built = buildPath(pts);
    draw.setAttribute('d', built.d);
    if (baseP) baseP.setAttribute('d', built.d);
    total = draw.getTotalLength();

    var fracs = islandFracs(built.segs);
    var W = stage.clientWidth || 1, H = stage.clientHeight || 1;
    var N = pts.length;

    // plane hops island to island along the winding line
    var seg = Math.min(progress * (N - 1), N - 1);
    var i0 = Math.min(Math.floor(seg), N - 2);
    var f = seg - i0;
    var e = (1 - Math.cos(Math.PI * f)) / 2;
    var pf = fracs[i0] + (fracs[i0 + 1] - fracs[i0]) * e;

    // draw the winding ribbon up to the plane
    draw.style.strokeDasharray = total;
    draw.style.strokeDashoffset = total * (1 - pf);

    // plane rides the line; tangent makes it climb/dive with the swirl
    var l = pf * total;
    var pt = draw.getPointAtLength(l);
    var a = draw.getPointAtLength(Math.max(0, l - 2));
    var b = draw.getPointAtLength(Math.min(total, l + 2));
    var ax = a.x / VBW * W, ay = a.y / VBH * H;
    var bx = b.x / VBW * W, by = b.y / VBH * H;
    var ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
    plane.style.left = (pt.x / VBW * 100) + '%';
    plane.style.top  = (pt.y / VBH * 100) + '%';
    plane.style.transform = 'translate(-50%,-50%) rotate(' + (ang + 90).toFixed(2) + 'deg)';

    // islands sit at the waypoints
    var active = clamp(Math.round(seg), 0, N - 1);
    var halfCard = W < 768 ? 84 : 116;

    var mobile = W < 768;
    for (var i = 0; i < N; i++) {
      var ip = pts[i];

      if (mobile) {
        // phones: one fixed detail panel, centered safely between header and meter
        var on = i === active;
        stops[i].style.left = '50%';
        stops[i].style.top = (mobileTop[i] != null ? mobileTop[i] : H * 0.56) + 'px';
        stops[i].style.setProperty('--card-shift', '0px');
        stops[i].style.setProperty('--ty', '-50%');
        stops[i].style.setProperty('--s', on ? '1' : '0.9');
        stops[i].style.setProperty('--o', on ? '1' : '0');
        stops[i].classList.toggle('is-active', on);
        continue;
      }

      stops[i].style.left = (ip.x / VBW * 100) + '%';
      stops[i].style.top  = (ip.y / VBH * 100) + '%';
      stops[i].style.removeProperty('--ty');

      var cpx = ip.x / VBW * W;
      var shiftX = 0, margin = 10;
      if (cpx - halfCard < margin) shiftX = margin - (cpx - halfCard);
      else if (cpx + halfCard > W - margin) shiftX = (W - margin) - (cpx + halfCard);
      stops[i].style.setProperty('--card-shift', shiftX.toFixed(1) + 'px');

      var s, o;
      if (i === active) { s = 1.05; o = 1; }
      else if (i < active) { s = 0.97; o = 0.82; }
      else { s = 0.93; o = 0.34; }
      stops[i].style.setProperty('--s', s.toFixed(3));
      stops[i].style.setProperty('--o', o.toFixed(3));
      stops[i].classList.toggle('is-active', i === active);
    }

    // backdrop image removed — the site-wide video shows through
    if (media) {
      var zoom = 1.14 - progress * 0.14;
      var tx = (progress - 0.5) * 4;
      var ty = (progress - 0.5) * 2.5;
      media.style.transform = 'scale(' + zoom.toFixed(4) + ') translate(' + tx.toFixed(2) + '%,' + ty.toFixed(2) + '%)';
    }

    var num = active + 1;
    countEl.textContent = (num < 10 ? '0' : '') + num;
    curEl.textContent = TITLES[active];
    if (fillEl) fillEl.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
  }

  function loop(t) {
    if (!running) return;
    var dt = lastT ? Math.min(64, t - lastT) : 16;
    lastT = t;

    bend.x += (bendTo.x - bend.x) * 0.09;
    bend.y += (bendTo.y - bend.y) * 0.09;

    var target = progressValue();
    var k = 1 - Math.exp(-dt / 1000 * 8);
    progress += (target - progress) * k;
    if (Math.abs(target - progress) < 0.0005) progress = target;

    render();
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (!running && !isStatic() && !document.hidden) {
      running = true; lastT = 0;
      stage.classList.add('pss-live');
      rafId = requestAnimationFrame(loop);
    }
  }
  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    stage.classList.remove('pss-live');
  }

  // --- desktop pointer bend ---
  function onPointer(e) {
    if (!fine.matches || isStatic() || e.pointerType === 'touch') return;
    var r = stage.getBoundingClientRect();
    var nx = (e.clientX - r.left) / r.width * 2 - 1;
    var ny = (e.clientY - r.top) / r.height * 2 - 1;
    bendTo.x = clamp(nx, -1, 1) * 24;
    bendTo.y = clamp(ny, -1, 1) * 16;
  }
  function onLeave() { bendTo.x = 0; bendTo.y = 0; }

  // --- reduced-motion / static layout: everything visible, no pinning ---
  function staticRender() {
    mobileTop = [];
    if (isStatic()) {
      progress = 1;
      render();
      for (var i = 0; i < stops.length; i++) stops[i].classList.remove('is-active');
      countEl.textContent = (TITLES.length < 10 ? '0' : '') + TITLES.length;
      curEl.textContent = TITLES[TITLES.length - 1];
      if (fillEl) fillEl.style.transform = 'scaleX(1)';
      return;
    }
    layoutMobile();
    progress = progressValue();
    render();
  }

  function refresh() {
    if (isStatic()) { staticRender(); return; }
    layoutMobile();
    render();
  }

  function onModeChange() {
    if (isStatic()) {
      stop();
      staticRender();
    } else {
      staticRender();
      if (visible) start();
    }
  }

  // --- visibility / lifecycle ---
  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible && !isStatic()) start(); else stop();
  }, { threshold: 0 }).observe(track);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (visible && !isStatic()) start();
  });

  stage.addEventListener('pointermove', onPointer, { passive: true });
  stage.addEventListener('pointerleave', onLeave, { passive: true });
  window.addEventListener('resize', refresh);
  window.addEventListener('orientationchange', function () { setTimeout(refresh, 120); });

  reduce.addEventListener('change', onModeChange);
  short.addEventListener('change', onModeChange);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { refresh(); });
  }

  staticRender();
  start();
})();
