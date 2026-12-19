/* ============================================================
   PROJECTS CARD-FAN CAROUSEL  (prefix: pfc)
   Vanilla JS. Remove the <script src> tag + this file to undo.
   ============================================================ */
(function () {
  'use strict';

  var section = document.getElementById('projects');
  var track   = document.getElementById('pfc-track');
  var stage   = document.getElementById('pfc-stage');
  if (!section || !track || !stage) return;

  var deck    = document.getElementById('pfc-deck');
  var chipsEl = document.getElementById('pfc-chips');
  var dotsEl  = document.getElementById('pfc-dots');
  var curEl   = document.getElementById('pfc-cur');
  var totalEl = document.getElementById('pfc-total');
  var prevBtn = document.getElementById('pfc-prev');
  var nextBtn = document.getElementById('pfc-next');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine   = window.matchMedia('(hover: hover) and (pointer: fine)');
  var short  = window.matchMedia('(max-height: 540px)');

  function isStatic() { return reduce.matches || short.matches; }

  // ---- data (add `image: 'https://…'` to any project to use a real screenshot) ----
  var PROJECTS = [
    {
      title: 'Electronic Signature System', client: 'PAGSS', kind: 'Internal',
      emoji: '✍️', featured: true, image: '', link: '',
      note: 'Private · PAGSS Internal System',
      tags: ['Laravel 11', 'PHP 8.x', 'MySQL', 'Tailwind CSS', 'Git'],
      desc: 'Digital signature solution for airport ground handling operations at PAGSS — paperless document workflows, secure e-signature capture, and audit trail tracking.',
      accent: ['#0b3d4d', '#00D4FF']
    },
    {
      title: 'Passenger Service Flight Management', client: 'PAGSS', kind: 'Internal',
      emoji: '✈️', image: '', link: '',
      note: 'Private · PAGSS Internal System',
      tags: ['Laravel 11', 'PHP 8.x', 'MySQL', 'Tailwind CSS', 'Git'],
      desc: 'Flight management system for tracking and managing passenger ground services at PAGSS — flight schedules, service assignments, and real-time status updates.',
      accent: ['#122a66', '#4facfe']
    },
    {
      title: 'Gym Management System', client: 'Pound for Pound Fitness', kind: 'Capstone / Thesis',
      emoji: '💪', image: '', link: 'https://github.com/heavydirtysoul123',
      note: '', tags: ['PHP', 'JavaScript', 'Ajax', 'Bootstrap', 'AdminLTE'],
      desc: 'Full-stack gym management system with workout hints and nutrition plan suggestions based on user goals — member management, session tracking, recommendations.',
      accent: ['#0f5132', '#3ddc84']
    },
    {
      title: 'Task Monitoring System', client: 'Melham Construction', kind: 'OJT',
      emoji: '🏗️', image: '', link: '',
      note: 'OJT Project · Melham Construction',
      tags: ['CodeIgniter 4', 'PHP', 'MySQL', 'JavaScript'],
      desc: 'Backend enhancement of a task monitoring web application for a construction corporation, built on CodeIgniter 4 with improved data tracking workflows.',
      accent: ['#5a2a0a', '#f59e0b']
    },
    {
      title: 'Android Mobile Apps', client: 'Mad Gaming Development', kind: '',
      emoji: '📱', image: '', link: 'https://github.com/heavydirtysoul123',
      note: '', tags: ['Android Java', 'Firebase', 'Google Play', 'REST APIs'],
      desc: 'Multiple Android applications built in Java and deployed across 5 app stores — third-party APIs, in-app analytics, and Firebase backend landing pages.',
      accent: ['#4a0a4a', '#d946ef']
    }
  ];

  var clients = [];
  PROJECTS.forEach(function (p) { if (clients.indexOf(p.client) < 0) clients.push(p.client); });

  var filterName = 'All';
  var current = PROJECTS.slice();
  var cards = [];
  var active = 0, lastActive = -1;
  var progress = 0, pos = 0;
  var tilt = { x: 0, y: 0 }, tiltTo = { x: 0, y: 0 };
  var running = false, rafId = 0, visible = true, lastT = 0;
  var lastSwipe = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---- sticky-safe ancestor overflow fix ----
  (function fixOverflow() {
    var n = track.parentElement;
    while (n && n !== document.documentElement) {
      var cs = getComputedStyle(n);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        if (n === document.body) { n.style.overflowX = 'clip'; n.style.overflowY = 'visible'; }
        else { n.style.overflowX = 'visible'; n.style.overflowY = 'visible'; }
      }
      n = n.parentElement;
    }
  })();

  // ---- card markup ----
  function cardInner(p, i) {
    var num = pad(i + 1);
    var meta = esc(p.client) + (p.kind ? ' · ' + esc(p.kind) : '');
    var foot = p.link
      ? '<a class="pfc-src" href="' + esc(p.link) + '" target="_blank" rel="noopener noreferrer">Source ↗</a>'
      : (p.note ? '<span class="pfc-note">' + esc(p.note) + '</span>' : '');
    var shot = p.image
      ? '<img class="pfc-shot" src="' + esc(p.image) + '" alt="' + esc(p.title) + ' screenshot" loading="lazy" onerror="this.remove()">'
      : '';
    var badge = p.featured ? '<span class="pfc-badge">★ Featured</span>' : '';

    return '' +
      '<span class="pfc-pattern" aria-hidden="true"></span>' +
      shot +
      '<span class="pfc-shade" aria-hidden="true"></span>' +
      '<span class="pfc-num">' + num + '</span>' +
      badge +
      '<div class="pfc-cardinfo">' +
        '<h3 class="pfc-title"><span class="pfc-emoji">' + esc(p.emoji) + '</span> ' + esc(p.title) + '</h3>' +
        '<p class="pfc-meta">' + meta + '</p>' +
        foot +
      '</div>';
  }

  function rebuild() {
    deck.innerHTML = '';
    cards = [];
    current.forEach(function (p, i) {
      var el = document.createElement('article');
      el.className = 'pfc-card';
      el.setAttribute('data-i', String(i));
      el.style.setProperty('--a', p.accent[0]);
      el.style.setProperty('--b', p.accent[1]);
      el.innerHTML = cardInner(p, i);
      deck.appendChild(el);
      cards.push(el);
    });
    track.style.setProperty('--pfc-count', String(current.length));
    totalEl.textContent = pad(current.length);
    buildDots();
  }

  function buildDots() {
    dotsEl.innerHTML = '';
    current.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pfc-dot';
      b.setAttribute('aria-label', 'Go to ' + p.title);
      b.addEventListener('click', function () { goTo(i); });
      dotsEl.appendChild(b);
    });
  }

  function buildChips() {
    chipsEl.innerHTML = '';
    var list = [{ name: 'All', count: PROJECTS.length }];
    clients.forEach(function (c) {
      list.push({ name: c, count: PROJECTS.filter(function (p) { return p.client === c; }).length });
    });
    list.forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pfc-chip' + (item.name === filterName ? ' is-active' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', item.name === filterName ? 'true' : 'false');
      b.innerHTML = esc(item.name) + ' <sup>' + item.count + '</sup>';
      b.addEventListener('click', function () { setFilter(item.name); });
      chipsEl.appendChild(b);
    });
  }

  function setFilter(name) {
    filterName = name;
    current = name === 'All' ? PROJECTS.slice() : PROJECTS.filter(function (p) { return p.client === name; });

    Array.prototype.forEach.call(chipsEl.children, function (b) {
      var on = b.textContent.replace(/\s*\d+\s*$/, '').trim() === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    rebuild();
    progress = 0; pos = 0; lastActive = -1;
    updateUI(0);
    renderFan();

    if (!isStatic()) {
      requestAnimationFrame(function () {
        var top = track.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top, behavior: 'smooth' });
      });
    }
  }

  function updateUI(a) {
    active = a;
    curEl.textContent = pad(a + 1);
    totalEl.textContent = pad(current.length);

    for (var i = 0; i < dotsEl.children.length; i++) {
      var on = i === a;
      dotsEl.children[i].classList.toggle('is-active', on);
      dotsEl.children[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    for (var j = 0; j < cards.length; j++) {
      cards[j].classList.toggle('is-active', j === a);
    }
    prevBtn.disabled = a <= 0;
    nextBtn.disabled = a >= current.length - 1;
    lastActive = a;
  }

  function progressValue() {
    var travel = track.offsetHeight - stage.offsetHeight;
    if (travel <= 0) return 0;
    var r = track.getBoundingClientRect();
    return clamp(-r.top / travel, 0, 1);
  }

  function renderFan() {
    if (isStatic() || !cards.length) return;
    var stageW = stage.clientWidth || 1200;
    var cardW = cards[0].offsetWidth || 430;
    var spacing = cardW * (stageW < 768 ? 0.26 : 0.22);

    for (var i = 0; i < cards.length; i++) {
      var d = i - pos;
      var ad = Math.abs(d);
      var x = d * spacing;
      var y = Math.min(ad, 3) * 10;
      var rot = d * 6.5;
      var scale = 1.02 - Math.min(ad, 3) * 0.14;
      var op = ad > 3.3 ? 0 : 1;
      var z = 200 - Math.round(ad * 10);
      var rx = (i === active) ? tilt.y : 0;
      var ry = (i === active) ? tilt.x : 0;

      var el = cards[i];
      el.style.transform =
        'translate(-50%,-50%) translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)' +
        ' rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)' +
        ' rotateZ(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
      el.style.opacity = String(op);
      el.style.zIndex = String(z);
      el.style.filter = 'brightness(' + (1 - Math.min(ad, 2) * 0.07).toFixed(3) + ')';
      el.style.pointerEvents = op > 0.05 ? 'auto' : 'none';
    }
  }

  function loop(t) {
    if (!running) return;
    var dt = lastT ? Math.min(64, t - lastT) : 16;
    lastT = t;

    var target = progressValue();
    var k = 1 - Math.exp(-dt / 1000 * 8);
    progress += (target - progress) * k;
    if (Math.abs(target - progress) < 0.0005) progress = target;

    tilt.x += (tiltTo.x - tilt.x) * 0.12;
    tilt.y += (tiltTo.y - tilt.y) * 0.12;

    var N = current.length;
    if (N > 1) {
      var seg = Math.min(progress * (N - 1), N - 1);
      var i0 = Math.floor(seg);
      var f = seg - i0;
      pos = i0 + (1 - Math.cos(Math.PI * f)) / 2;
    } else {
      pos = 0;
    }

    var a = clamp(Math.round(pos), 0, N - 1);
    if (a !== active) updateUI(a);
    renderFan();
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (running || isStatic() || !visible || document.hidden) return;
    running = true; lastT = 0;
    rafId = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function goTo(i) {
    i = clamp(i, 0, current.length - 1);
    if (isStatic() || current.length < 2) return;
    var travel = track.offsetHeight - stage.offsetHeight;
    if (travel <= 0) return;
    var top = track.getBoundingClientRect().top + window.scrollY + (i / (current.length - 1)) * travel;
    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  // ---- pointer tilt on the center card ----
  function onMove(e) {
    if (!fine.matches || isStatic() || e.pointerType === 'touch') return;
    var r = stage.getBoundingClientRect();
    var nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    var ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    tiltTo.x = -nx * 8;
    tiltTo.y = ny * 6;
  }
  function onLeave() { tiltTo.x = 0; tiltTo.y = 0; }

  // ---- swipe (touch/pen) ----
  var sw = null;
  function onDown(e) {
    if (isStatic() || e.pointerType === 'mouse') return;
    sw = { x: e.clientX, y: e.clientY };
  }
  function onUp(e) {
    if (!sw || e.pointerType === 'mouse') { sw = null; return; }
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    sw = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      lastSwipe = Date.now();
      goTo(active + (dx < 0 ? 1 : -1));
    }
  }

  // ---- events ----
  prevBtn.addEventListener('click', function () { goTo(active - 1); });
  nextBtn.addEventListener('click', function () { goTo(active + 1); });

  deck.addEventListener('click', function (e) {
    if (Date.now() - lastSwipe < 350) return;
    if (e.target.closest && e.target.closest('a')) return;
    var card = e.target.closest && e.target.closest('.pfc-card');
    if (!card) return;
    var i = parseInt(card.getAttribute('data-i'), 10);
    if (!isNaN(i) && i !== active) goTo(i);
  });

  stage.addEventListener('pointermove', onMove, { passive: true });
  stage.addEventListener('pointerleave', onLeave, { passive: true });
  stage.addEventListener('pointerdown', onDown, { passive: true });
  stage.addEventListener('pointerup', onUp, { passive: true });
  stage.addEventListener('pointercancel', function () { sw = null; }, { passive: true });

  document.addEventListener('keydown', function (e) {
    if (!visible || isStatic()) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
  });

  // ---- visibility / lifecycle ----
  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible) start(); else stop();
  }, { threshold: 0 }).observe(track);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else if (visible) start();
  });

  function onModeChange() {
    if (isStatic()) {
      stop();
    } else {
      progress = progressValue();
      renderFan();
      if (visible) start();
    }
  }
  reduce.addEventListener('change', onModeChange);
  short.addEventListener('change', onModeChange);

  // ---- init ----
  buildChips();
  rebuild();
  updateUI(0);
  renderFan();
  start();
})();
