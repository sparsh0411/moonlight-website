/* ==========================================================================
   MoonLight — experimental brand site
   01 · Helpers, preloader, cursor + stardust trail, starfield, nav, reveals
   ========================================================================== */
(function () {
  'use strict';

  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad2 = n => String(n).padStart(2, '0');
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
  let reduced = mqReduce.matches;

  /* ---------- Toasts ---------- */
  const toastWrap = $('#toasts');
  function toast(message, opts = {}) {
    if (!toastWrap) return;
    while (toastWrap.children.length >= 3) toastWrap.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = 'toast' + (opts.gold ? ' toast--gold' : '');
    el.innerHTML = '<span class="toast__icon"><svg width="14" height="14" aria-hidden="true"><use href="#' + (opts.icon || 'i-check') + '"/></svg></span><span>' + esc(message) + '</span>';
    toastWrap.appendChild(el);
    setTimeout(() => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 320); }, opts.duration || 2800);
  }

  /* ---------- Focus trap helper ---------- */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function trapTab(container, e) {
    if (e.key !== 'Tab') return;
    const items = $$(FOCUSABLE, container).filter(el => el.offsetParent !== null || el === document.activeElement);
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Preloader ---------- */
  const pre = $('#preloader');
  let preDone = false;
  function finishPre() {
    if (preDone || !pre) return;
    preDone = true;
    pre.classList.add('done');
    html.classList.remove('booting');
    html.classList.add('ready');
    setTimeout(() => { if (pre.parentNode) pre.remove(); }, 1150);
  }
  if (pre) {
    if (reduced) { preDone = true; pre.remove(); html.classList.add('ready'); }
    else {
      html.classList.add('booting');
      const countEl = $('#preloaderCount'), barEl = $('#preloaderBar');
      let p = 0;
      const step = () => {
        p = Math.min(100, p + 6 + Math.random() * 14);
        if (countEl) countEl.textContent = pad2(Math.floor(p));
        if (barEl) barEl.style.width = p + '%';
        if (p < 100) setTimeout(step, 60 + Math.random() * 70);
        else setTimeout(finishPre, 280);
      };
      setTimeout(step, 140);
      setTimeout(finishPre, 3400);
    }
  } else html.classList.add('ready');

  /* ==========================================================
     Cursor ring + dot + gold-dust trail canvas
     ========================================================== */
  (function cursorModule() {
    const dot = $('#cursorDot'), ring = $('#cursorRing'), canvas = $('#trailCanvas');
    const toggle = $('#trailToggle');
    if (!dot || !ring || !canvas) return;
    let trailOn = true;
    try { trailOn = localStorage.getItem('ml-trail') !== 'off'; } catch (e) {}
    if (toggle) toggle.setAttribute('aria-pressed', String(trailOn));

    const fine = mqFine.matches && !reduced;
    if (!fine) { canvas.style.display = 'none'; dot.style.display = 'none'; ring.style.display = 'none'; return; }
    html.classList.add('has-cursor');

    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function sizeCanvas() {
      W = window.innerWidth; H = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    sizeCanvas();
    window.addEventListener('resize', sizeCanvas);

    let mx = W / 2, my = H / 2, rx = mx, ry = my, lastX = mx, lastY = my;
    let hasMoved = false, hover = false, down = false;
    const parts = [];
    const COLORS = ['201,162,39', '231,204,124', '255,236,179', '255,255,255', '122,31,43'];
    const MAX = 220;

    function spawn(count, x, y, speed) {
      for (let i = 0; i < count; i++) {
        if (parts.length >= MAX) parts.shift();
        const a = Math.random() * Math.PI * 2, sp = (Math.random() * 0.8 + 0.2) * speed;
        parts.push({
          x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(a) * sp + (Math.random() - 0.5) * 0.5, vy: Math.sin(a) * sp - 0.25 + Math.random() * 0.5,
          life: 0, max: 520 + Math.random() * 620, size: 1 + Math.random() * 2.4,
          color: COLORS[(Math.random() * COLORS.length) | 0], star: Math.random() < 0.16, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.004
        });
      }
    }
    window.__mlBurst = (x, y, n) => { spawn(n || 26, x, y, 3.2); };

    window.addEventListener('pointermove', e => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mx = e.clientX; my = e.clientY; hasMoved = true;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      const dx = mx - lastX, dy = my - lastY, dist = Math.hypot(dx, dy);
      if (trailOn && dist > 1.5) {
        const n = clamp(Math.round(dist / 14), 1, 4);
        if (parts.length < MAX) spawn(n, mx - dx * 0.2, my - dy * 0.2, 0.9);
      }
      lastX = mx; lastY = my;
    }, { passive: true });

    document.addEventListener('mouseover', e => {
      const t = e.target.closest && e.target.closest('a,button,input,select,textarea,label,.p-card,[role="button"]');
      hover = !!t; ring.classList.toggle('is-hover', hover);
    });
    document.addEventListener('mousedown', () => { down = true; ring.classList.add('is-down'); });
    document.addEventListener('mouseup', () => { down = false; ring.classList.remove('is-down'); });
    document.addEventListener('mouseleave', () => { html.classList.remove('has-cursor'); });
    document.addEventListener('mouseenter', () => { if (hasMoved) html.classList.add('has-cursor'); });
    document.addEventListener('click', e => {
      const burstBtn = e.target.closest && e.target.closest('[data-burst]');
      if (burstBtn) { const r = burstBtn.getBoundingClientRect(); spawn(34, r.left + r.width / 2, r.top + r.height / 2, 3.8); }
      else if (trailOn && hasMoved) spawn(8, e.clientX, e.clientY, 2.2);
    });

    if (toggle) {
      toggle.addEventListener('click', () => {
        trailOn = !trailOn;
        toggle.setAttribute('aria-pressed', String(trailOn));
        try { localStorage.setItem('ml-trail', trailOn ? 'on' : 'off'); } catch (e) {}
        if (!trailOn) { parts.length = 0; ctx.clearRect(0, 0, W, H); }
        toast(trailOn ? 'Stardust trail on — move slowly' : 'Stardust trail paused', { icon: 'i-sparkle', duration: 2000 });
      });
    }

    let lastT = performance.now();
    function frame(t) {
      const dt = Math.min(40, t - lastT); lastT = t;
      rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
      ring.style.transform = 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0)';
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        if (p.life >= p.max) { parts.splice(i, 1); continue; }
        const k = 1 - p.life / p.max;
        p.x += p.vx * dt * 0.06; p.y += p.vy * dt * 0.06;
        p.vx *= 0.992; p.vy = p.vy * 0.992 - dt * 0.00012;
        p.rot += p.vr * dt;
        const alpha = k * k * 0.9, s = p.size * (0.5 + k * 0.7);
        const rgb = p.color;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 4.2);
        g.addColorStop(0, 'rgba(' + rgb + ',' + (alpha * 0.55).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, s * 4.2, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(' + rgb + ',' + alpha.toFixed(3) + ')';
        if (p.star) {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          const r = s * 2.1, q = s * 0.5;
          ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(q, -q, r, 0); ctx.quadraticCurveTo(q, q, 0, r); ctx.quadraticCurveTo(-q, q, -r, 0); ctx.quadraticCurveTo(-q, -q, 0, -r); ctx.fill();
          ctx.restore();
        } else { ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, 6.2832); ctx.fill(); }
      }
      ctx.globalCompositeOperation = 'source-over';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ==========================================================
     Hero starfield
     ========================================================== */
  (function starfield() {
    const canvas = $('#starfield'), hero = $('#top');
    if (!canvas || !hero) return;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.75), stars = [], shooting = null, nextShoot = 1800, raf = 0, visible = true, last = 0, t0 = performance.now();
    function resize() {
      const r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = clamp(Math.round(W * H / 11000), 40, 150);
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.25 + 0.25,
        a: Math.random() * 0.6 + 0.15, ph: Math.random() * 6.28, sp: 0.3 + Math.random() * 0.9,
        vy: 0.6 + Math.random() * 1.6, gold: Math.random() < 0.3
      }));
      draw(performance.now());
    }
    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        const tw = reduced ? 0.7 : 0.55 + 0.45 * Math.sin(t * 0.001 * s.sp + s.ph);
        ctx.beginPath();
        ctx.fillStyle = s.gold ? 'rgba(231,204,124,' + (s.a * tw).toFixed(3) + ')' : 'rgba(249,247,244,' + (s.a * tw).toFixed(3) + ')';
        ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
      if (shooting) {
        const k = (t - shooting.start) / 900;
        if (k >= 1) shooting = null;
        else {
          const p = shooting, x = p.x + p.vx * k, y = p.y + p.vy * k;
          const grad = ctx.createLinearGradient(x, y, x - p.vx * 0.16, y - p.vy * 0.16);
          grad.addColorStop(0, 'rgba(255,244,214,' + (1 - k) + ')'); grad.addColorStop(1, 'rgba(255,244,214,0)');
          ctx.strokeStyle = grad; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * 0.16, y - p.vy * 0.16); ctx.stroke();
        }
      }
    }
    function loop(t) {
      if (!visible || document.hidden) { raf = 0; return; }
      const dt = Math.min(50, t - last); last = t;
      if (!reduced) {
        for (const s of stars) { s.y -= s.vy * dt * 0.006; if (s.y < -3) { s.y = H + 3; s.x = Math.random() * W; } }
        if (!shooting && t - t0 > nextShoot) { shooting = { x: W * (0.35 + Math.random() * 0.55), y: H * (0.05 + Math.random() * 0.3), vx: -(220 + Math.random() * 160), vy: 120 + Math.random() * 80, start: t }; nextShoot = t - t0 + 5200 + Math.random() * 5200; }
      }
      draw(t);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    resize();
    window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    if (!reduced) start();
  })();

  /* ==========================================================
     Navigation, mobile menu, scroll progress, chapter dots
     ========================================================== */
  (function navModule() {
    const nav = $('#siteNav'), bar = $('#scrollBar'), menu = $('#mobileMenu'), menuToggle = $('#menuToggle'), menuClose = $('#mobileClose');
    const sections = $$('[data-section]');
    const chapters = $$('.chapter-link');
    const navLinks = $$('.nav-links a[data-nav]');
    let ticking = false, menuOpen = false, lastFocus = null;

    function onScroll() {
      ticking = false;
      const y = window.scrollY || window.pageYOffset;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (nav) nav.classList.toggle('scrolled', y > 24);
      if (bar) bar.style.transform = 'scaleX(' + clamp(y / max, 0, 1).toFixed(4) + ')';
      let active = sections.length ? sections[0].dataset.section : 'top';
      const line = y + window.innerHeight * 0.42;
      for (const s of sections) { if (s.offsetTop <= line) active = s.dataset.section; }
      // bottom of page → last section
      if (y >= max - 2 && sections.length) active = sections[sections.length - 1].dataset.section;
      chapters.forEach(c => c.classList.toggle('is-active', c.dataset.chapter === active));
      navLinks.forEach(a => {
        const on = a.getAttribute('href') === '#' + active;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    function requestScroll() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
    window.addEventListener('scroll', requestScroll, { passive: true });
    window.addEventListener('resize', requestScroll);
    onScroll();

    function openMenu() {
      if (!menu || menuOpen) return;
      lastFocus = document.activeElement; menuOpen = true;
      menu.hidden = false; menuToggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('is-locked');
      requestAnimationFrame(() => menu.classList.add('open'));
      setTimeout(() => menuClose && menuClose.focus(), 120);
    }
    function closeMenu(restore) {
      if (!menu || !menuOpen) return;
      menuOpen = false; menu.classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('is-locked');
      setTimeout(() => { if (!menuOpen) menu.hidden = true; }, 600);
      if (restore !== false && lastFocus && lastFocus.focus) lastFocus.focus();
    }
    if (menuToggle) menuToggle.addEventListener('click', openMenu);
    if (menuClose) menuClose.addEventListener('click', () => closeMenu());
    if (menu) {
      menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(false); });
      menu.addEventListener('keydown', e => {
        if (e.key === 'Escape') { closeMenu(); }
        else trapTab(menu, e);
      });
    }
    window.__mlCloseMenu = () => closeMenu(false);
  })();

  /* ==========================================================
     Scroll reveals, counters, word reveal, parallax, scroll loops
     ========================================================== */
  const revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(el => io.observe(el));
  } else revealEls.forEach(el => el.classList.add('in-view'));

  /* Counters */
  (function counters() {
    const els = $$('.count[data-count]');
    if (!els.length) return;
    function run(el) {
      const target = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || '0', 10), dur = 1500, start = performance.now();
      if (reduced) { el.textContent = target.toFixed(dec); return; }
      function tick(t) {
        const k = clamp((t - start) / dur, 0, 1), e = 1 - Math.pow(1 - k, 4);
        el.textContent = (target * e).toFixed(dec);
        if (k < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    if ('IntersectionObserver' in window && !reduced) {
      const io = new IntersectionObserver(en => en.forEach(e => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
      els.forEach(el => io.observe(el));
    } else els.forEach(run);
  })();

  /* Word reveal */
  const wordEl = $('.word-reveal');
  let wordSpans = [];
  if (wordEl) {
    const words = wordEl.textContent.trim().split(/\s+/);
    wordEl.setAttribute('aria-label', words.join(' '));
    wordEl.innerHTML = words.map(w => '<span class="w" aria-hidden="true">' + esc(w) + '</span>').join(' ');
    wordSpans = $$('.w', wordEl);
    if (reduced) wordSpans.forEach(s => s.classList.add('lit'));
  }

  /* Balance bar seg widths (lit animation) */
  const balance = $('.balance');
  if (balance && 'IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(en => en.forEach(e => { if (e.isIntersecting) { balance.classList.add('is-lit'); io.unobserve(balance); } }), { threshold: 0.4 });
    io.observe(balance);
  } else if (balance) balance.classList.add('is-lit');

  /* Parallax + word reveal + hero glow (single scroll loop) */
  const parallaxEls = $$('[data-parallax]');
  let scrollRaf = 0;
  function scrollEffects() {
    scrollRaf = 0;
    const vh = window.innerHeight;
    if (!reduced) {
      for (const el of parallaxEls) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) continue;
        const speed = parseFloat(el.dataset.parallax) || 0;
        const off = clamp((r.top + r.height / 2 - vh / 2) * speed, -90, 90);
        const img = el.querySelector('img');
        if (img) img.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0) scale(1.14)';
      }
      if (wordSpans.length) {
        const r = wordEl.getBoundingClientRect();
        const startY = vh * 0.86, endY = vh * 0.36;
        const prog = clamp((startY - r.top) / Math.max(1, (r.height + (startY - endY) * 0.5)), 0, 1);
        const lit = Math.round(prog * wordSpans.length + 0.35);
        wordSpans.forEach((s, i) => s.classList.toggle('lit', i < lit));
      }
    }
  }
  function requestScrollFx() { if (!scrollRaf) scrollRaf = requestAnimationFrame(scrollEffects); }
  window.addEventListener('scroll', requestScrollFx, { passive: true });
  window.addEventListener('resize', requestScrollFx);
  scrollEffects();

  /* Magnetic buttons */
  if (mqFine.matches && !reduced) {
    $$('[data-magnetic]').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const x = clamp((e.clientX - r.left - r.width / 2) * 0.22, -10, 10);
        const y = clamp((e.clientY - r.top - r.height / 2) * 0.3, -8, 8);
        btn.style.setProperty('--mag-x', x.toFixed(1) + 'px');
        btn.style.setProperty('--mag-y', y.toFixed(1) + 'px');
      });
      btn.addEventListener('pointerleave', () => { btn.style.setProperty('--mag-x', '0px'); btn.style.setProperty('--mag-y', '0px'); });
    });
  }

  /* Hero glow follow + stage tilt */
  (function heroLight() {
    const hero = $('#top'), glow = $('#heroGlow'), stage = $('#heroStage');
    if (!hero) return;
    if (reduced || !mqFine.matches) return;
    let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0, active = false;
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      if (glow) { glow.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); glow.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); }
      if (stage && stage.contains(e.target)) {
        const sr = stage.getBoundingClientRect();
        tx = clamp((e.clientX - sr.left - sr.width / 2) / (sr.width / 2), -1, 1);
        ty = clamp((e.clientY - sr.top - sr.height / 2) / (sr.height / 2), -1, 1);
        active = true;
        if (!raf) raf = requestAnimationFrame(tiltLoop);
      }
    });
    function tiltLoop() {
      raf = 0;
      if (!stage) return;
      if (active) {
        cx = lerp(cx, tx, 0.12); cy = lerp(cy, ty, 0.12);
        stage.style.transform = 'rotateX(' + (-cy * 3.2).toFixed(2) + 'deg) rotateY(' + (cx * 4.2).toFixed(2) + 'deg)';
        raf = requestAnimationFrame(tiltLoop);
      } else {
        stage.style.transform = '';
      }
    }
    if (stage) {
      stage.addEventListener('pointerleave', () => { tx = 0; ty = 0; active = false; if (!raf) raf = requestAnimationFrame(tiltLoop); });
    }
    hero.addEventListener('pointerleave', () => { if (glow) { glow.style.removeProperty('--gx'); glow.style.removeProperty('--gy'); } });
  })();

  /* Expose shared helpers */
  window.__ml = { $, $$, clamp, lerp, money, esc, pad2, toast, trapTab, get reduced() { return reduced; }, get fine() { return mqFine.matches; } };
})();

/* ==========================================================================
   02 · Generated jewellery artwork (SVG)
   Every product image on the site is drawn here, no raster assets needed.
   ========================================================================== */
(function () {
  'use strict';

  const METALS = {
    gold: ['#FFF3C0', '#E4BF5C', '#A67B22', '#FFEAA2'],
    rose: ['#FFE3D6', '#E0A392', '#9A5B4E', '#FFD6C6'],
    white: ['#FFFFFF', '#DCE1EB', '#979FAF', '#F5F7FB']
  };
  const GEMS = {
    diamond: ['#FFFFFF', '#D6E8FF', '#8CA6CC'],
    ruby: ['#FF9DB0', '#C41B44', '#5E0A21'],
    emerald: ['#8CE8BC', '#10905A', '#06422D'],
    sapphire: ['#9DBBFF', '#264ABF', '#111F60'],
    pearl: ['#FFFFFF', '#F3E6DE', '#CDB4AA'],
    onyx: ['#8B8594', '#2C2732', '#0B090D']
  };

  const star = (x, y, r) =>
    'M' + x + ' ' + (y - r) + 'Q' + (x + r * 0.16).toFixed(2) + ' ' + (y - r * 0.16).toFixed(2) + ' ' + (x + r) + ' ' + y +
    'Q' + (x + r * 0.16).toFixed(2) + ' ' + (y + r * 0.16).toFixed(2) + ' ' + x + ' ' + (y + r) +
    'Q' + (x - r * 0.16).toFixed(2) + ' ' + (y + r * 0.16).toFixed(2) + ' ' + (x - r) + ' ' + y +
    'Q' + (x - r * 0.16).toFixed(2) + ' ' + (y - r * 0.16).toFixed(2) + ' ' + x + ' ' + (y - r) + 'Z';

  function defs(uid, m, g) {
    return '<defs>' +
      '<linearGradient id="' + uid + 'm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + m[0] + '"/><stop offset=".28" stop-color="' + m[1] + '"/><stop offset=".56" stop-color="' + m[2] + '"/><stop offset=".8" stop-color="' + m[1] + '"/><stop offset="1" stop-color="' + m[3] + '"/></linearGradient>' +
      '<linearGradient id="' + uid + 'g" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset=".5" stop-color="' + g[1] + '"/><stop offset="1" stop-color="' + g[2] + '"/></linearGradient>' +
      '<radialGradient id="' + uid + 's" cx=".3" cy=".25" r=".72"><stop offset="0" stop-color="#fff" stop-opacity=".92"/><stop offset=".48" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + uid + 'l" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="' + g[0] + '" stop-opacity=".55"/><stop offset="1" stop-color="' + g[0] + '" stop-opacity="0"/></radialGradient>' +
      '</defs>';
  }

  const ART = {};

  /* Signet ring with engraved crescent */
  ART.signet = u => `
    <ellipse cx="120" cy="202" rx="58" ry="9" fill="#2D1218" opacity=".16"/>
    <circle cx="120" cy="142" r="52" stroke="url(#${u}m)" stroke-width="22"/>
    <circle cx="120" cy="142" r="63" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/>
    <circle cx="120" cy="142" r="41" stroke="#000" stroke-opacity=".22" stroke-width="1.2"/>
    <path d="M73 124 A 54 54 0 0 1 147 92" stroke="#fff" stroke-opacity=".6" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M167 160 A 54 54 0 0 1 93 192" stroke="#000" stroke-opacity=".2" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="120" cy="92" rx="48" ry="37" fill="url(#${u}m)" stroke="#000" stroke-opacity=".2" stroke-width="1.5"/>
    <ellipse cx="120" cy="92" rx="39" ry="29" stroke="#fff" stroke-opacity=".32" stroke-width="1.2"/>
    <path d="M124 73 A18 18 0 1 0 124 111 A13.8 13.8 0 1 1 124 73 Z" fill="#2D1218" opacity=".58"/>
    <path d="M124 73 A18 18 0 1 0 124 111" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>
    <path d="${star(168, 58, 11)}" fill="#fff" opacity=".9"/>
    <path d="${star(70, 76, 6)}" fill="#fff" opacity=".6"/>`;

  /* Solitaire ring */
  ART.solitaire = u => `
    <ellipse cx="120" cy="208" rx="54" ry="8" fill="#2D1218" opacity=".16"/>
    <circle cx="120" cy="152" r="46" stroke="url(#${u}m)" stroke-width="18"/>
    <circle cx="120" cy="152" r="55" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/>
    <circle cx="120" cy="152" r="37" stroke="#000" stroke-opacity=".22" stroke-width="1.2"/>
    <path d="M81 137 A 48 48 0 0 1 141 106" stroke="#fff" stroke-opacity=".6" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="120" cy="66" r="52" fill="url(#${u}l)"/>
    <path d="M90 106 C90 88 100 78 112 72 L128 72 C140 78 150 88 150 106 L139 116 L101 116 Z" fill="url(#${u}m)" stroke="#000" stroke-opacity=".16" stroke-width="1.4"/>
    <path d="M100 108 C108 96 132 96 140 108" stroke="#fff" stroke-opacity=".4" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="120" cy="66" r="32" fill="url(#${u}g)"/>
    <polygon points="120,34 141,46 147,66 134,89 106,89 93,66 99,46" fill="#fff" opacity=".17"/>
    <path d="M120 34 L99 46 L93 66 L106 89 L120 66 Z" fill="#fff" opacity=".16"/>
    <path d="M88 66 H152 M120 34 V98 M101 44 L139 88 M139 44 L101 88" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>
    <circle cx="120" cy="66" r="32" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>
    <circle cx="120" cy="66" r="32" fill="url(#${u}s)"/>
    <path d="M95 110 C88 94 94 78 102 68" stroke="url(#${u}m)" stroke-width="8" stroke-linecap="round"/>
    <path d="M145 110 C152 94 146 78 138 68" stroke="url(#${u}m)" stroke-width="8" stroke-linecap="round"/>
    <circle cx="102" cy="68" r="2.8" fill="#fff" opacity=".75"/><circle cx="138" cy="68" r="2.8" fill="#fff" opacity=".75"/>
    <path d="${star(180, 50, 13)}" fill="#fff" opacity=".92"/>
    <path d="${star(62, 86, 7)}" fill="#fff" opacity=".68"/>
    <path d="${star(174, 112, 5)}" fill="#fff" opacity=".55"/>`;

  /* Stacking bands with pavé */
  ART.band = u => {
    const gems = [62, 76, 90, 104, 118].map(a => {
      const rad = a * Math.PI / 180, x = 120 + 44 * Math.cos(rad), y = 138 + 44 * Math.sin(rad);
      return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.7" fill="url(#' + u + 'g)" stroke="#fff" stroke-opacity=".85" stroke-width=".9"/>';
    }).join('');
    const ring = (cx, op, sw) => '<circle cx="' + cx + '" cy="138" r="44" stroke="url(#' + u + 'm)" stroke-width="' + sw + '" opacity="' + op + '"/>' +
      '<circle cx="' + cx + '" cy="138" r="' + (44 + sw / 2) + '" stroke="#000" stroke-opacity=".18" stroke-width="1.1"/>' +
      '<circle cx="' + cx + '" cy="138" r="' + (44 - sw / 2) + '" stroke="#000" stroke-opacity=".2" stroke-width="1.1"/>';
    return '<ellipse cx="120" cy="198" rx="76" ry="10" fill="#2D1218" opacity=".15"/>' +
      ring(86, 0.94, 10.5) + ring(154, 0.94, 10.5) + ring(120, 1, 11.5) +
      '<path d="M66 122 A 46 46 0 0 1 96 98" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M100 122 A 46 46 0 0 1 130 98" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M134 122 A 46 46 0 0 1 164 98" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>' +
      gems +
      '<path d="' + star(176, 62, 11) + '" fill="#fff" opacity=".85"/><path d="' + star(58, 78, 6) + '" fill="#fff" opacity=".6"/>';
  };

  /* Eclipse pendant */
  ART.pendant = u => `
    <defs><clipPath id="${u}clip"><circle cx="120" cy="160" r="27"/></clipPath></defs>
    <ellipse cx="120" cy="214" rx="46" ry="7" fill="#2D1218" opacity=".14"/>
    <path d="M48 14 C58 66 86 92 120 110 C154 92 182 66 192 14" stroke="url(#${u}m)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 8.6" fill="none"/>
    <path d="M48 14 C58 66 86 92 120 110 C154 92 182 66 192 14" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" fill="none"/>
    <circle cx="120" cy="113" r="7.5" stroke="url(#${u}m)" stroke-width="4.5"/>
    <circle cx="120" cy="160" r="52" fill="url(#${u}l)"/>
    <circle cx="120" cy="160" r="40" fill="url(#${u}m)" stroke="#000" stroke-opacity=".18" stroke-width="1.4"/>
    <path d="M83 150 A 40 40 0 0 1 128 121" stroke="#fff" stroke-opacity=".6" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M157 170 A 40 40 0 0 1 112 199" stroke="#000" stroke-opacity=".2" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="120" cy="160" r="27" fill="url(#${u}g)"/>
    <path d="M120 133 V187 M93 160 H147" stroke="#fff" stroke-opacity=".35" stroke-width="1.1"/>
    <circle cx="134" cy="154" r="24" fill="url(#${u}m)" clip-path="url(#${u}clip)"/>
    <path d="M134 130 A24 24 0 0 1 152 172" stroke="#fff" stroke-opacity=".4" stroke-width="1.6" clip-path="url(#${u}clip)"/>
    <circle cx="120" cy="160" r="27" stroke="#fff" stroke-opacity=".5" stroke-width="1.4"/>
    <circle cx="106" cy="150" r="15" fill="url(#${u}s)" opacity=".7"/>
    <path d="${star(174, 112, 12)}" fill="#fff" opacity=".9"/>
    <path d="${star(62, 128, 6)}" fill="#fff" opacity=".65"/>
    <path d="${star(168, 196, 5)}" fill="#fff" opacity=".5"/>`;

  /* Pearl necklace */
  ART.pearl = u => `
    <ellipse cx="120" cy="206" rx="40" ry="7" fill="#2D1218" opacity=".14"/>
    <path d="M42 18 C52 88 84 116 120 132 C156 116 188 88 198 18" stroke="url(#${u}m)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 9.5" fill="none"/>
    <path d="M42 18 C52 88 84 116 120 132 C156 116 188 88 198 18" stroke="#fff" stroke-opacity=".3" stroke-width="1.1" fill="none"/>
    <circle cx="120" cy="136" r="6.5" stroke="url(#${u}m)" stroke-width="4"/>
    <circle cx="120" cy="164" r="46" fill="url(#${u}l)"/>
    <circle cx="120" cy="164" r="27" fill="url(#${u}g)"/>
    <circle cx="120" cy="164" r="27" fill="url(#${u}s)"/>
    <path d="M97 150 A 27 27 0 0 1 138 142" stroke="url(#${u}m)" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M131 187 A 27 27 0 0 0 146 172" stroke="url(#${u}m)" stroke-width="5" stroke-linecap="round"/>
    <circle cx="120" cy="164" r="27" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>
    <path d="M107 154 C107 148 111 145 116 144" stroke="#fff" stroke-opacity=".9" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${star(176, 116, 11)}" fill="#fff" opacity=".9"/>
    <path d="${star(64, 136, 6)}" fill="#fff" opacity=".62"/>`;

  /* Halo hoops */
  ART.hoops = u => {
    let gems = '';
    for (let a = 46; a <= 134; a += 22) {
      const rad = a * Math.PI / 180, x = 160 + 40 * Math.cos(rad), y = 130 + 40 * Math.sin(rad);
      gems += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.6" fill="url(#' + u + 'g)" stroke="#fff" stroke-opacity=".85" stroke-width=".9"/>';
    }
    return '<ellipse cx="120" cy="200" rx="82" ry="10" fill="#2D1218" opacity=".15"/>' +
      '<circle cx="160" cy="130" r="40" stroke="url(#' + u + 'm)" stroke-width="11.5"/>' +
      '<circle cx="160" cy="130" r="46" stroke="#000" stroke-opacity=".16" stroke-width="1.1"/><circle cx="160" cy="130" r="34" stroke="#000" stroke-opacity=".2" stroke-width="1.1"/>' +
      '<path d="M127 116 A 42 42 0 0 1 152 88" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>' +
      gems +
      '<circle cx="82" cy="130" r="40" stroke="url(#' + u + 'm)" stroke-width="11.5"/>' +
      '<circle cx="82" cy="130" r="46" stroke="#000" stroke-opacity=".16" stroke-width="1.1"/><circle cx="82" cy="130" r="34" stroke="#000" stroke-opacity=".2" stroke-width="1.1"/>' +
      '<path d="M49 116 A 42 42 0 0 1 74 88" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="82" cy="90" r="4.6" fill="url(#' + u + 'm)" stroke="#fff" stroke-opacity=".4" stroke-width="1"/>' +
      '<path d="' + star(176, 62, 11) + '" fill="#fff" opacity=".88"/><path d="' + star(56, 176, 7) + '" fill="#fff" opacity=".6"/>';
  };

  /* Nova studs */
  ART.studs = u => {
    const stud = (cx, cy, r, id) => {
      let halo = '';
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2, x = cx + (r + 11) * Math.cos(a), y = cy + (r + 11) * Math.sin(a);
        halo += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.5" fill="#fff" opacity=".92"/>';
      }
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 18) + '" fill="url(#' + u + 'l)"/>' + halo +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + u + 'g)"/>' +
        '<polygon points="' + cx + ',' + (cy - r) + ' ' + (cx + r * 0.62) + ',' + (cy - r * 0.36) + ' ' + (cx + r) + ',' + cy + ' ' + (cx + r * 0.62) + ',' + (cy + r * 0.36) + ' ' + cx + ',' + (cy + r) + ' ' + (cx - r * 0.62) + ',' + (cy + r * 0.36) + ' ' + (cx - r) + ',' + cy + ' ' + (cx - r * 0.62) + ',' + (cy - r * 0.36) + '" fill="#fff" opacity=".2"/>' +
        '<path d="M' + (cx - r) + ' ' + cy + ' H' + (cx + r) + ' M' + cx + ' ' + (cy - r) + ' V' + (cy + r) + ' M' + (cx - r * 0.7) + ' ' + (cy - r * 0.7) + ' L' + (cx + r * 0.7) + ' ' + (cy + r * 0.7) + ' M' + (cx + r * 0.7) + ' ' + (cy - r * 0.7) + ' L' + (cx - r * 0.7) + ' ' + (cy + r * 0.7) + '" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" stroke="#fff" stroke-opacity=".65" stroke-width="1.6"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + u + 's)"/>' +
        '<g fill="#fff" opacity=".85"><circle cx="' + (cx + r * 0.72) + '" cy="' + (cy - r * 0.72) + '" r="2.4"/><circle cx="' + (cx - r * 0.72) + '" cy="' + (cy + r * 0.72) + '" r="2.4"/></g>';
    };
    return '<ellipse cx="120" cy="196" rx="78" ry="10" fill="#2D1218" opacity=".15"/>' +
      stud(154, 118, 19) + stud(84, 128, 23) +
      '<path d="' + star(186, 66, 11) + '" fill="#fff" opacity=".9"/><path d="' + star(48, 86, 6) + '" fill="#fff" opacity=".6"/><path d="' + star(132, 188, 5) + '" fill="#fff" opacity=".5"/>';
  };

  /* Orbit chain bracelet */
  ART.chain = u => {
    let links = '';
    const n = 18, cx = 120, cy = 120, rx = 66, ry = 44;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
      const tang = Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)) * 180 / Math.PI;
      links += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="9.5" ry="5.6" fill="none" stroke="url(#' + u + 'm)" stroke-width="4.6" transform="rotate(' + tang.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>';
    }
    return '<ellipse cx="120" cy="204" rx="70" ry="9" fill="#2D1218" opacity=".15"/>' +
      '<ellipse cx="120" cy="120" rx="66" ry="44" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>' +
      links +
      '<circle cx="120" cy="176" r="6" stroke="url(#' + u + 'm)" stroke-width="3.6"/>' +
      '<circle cx="120" cy="176" r="27" fill="url(#' + u + 'l)"/>' +
      '<circle cx="120" cy="176" r="20" fill="url(#' + u + 'm)" stroke="#000" stroke-opacity=".16" stroke-width="1.2"/>' +
      '<path d="M120 167 A9 9 0 1 0 120 185 A6.8 6.8 0 1 1 120 167 Z" fill="#2D1218" opacity=".5"/>' +
      '<path d="M104 168 A 18 18 0 0 1 124 158" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="' + star(186, 76, 11) + '" fill="#fff" opacity=".9"/><path d="' + star(52, 142, 6) + '" fill="#fff" opacity=".6"/>';
  };

  function artFor(type, uid, opts) {
    opts = opts || {};
    const m = METALS[opts.metal || 'gold'] || METALS.gold;
    const g = GEMS[opts.gem || 'diamond'] || GEMS.diamond;
    const body = ART[type] ? ART[type](uid, m, g) : ART.solitaire(uid, m, g);
    return '<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true" focusable="false">' + defs(uid, m, g) + body + '</svg>';
  }

  /* ---------- Real photographs (the hand-drawn SVG artwork stays as automatic fallback) ---------- */
  function attr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* An <img> for pieces that carry a photo. art / metal / gem travel along as data-* attributes so a
     failed load can be swapped back to the matching SVG without losing the piece's identity. */
  function photoFor(p, uid, opts) {
    opts = opts || {};
    const alt = opts.alt != null ? opts.alt : (p.alt || p.name || '');
    const pos = opts.pos || p.imgPos || '50% 50%';
    const metal = opts.metal || p.metal || 'gold';
    const gem = opts.gem || p.gem || 'diamond';
    const size = opts.w && opts.h ? ' width="' + opts.w + '" height="' + opts.h + '"' : '';
    return '<img class="art-photo' + (opts.className ? ' ' + opts.className : '') + '" src="' + attr(p.img) + '" alt="' + attr(alt) + '"' + size +
      ' loading="' + (opts.eager ? 'eager' : 'lazy') + '" decoding="async" draggable="false" style="--img-pos:' + attr(pos) + '"' +
      ' data-fallback-art="' + attr(p.art || 'solitaire') + '" data-fallback-uid="' + attr(uid || 'p') + '"' +
      ' data-fallback-metal="' + attr(metal) + '" data-fallback-gem="' + attr(gem) + '">';
  }

  /* Photo when available, otherwise the generated SVG artwork (same contract as artFor). */
  function visualFor(p, uid, opts) {
    opts = opts || {};
    const metal = opts.metal || (p && p.metal) || 'gold';
    const gem = opts.gem || (p && p.gem) || 'diamond';
    if (p && p.img) return photoFor(p, uid, Object.assign({}, opts, { metal: metal, gem: gem }));
    return artFor((p && p.art) || 'solitaire', uid, { metal: metal, gem: gem });
  }

  /* Image error events do not bubble, so listen in the capture phase: if a photo is ever missing,
     swap the <img> for the SVG artwork — the existing CSS already styles `svg` in every slot. */
  if (typeof document !== 'undefined') {
    document.addEventListener('error', function (e) {
      const img = e.target;
      if (!img || img.tagName !== 'IMG' || !img.hasAttribute || !img.hasAttribute('data-fallback-art')) return;
      const holder = document.createElement('span');
      holder.innerHTML = artFor(img.getAttribute('data-fallback-art') || 'solitaire', img.getAttribute('data-fallback-uid') || 'fb', {
        metal: img.getAttribute('data-fallback-metal') || 'gold',
        gem: img.getAttribute('data-fallback-gem') || 'diamond'
      });
      const svg = holder.firstElementChild;
      if (svg && img.parentNode) img.parentNode.replaceChild(svg, img);
    }, true);
  }

  window.__mlArt = { artFor, visualFor, METALS, GEMS, ART };
})();

/* ==========================================================================
   03 · Products, collection grid, filters, wish list, quick view, hero orbit
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, toast, trapTab, esc, money, pad2, clamp } = window.__ml;
  const visualFor = window.__mlArt.visualFor;

  const PRODUCTS = [
    {
      id: 'selene-signet', name: 'Selene Signet', cat: 'rings', catLabel: 'Rings', price: 420,
      badge: 'Bestseller', tone: 'gold', meta: '18k recycled gold', art: 'signet', metal: 'gold',
      img: 'assets/photos/product-selene-signet.webp', imgW: 1500, imgH: 2000, imgPos: '50% 50%',
      alt: 'A chunky gold signet ring with an engraved oval face resting on textured ivory paper',
      blurb: 'A hand-carved crescent pressed into a solid, weighty signet. The kind of ring that becomes a habit.',
      desc: 'Our first sketch and still our favourite. The Selene Signet is cast solid in recycled 18k gold, then hand-engraved with the MoonLight crescent and polished twice for a soft, lived-in shine. Wear it on the index finger or let it stand alone on the pinky.',
      details: ['Solid recycled 18k gold, 7.2 g', 'Hand-engraved crescent face', 'Sizes US 4–10, free first resize', 'Ships in 3 working days']
    },
    {
      id: 'lune-solitaire', name: 'Lune Solitaire', cat: 'rings', catLabel: 'Rings', price: 1290,
      badge: 'Atelier icon', tone: 'ink', meta: '0.5ct diamond', art: 'solitaire', metal: 'gold',
      img: 'assets/photos/product-lune-solitaire.webp', imgW: 2000, imgH: 2000, imgPos: '50% 50%',
      alt: 'A yellow-gold solitaire ring with a single round brilliant diamond in four claws, centred on a pale ivory background',
      blurb: 'One brilliant-cut diamond, four hand-finished claws and nothing else in the way of its light.',
      desc: 'The Lune Solitaire is the ring we make for the big questions — and for the Tuesdays that deserve them too. Each 0.5 ct stone is chosen by hand, set under a microscope and paired with a slim recycled 18k gold band that sits flush against a wedding band.',
      details: ['0.5 ct brilliant-cut diamond (VS1, F)', 'Four hand-finished claws in recycled 18k gold', 'Traceable stone with provenance card', 'Made to order in about 11 days']
    },
    {
      id: 'vow-band', name: 'Vow Stacking Band', cat: 'rings', catLabel: 'Rings', price: 240,
      badge: 'New', tone: '', meta: '1.4 mm', art: 'band', metal: 'gold',
      img: 'assets/photos/product-vow-band.webp', imgW: 1334, imgH: 2000, imgPos: '50% 50%',
      alt: 'A rose-gold pavé diamond eternity band beside a matching diamond halo ring, arranged on deep navy velvet',
      blurb: 'A whisper of a band with five pavé diamonds — made to stack, or to fly solo.',
      desc: 'At 1.4 mm it is the thinnest thing we make, and somehow the one people reach for most. Five 1.2 mm diamonds run along the front arc in a hand-cut pavé channel. Buy one, or build a stack in yellow, rose and white gold.',
      details: ['1.4 mm comfort-fit band in recycled 18k gold', 'Five 1.2 mm pavé diamonds', 'Made to stack or wear on its own', 'Ships in 5 working days']
    },
    {
      id: 'eclipse-pendant', name: 'Eclipse Pendant', cat: 'necklaces', catLabel: 'Necklaces', price: 560,
      badge: "Editor's pick", tone: 'ink', meta: '0.08ct diamond', art: 'pendant', metal: 'gold',
      img: 'assets/photos/product-eclipse-pendant.webp', imgW: 1500, imgH: 2000, imgPos: '50% 60%',
      alt: 'A round gold disc pendant with an engraved motif on a fine gold chain, lying on pale fabric crossed by warm bands of sunlight',
      blurb: 'A gold disc slides across a single diamond like a moon crossing the sun. It catches light from every angle.',
      desc: 'Two halves, one quiet trick: a brushed 18k gold disc overlaps a single flush-set diamond, so the stone appears to wax and wane as you move. The fine cable chain is adjustable between 42 and 48 cm so it sits exactly where you want it.',
      details: ['18 mm eclipse disc in recycled 18k gold', '0.08 ct flush-set diamond', 'Adjustable 42–48 cm fine chain', 'Ships in 5 working days']
    },
    {
      id: 'pearl-orbit', name: 'Pearl Orbit', cat: 'necklaces', catLabel: 'Necklaces', price: 380,
      badge: 'Gift-ready', tone: '', meta: '9 mm pearl', art: 'pearl', metal: 'gold', gem: 'pearl',
      img: 'assets/photos/product-pearl-orbit.webp', imgW: 1333, imgH: 2000, imgPos: '50% 88%',
      alt: 'A single freshwater pearl cradled inside a polished gold oval pendant on a fine gold chain, against a soft pale-blue background',
      blurb: 'A single hand-knotted freshwater pearl, cradled by a gold crescent as if it had just been caught.',
      desc: 'Every pearl is chosen for its soft, rosy lustre and knotted by hand, then capped with two crescent slivers of recycled 18k gold. It reads as classic from across the room and quietly unexpected up close.',
      details: ['9 mm freshwater pearl, hand-knotted', 'Gold crescent cap and fine cable chain', 'Adjustable 41–46 cm length', 'Ships in 3 working days']
    },
    {
      id: 'halo-hoops', name: 'Halo Hoops', cat: 'earrings', catLabel: 'Earrings', price: 310,
      badge: 'Everyday hero', tone: '', meta: '22 mm', art: 'hoops', metal: 'gold',
      img: 'assets/photos/product-halo-hoops.webp', imgW: 1333, imgH: 2000, imgPos: '50% 42%',
      alt: 'A pair of gold hoop earrings with a twisted rope texture, lying side by side on a warm taupe stone surface',
      blurb: 'The gold hoop, re-lit: a pavé halo of eight tiny diamonds along the bottom arc.',
      desc: 'A 22 mm hoop in recycled 18k gold, set along its lower curve with eight lab-grown diamonds. Light enough for all-day wear, with a hinged click clasp that closes with a satisfying snap. Sold as a pair.',
      details: ['22 mm hoops in recycled 18k gold', 'Pavé halo of eight lab-grown diamonds', 'Secure hinged click clasp', 'Sold as a pair · ships in 5 working days']
    },
    {
      id: 'nova-studs', name: 'Nova Studs', cat: 'earrings', catLabel: 'Earrings', price: 190,
      badge: 'Under $200', tone: 'gold', meta: '4 mm', art: 'studs', metal: 'gold',
      img: 'assets/photos/product-nova-studs.webp', imgW: 2000, imgH: 1605, imgPos: '50% 50%',
      alt: 'Two round diamond stud earrings in gold settings with embossed gold halo discs behind them, resting on black satin',
      blurb: 'Two small, very bright diamonds with a delicate halo of gold beads. Your new default.',
      desc: 'The pair you never take out. Each Nova Stud holds a 4 mm brilliant-cut diamond in six claws, ringed by a fine halo of gold beads that makes it read twice its size. Screw-back posts keep them comfortable and secure.',
      details: ['4 mm brilliant-cut diamonds (pair)', 'Six-claw settings in recycled 18k gold', 'Screw-back posts for all-day comfort', 'Ships in 3 working days']
    },
    {
      id: 'orbit-chain', name: 'Orbit Chain', cat: 'bracelets', catLabel: 'Bracelets', price: 490,
      badge: 'Small batch', tone: '', meta: '17 cm', art: 'chain', metal: 'gold',
      img: 'assets/photos/product-orbit-chain.webp', imgW: 1333, imgH: 2000, imgPos: '50% 42%',
      alt: 'A gold bracelet of closely linked oval segments with a clasp and extender chain, arranged in a loop on dark navy fabric',
      blurb: 'Hand-linked oval links with a small crescent charm that carries a flush-set diamond.',
      desc: 'Eighteen oval links, each soldered closed by hand, form a fluid chain that sits flat on the wrist. A small crescent charm hangs at the clasp, set with one flush diamond so there is a sparkle even when you are typing.',
      details: ['17 cm link bracelet in recycled 18k gold', 'Crescent charm with flush-set diamond', 'Extra sizing links included in the box', 'Ships in 5 working days']
    }
  ];
  const byId = id => PRODUCTS.find(p => p.id === id);
  window.__mlProducts = { PRODUCTS, byId };

  /* ---------- Collection render ---------- */
  const grid = $('#collectionGrid');
  const countEl = $('#collectionCount');
  let currentFilter = 'all';
  let wish = [];
  try { wish = JSON.parse(localStorage.getItem('ml-wish') || '[]') || []; } catch (e) { wish = []; }
  const saveWish = () => { try { localStorage.setItem('ml-wish', JSON.stringify(wish)); } catch (e) {} };

  function cardHTML(p, i) {
    const saved = wish.includes(p.id);
    return '<article class="p-card" data-id="' + p.id + '" data-cat="' + p.cat + '" style="--i:' + i + '" aria-labelledby="pname-' + p.id + '">' +
      '<div class="p-card__art">' +
        (p.badge ? '<span class="p-card__badge' + (p.tone ? ' p-card__badge--' + p.tone : '') + '">' + esc(p.badge) + '</span>' : '') +
        '<button class="p-card__wish" type="button" data-wish="' + p.id + '" aria-pressed="' + saved + '" aria-label="' + (saved ? 'Remove ' : 'Save ') + esc(p.name) + (saved ? ' from' : ' to') + ' your wish list">' +
          '<svg width="19" height="19" aria-hidden="true"><use href="#' + (saved ? 'i-heart-fill' : 'i-heart') + '"/></svg></button>' +
        visualFor(p, 'c-' + p.id, { alt: p.alt, w: p.imgW, h: p.imgH }) +
      '</div>' +
      '<div class="p-card__body">' +
        '<p class="p-card__meta"><span>' + esc(p.catLabel) + '</span><span>' + esc(p.meta) + '</span></p>' +
        '<h3 class="p-card__name" id="pname-' + p.id + '">' + esc(p.name) + '</h3>' +
        '<p class="p-card__desc">' + esc(p.blurb) + '</p>' +
        '<div class="p-card__foot">' +
          '<span class="p-card__price">' + money(p.price) + '</span>' +
          '<button class="p-card__open" type="button" data-quick="' + p.id + '">Quick view <svg width="15" height="15" aria-hidden="true"><use href="#i-arrow-ne"/></svg></button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  if (grid) {
    grid.innerHTML = PRODUCTS.map(cardHTML).join('');
    const cards = $$('.p-card', grid);

    function applyFilter(cat, animate) {
      currentFilter = cat;
      $$('.filter-btn').forEach(b => {
        const on = b.dataset.filter === cat;
        b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
      });
      let visible = 0;
      cards.forEach(card => {
        const show = cat === 'all' || card.dataset.cat === cat;
        card.classList.toggle('is-hidden', !show);
        card.classList.remove('is-entering');
        if (show) {
          if (animate !== false && !window.__ml.reduced) {
            void card.offsetWidth;
            card.style.setProperty('--i', visible);
            card.classList.add('is-entering');
          }
          visible++;
        }
      });
      if (countEl) countEl.textContent = 'Showing ' + visible + ' of ' + PRODUCTS.length + ' pieces';
    }
    window.__mlApplyFilter = applyFilter;

    $$('.filter-btn').forEach(btn => btn.addEventListener('click', () => applyFilter(btn.dataset.filter)));

    /* Jump links (hero chip, footer etc.) */
    document.addEventListener('click', e => {
      const jump = e.target.closest && e.target.closest('[data-jump-cat]');
      if (!jump) return;
      applyFilter(jump.dataset.jumpCat);
      if (window.__mlCloseMenu) window.__mlCloseMenu();
    });

    function toggleWish(id, btn) {
      const on = wish.includes(id);
      if (on) wish = wish.filter(w => w !== id); else wish.push(id);
      saveWish();
      const now = !on, p = byId(id);
      $$('[data-wish="' + id + '"]').forEach(b => {
        b.setAttribute('aria-pressed', String(now));
        b.setAttribute('aria-label', (now ? 'Remove ' : 'Save ') + p.name + (now ? ' from' : ' to') + ' your wish list');
        const use = b.querySelector('use'); if (use) use.setAttribute('href', now ? '#i-heart-fill' : '#i-heart');
      });
      toast(now ? p.name + ' saved to your wish list' : p.name + ' removed from your wish list', { icon: 'i-heart-fill', gold: now, duration: 2200 });
    }
    window.__mlToggleWish = toggleWish;

    grid.addEventListener('click', e => {
      const wishBtn = e.target.closest('[data-wish]');
      if (wishBtn) { toggleWish(wishBtn.dataset.wish, wishBtn); return; }
      const card = e.target.closest('.p-card');
      if (card) openQuick(card.dataset.id);
    });

    /* 3D tilt + glare */
    grid.addEventListener('pointermove', e => {
      if (!window.__ml.fine || window.__ml.reduced) return;
      const card = e.target.closest('.p-card'); if (!card) return;
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.classList.add('is-tilting');
      card.style.transform = 'perspective(950px) rotateX(' + ((0.5 - y) * 5.5).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 7).toFixed(2) + 'deg) translateY(-4px)';
      card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    });
    grid.addEventListener('pointerout', e => {
      const card = e.target.closest('.p-card'); if (!card) return;
      if (e.relatedTarget && card.contains(e.relatedTarget)) return;
      card.classList.remove('is-tilting'); card.style.transform = '';
    });

    applyFilter('all', false);
    /* stagger the first entrance once the grid is in view */
    cards.forEach((c, i) => { c.style.setProperty('--i', i); if (!window.__ml.reduced) c.classList.add('is-entering'); });
  }

  /* ---------- Quick view modal ---------- */
  const modal = $('#productModal');
  let qvId = null, qvQty = 1, qvLastFocus = null;
  const qvQtyEl = $('#qvQty'), qvMinus = $('#qvMinus'), qvPlus = $('#qvPlus');

  function renderQty() {
    if (qvQtyEl) qvQtyEl.textContent = qvQty;
    if (qvMinus) qvMinus.disabled = qvQty <= 1;
    if (qvPlus) qvPlus.disabled = qvQty >= 9;
  }
  function openQuick(id) {
    const p = byId(id); if (!p || !modal) return;
    qvId = id; qvQty = 1; qvLastFocus = document.activeElement;
    const qvArt = $('#qvArt');
    if (qvArt) {
      qvArt.classList.toggle('has-photo', !!p.img);
      qvArt.innerHTML = visualFor(p, 'qv-' + p.id, { alt: p.alt, w: p.imgW, h: p.imgH, eager: true });
    }
    $('#qvCat').textContent = p.catLabel + ' · ' + p.badge;
    $('#qvName').textContent = p.name;
    $('#qvPrice').textContent = money(p.price);
    $('#qvDesc').textContent = p.desc;
    $('#qvDetails').innerHTML = p.details.map(d => '<li><svg width="14" height="14" aria-hidden="true"><use href="#i-check"/></svg><span>' + esc(d) + '</span></li>').join('');
    renderQty();
    modal.hidden = false;
    document.body.classList.add('is-locked');
    if (window.__mlCloseMenu) window.__mlCloseMenu();
    const closeBtn = $('#qvClose'); if (closeBtn) setTimeout(() => closeBtn.focus(), 60);
  }
  function closeQuick() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('is-locked');
    if (qvLastFocus && qvLastFocus.focus) qvLastFocus.focus();
  }
  if (modal) {
    const dialog = $('.modal__dialog', modal);
    modal.addEventListener('click', e => {
      if (e.target.closest('[data-close-modal]') || e.target.closest('#qvClose')) closeQuick();
      if (e.target.closest('#qvMinus')) { qvQty = Math.max(1, qvQty - 1); renderQty(); }
      if (e.target.closest('#qvPlus')) { qvQty = Math.min(9, qvQty + 1); renderQty(); }
      if (e.target.closest('#qvAdd')) {
        const p = byId(qvId); if (!p) return;
        if (window.__mlBox) window.__mlBox.addProduct(p.id, qvQty);
        const r = e.target.closest('#qvAdd').getBoundingClientRect();
        if (window.__mlBurst) window.__mlBurst(r.left + r.width / 2, r.top + r.height / 2, 22);
        closeQuick();
        if (window.__mlBox && window.__mlBox.open) setTimeout(() => window.__mlBox.open(), 180);
      }
    });
    modal.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeQuick(); }
      else trapTab(dialog, e);
    });
  }
  window.__mlOpenQuick = openQuick;

  /* ---------- Hero orbit ---------- */
  (function heroOrbit() {
    const orbit = $('#orbit'), stage = $('#heroStage');
    if (!orbit || !stage) return;
    const ids = ['lune-solitaire', 'eclipse-pendant', 'halo-hoops'];
    const items = ids.map(id => {
      const p = byId(id);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'orbit-item'; b.dataset.id = id;
      b.setAttribute('aria-label', 'Preview ' + p.name + ', ' + money(p.price));
      b.innerHTML = visualFor(p, 'o-' + p.id, { alt: '', w: p.imgW, h: p.imgH, eager: true });
      orbit.appendChild(b);
      return b;
    });
    const chip = $('#pieceChip'), chipName = $('#pieceName'), chipMeta = $('#pieceMeta'), chipLink = $('#pieceLink');
    let active = 0, userLock = 0, hovered = false, theta = -Math.PI / 2, lastAuto = performance.now();

    function setActive(i, fromUser) {
      active = i;
      const p = byId(ids[i]);
      items.forEach((el, k) => el.classList.toggle('is-active', k === i));
      if (chip) { chip.classList.remove('is-swapping'); void chip.offsetWidth; chip.classList.add('is-swapping'); }
      if (chipName) chipName.textContent = p.name;
      if (chipMeta) chipMeta.textContent = p.meta + ' · from ' + money(p.price);
      if (chipLink) { chipLink.dataset.jumpCat = p.cat; chipLink.setAttribute('aria-label', 'See ' + p.name + ' in The Edit'); }
      if (fromUser) userLock = performance.now() + 9000;
    }
    function place() {
      const W = stage.clientWidth || 600;
      const R = W * 0.425, RY = R * 0.93;
      items.forEach((el, i) => {
        const a = theta + i * (Math.PI * 2 / 3);
        const x = Math.cos(a) * R, y = Math.sin(a) * RY;
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
        const depth = (Math.sin(a) + 1) / 2;
        el.style.zIndex = String(2 + Math.round(depth * 4));
      });
    }
    items.forEach((el, i) => {
      el.addEventListener('click', () => { setActive(i, true); const r = el.getBoundingClientRect(); if (window.__mlBurst) window.__mlBurst(r.left + r.width / 2, r.top + r.height / 2, 14); });
      el.addEventListener('pointerenter', () => { hovered = true; });
      el.addEventListener('pointerleave', () => { hovered = false; });
      el.addEventListener('focus', () => { hovered = true; setActive(i, true); });
      el.addEventListener('blur', () => { hovered = false; });
    });
    setActive(0, false);
    place();
    window.addEventListener('resize', place);
    if (window.__ml.reduced) return;
    let last = performance.now();
    function tick(t) {
      const dt = Math.min(48, t - last); last = t;
      const paused = hovered || (modal && !modal.hidden) || document.body.classList.contains('is-locked');
      if (!paused) {
        theta += dt * 0.00017;
        place();
        if (t - lastAuto > 4600 && t > userLock) { lastAuto = t; setActive((active + 1) % items.length, false); }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();
})();

/* ==========================================================================
   04 · The Atelier — live ring configurator
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, money, toast, clamp } = window.__ml;
  const preview = $('#configPreview');
  if (!preview) return;

  const METALS = {
    yellow: { name: 'Yellow Gold', delta: 0, vars: ['#FBEAAD', '#E3BE5B', '#B4882A', '#FFF3C4'] },
    rose: { name: 'Rose Gold', delta: 0, vars: ['#FBD8CE', '#D79A89', '#93594F', '#FFE6DC'] },
    white: { name: 'White Gold', delta: 30, vars: ['#FFFFFF', '#D9DEE8', '#8F97A8', '#F7F9FC'] },
    platinum: { name: 'Platinum', delta: 120, vars: ['#F4F6FA', '#B9C0CC', '#6E7685', '#FFFFFF'] }
  };
  const CUTS = { round: 'Round', oval: 'Oval', emerald: 'Emerald', pear: 'Pear' };
  const CUT_PHRASE = { round: 'a round-cut', oval: 'an oval-cut', emerald: 'an emerald-cut', pear: 'a pear-cut' };
  const GEMS = {
    diamond: { name: 'Diamond', delta: 0, vars: ['#FFFFFF', '#D6E8FF', '#8CA6CC', '#F4FAFF'] },
    ruby: { name: 'Ruby', delta: 90, vars: ['#FF9BB0', '#C41B44', '#630B23', '#FFD3DC'] },
    emerald: { name: 'Emerald', delta: 110, vars: ['#8CE8BC', '#10905A', '#06422D', '#C9F5DF'] },
    sapphire: { name: 'Sapphire', delta: 100, vars: ['#9DBBFF', '#264ABF', '#111F60', '#D3E0FF'] },
    onyx: { name: 'Onyx', delta: 40, vars: ['#8B8594', '#2C2732', '#0B090D', '#B9B3C2'] }
  };
  const BASE = 690, ENGRAVE = 25, ENGRAVE_MAX = 16;

  const state = { metal: 'yellow', cut: 'round', gem: 'diamond', engraving: '', size: 6.5 };
  const els = {
    shapes: $$('.cut-shape', preview), ringDesc: $('#ringDesc'),
    metalNote: $('#metalNote'), engraveNote: $('#engraveNote'),
    summary: $('#configSummary'), breakdown: $('#configBreakdown'), price: $('#configPrice'),
    engraveInput: $('#engraveInput'), engraveCount: $('#engraveCount'),
    sizeRange: $('#sizeRange'), sizeOut: $('#sizeOut'), sizeHelp: $('#sizeHelp'), sizeMarker: $('#sizeMarker')
  };

  function fmtSize(s) { return 'US ' + (s % 1 === 0 ? String(s) : s.toFixed(1)); }
  function circumference(s) { return (Math.PI * (11.63 + 0.8128 * s)).toFixed(1); }

  function bump(el, cls) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }

  function compute() {
    const m = METALS[state.metal], g = GEMS[state.gem];
    const engraving = state.engraving.trim();
    const total = BASE + m.delta + g.delta + (engraving ? ENGRAVE : 0);
    return { m, g, engraving, total };
  }

  function render(animate) {
    const { m, g, engraving, total } = compute();
    m.vars.forEach((c, i) => preview.style.setProperty('--metal-' + (i + 1), c));
    g.vars.forEach((c, i) => preview.style.setProperty('--gem-' + (i + 1), c));
    els.shapes.forEach(shape => { shape.hidden = shape.dataset.cut !== state.cut; });

    const sum = m.name + ' · ' + state.cut[0].toUpperCase() + state.cut.slice(1) + ' ' + g.name + ' · ' + fmtSize(state.size);
    if (els.metalNote) els.metalNote.textContent = m.name;
    if (els.engraveNote) els.engraveNote.textContent = engraving ? '“' + engraving + '” in fine script' : 'No engraving — clean and classic.';
    if (els.summary) els.summary.textContent = engraving ? sum + ' · “' + engraving + '”' : sum;
    if (els.ringDesc) els.ringDesc.textContent = 'A ' + m.name.toLowerCase() + ' ring set with ' + CUT_PHRASE[state.cut] + ' ' + g.name.toLowerCase() + (engraving ? ', engraved inside the band with the words ' + engraving + '.' : '.');

    const parts = ['Base ' + money(BASE)];
    parts.push('metal ' + (m.delta ? '+ ' + money(m.delta) : 'included'));
    parts.push('stone ' + (g.delta ? '+ ' + money(g.delta) : 'included'));
    if (engraving) parts.push('engraving + ' + money(ENGRAVE));
    if (els.breakdown) els.breakdown.textContent = parts.join(' · ');
    if (els.price) {
      const txt = money(total);
      if (els.price.textContent !== txt) { els.price.textContent = txt; if (animate !== false) bump(els.price, 'is-bumping'); }
    }
    if (animate && animate !== 'init') bump(preview, 'is-bumping');
  }

  function renderSize() {
    const s = state.size, pct = ((s - 4) / 6) * 100;
    if (els.sizeOut) els.sizeOut.textContent = fmtSize(s);
    if (els.sizeMarker) els.sizeMarker.style.left = pct + '%';
    if (els.sizeRange) els.sizeRange.style.setProperty('--fill', pct + '%');
    if (els.sizeHelp) els.sizeHelp.textContent = fmtSize(s) + ' · ' + circumference(s) + ' mm inside';
  }

  /* Metal */
  $$('.swatch--metal').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.metal === state.metal) return;
    state.metal = btn.dataset.metal;
    $$('.swatch--metal').forEach(b => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    render(true);
  }));

  /* Cut */
  $$('.cut-btn').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.cut === state.cut) return;
    state.cut = btn.dataset.cut;
    $$('.cut-btn').forEach(b => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    render(true);
  }));

  /* Gem */
  $$('.swatch--gem').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.gem === state.gem) return;
    state.gem = btn.dataset.gem;
    $$('.swatch--gem').forEach(b => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    render(true);
  }));

  /* Engraving */
  if (els.engraveInput) {
    els.engraveInput.addEventListener('input', () => {
      let v = els.engraveInput.value.replace(/\s+/g, ' ').slice(0, ENGRAVE_MAX);
      if (v.startsWith(' ')) v = v.replace(/^\s+/, '');
      if (v !== els.engraveInput.value) els.engraveInput.value = v;
      state.engraving = v;
      if (els.engraveCount) els.engraveCount.textContent = v.length + '/' + ENGRAVE_MAX;
      render(true);
    });
  }

  /* Size */
  if (els.sizeRange) {
    els.sizeRange.addEventListener('input', () => {
      state.size = parseFloat(els.sizeRange.value);
      renderSize();
      render(true);
    });
  }

  renderSize();
  render('init');

  /* Add to box */
  const addBtn = $('#configAdd');
  if (addBtn) addBtn.addEventListener('click', () => {
    const { m, g, engraving, total } = compute();
    const cutName = CUTS[state.cut];
    const summary = m.name + ' · ' + cutName + ' ' + g.name + ' · ' + fmtSize(state.size) + (engraving ? ' · “' + engraving + '”' : '');
    const item = {
      name: 'Luna Ring', price: total, meta: summary,
      art: 'solitaire', metal: state.metal, gem: state.gem,
      key: 'custom|' + state.metal + '|' + state.cut + '|' + state.gem + '|' + state.size + '|' + engraving
    };
    if (window.__mlBox) {
      window.__mlBox.addCustom(item);
      const r = addBtn.getBoundingClientRect();
      if (window.__mlBurst) window.__mlBurst(r.left + r.width / 2, r.top + r.height / 2, 26);
    } else {
      toast('Luna Ring configured — ' + money(total));
    }
  });
})();

/* ==========================================================================
   05 · Light Lab — live themes, token cards, contrast checker, logo stage
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, toast } = window.__ml;
  const html = document.documentElement;

  const MOODS = {
    moonlight: {
      label: 'House palette',
      tokens: { brand: '#7A1F2B', gold: '#C9A227', ink: '#2D1218', paper: '#F9F7F4' },
      names: { brand: 'Burgundy', gold: 'Moon gold', ink: 'Midnight ink', paper: 'Cotton paper' }
    },
    midnight: {
      label: 'Midnight palette',
      tokens: { brand: '#24365F', gold: '#D4AF63', ink: '#10172B', paper: '#F7F5F0' },
      names: { brand: 'Midnight navy', gold: 'Champagne', ink: 'Ink navy', paper: 'Warm ivory' }
    },
    rose: {
      label: 'Rosé palette',
      tokens: { brand: '#8C3D4C', gold: '#C9906B', ink: '#2F141A', paper: '#FBF6F2' },
      names: { brand: 'Wine rose', gold: 'Antique bronze', ink: 'Plum ink', paper: 'Blush paper' }
    },
    forest: {
      label: 'Forest palette',
      tokens: { brand: '#21453A', gold: '#D2B25F', ink: '#12241E', paper: '#F7F6F0' },
      names: { brand: 'Deep emerald', gold: 'Old gold', ink: 'Pine ink', paper: 'Mist paper' }
    }
  };

  /* ---------- Colour maths ---------- */
  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function luminance(hex) {
    const [r, g, b] = hexToRgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  const contrastList = $('#contrastList');
  const PAIRS = [
    { key: 'ink-paper', fg: 'ink', bg: 'paper' },
    { key: 'brand-paper', fg: 'brand', bg: 'paper' },
    { key: 'paper-brand', fg: 'paper', bg: 'brand' },
    { key: 'gold-paper', fg: 'gold', bg: 'paper' }
  ];
  function updateContrast(t) {
    if (!contrastList) return;
    PAIRS.forEach(pair => {
      const row = contrastList.querySelector('[data-pair="' + pair.key + '"]');
      if (!row) return;
      const ratio = contrast(t[pair.fg], t[pair.bg]);
      const rEl = row.querySelector('.contrast-ratio'), bEl = row.querySelector('.contrast-badge');
      if (rEl) rEl.textContent = ratio.toFixed(1) + ' : 1';
      if (bEl) {
        let label = 'Decorative', level = 'decorative';
        if (ratio >= 7) { label = 'AAA'; level = 'aaa'; }
        else if (ratio >= 4.5) { label = 'AA'; level = 'aa'; }
        else if (ratio >= 3) { label = 'AA large'; level = 'large'; }
        bEl.textContent = label; bEl.dataset.level = level;
      }
      row.setAttribute('aria-label', pair.key.replace('-', ' on ') + ': contrast ratio ' + ratio.toFixed(1) + ' to 1');
    });
  }

  /* ---------- Apply a mood ---------- */
  let currentMood = 'moonlight';
  function applyMood(key, announce) {
    if (!MOODS[key]) key = 'moonlight';
    currentMood = key;
    const mood = MOODS[key], t = mood.tokens;
    html.dataset.theme = key;
    $$('.mood-btn').forEach(b => { const on = b.dataset.themeBtn === key; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    const label = $('#themeLabel'); if (label) label.textContent = mood.label;
    Object.keys(t).forEach(name => {
      const hex = t[name], rgb = hexToRgb(hex).join(' ');
      const h = document.querySelector('[data-hex="' + name + '"]'); if (h) h.textContent = hex.toUpperCase();
      const r = document.querySelector('[data-rgb="' + name + '"]'); if (r) r.textContent = 'RGB ' + rgb;
      const n = document.querySelector('[data-name="' + name + '"]'); if (n) n.textContent = mood.names[name];
      const btns = $$('[data-token="' + name + '"]'); btns.forEach(b => b.setAttribute('aria-label', 'Copy ' + mood.names[name] + ' hex ' + hex));
    });
    const meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', t.brand);
    updateContrast(t);
    try { localStorage.setItem('ml-theme', key); } catch (e) {}
    if (announce) {
      const btn = document.querySelector('.mood-btn[data-theme-btn="' + key + '"]');
      const nm = btn ? btn.querySelector('strong').textContent : mood.label;
      toast(nm + ' mood applied across the site', { icon: 'i-sparkle', duration: 2400 });
      if (window.__mlBurst && btn) { const r = btn.getBoundingClientRect(); window.__mlBurst(r.left + r.width / 2, r.top + r.height / 2, 16); }
    }
  }
  $$('.mood-btn').forEach(btn => btn.addEventListener('click', () => { if (btn.dataset.themeBtn !== currentMood) applyMood(btn.dataset.themeBtn, true); }));
  const resetBtn = $('#themeReset');
  if (resetBtn) resetBtn.addEventListener('click', () => { if (currentMood !== 'moonlight') { applyMood('moonlight', true); } else toast('Already wearing the House palette', { icon: 'i-sparkle', duration: 2000 }); });

  let savedTheme = 'moonlight';
  try { savedTheme = localStorage.getItem('ml-theme') || 'moonlight'; } catch (e) {}
  applyMood(savedTheme, false);

  /* ---------- Token cards: click to copy ---------- */
  $$('.token[data-token]').forEach(card => card.addEventListener('click', () => {
    const mood = MOODS[currentMood], name = card.dataset.token, hex = mood.tokens[name];
    const done = () => {
      toast(mood.names[name] + ' ' + hex + ' copied to clipboard', { icon: 'i-check', duration: 2200 });
      const copy = card.querySelector('.token__copy'); if (copy) { copy.textContent = 'Copied!'; setTimeout(() => { copy.textContent = 'Click to copy hex'; }, 1400); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(hex).then(done).catch(() => fallbackCopy(hex, done));
    else fallbackCopy(hex, done);
  }));
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Copy not supported — hex is ' + text, { icon: 'i-sparkle' }); }
    ta.remove();
  }

  /* ==========================================================
     Logo stage
     ========================================================== */
  (function logoLab() {
    const stage = $('#logoStage'), img = $('#logoImg'), tag = $('#logoTag'), note = $('#logoNote');
    if (!stage || !img) return;
    const AUTO = { paper: 'stacked-color', ink: 'inverse', brand: 'reversed' };
    const LABELS = {
      'auto': 'Auto', 'stacked-color': 'Stacked colour', 'horizontal-color': 'Horizontal', 'icon-color': 'Icon',
      'wordmark-color': 'Wordmark', 'mono': 'Mono', 'reversed': 'Reversed', 'inverse': 'Inverse'
    };
    const GROUNDS = { paper: 'Paper', ink: 'Ink', brand: 'Primary' };
    const OK = {
      paper: ['stacked-color', 'horizontal-color', 'icon-color', 'wordmark-color', 'mono'],
      ink: ['inverse'],
      brand: ['reversed', 'inverse']
    };
    const DIMS = { 'stacked-color': [448, 390], 'horizontal-color': [504, 200], 'icon-color': [300, 300], 'wordmark-color': [477, 204], 'mono': [448, 390], 'inverse': [448, 390], 'reversed': [448, 390], 'color': [448, 390] };
    const state = { ground: 'paper', variant: 'auto', size: 180 };
    const sizeInput = $('#logoSize'), sizeOut = $('#logoSizeOut');

    function apply(animate) {
      const resolved = state.variant === 'auto' ? AUTO[state.ground] : state.variant;
      const file = 'assets/logo/moonlight-' + resolved + '.svg';
      if (!img.getAttribute('src') || !img.getAttribute('src').endsWith('moonlight-' + resolved + '.svg')) {
        img.setAttribute('src', file);
        const d = DIMS[resolved] || [448, 390]; img.setAttribute('width', d[0]); img.setAttribute('height', d[1]);
      }
      img.setAttribute('alt', 'MoonLight ' + LABELS[resolved].toLowerCase() + ' logo on ' + GROUNDS[state.ground].toLowerCase());
      stage.classList.remove('bg-paper', 'bg-ink', 'bg-brand');
      stage.classList.add('bg-' + state.ground);
      img.style.width = state.size + 'px';
      stage.style.setProperty('--logo-w', state.size + 'px');
      if (tag) tag.textContent = GROUNDS[state.ground] + ' · ' + LABELS[resolved];
      if (sizeOut) sizeOut.textContent = state.size + ' px';
      if (sizeInput) sizeInput.style.setProperty('--fill', (((state.size - 96) / (300 - 96)) * 100).toFixed(1) + '%');
      if (note) {
        if (state.variant === 'auto') note.innerHTML = 'Auto picked <strong>' + LABELS[resolved] + '</strong> for the ' + GROUNDS[state.ground] + ' ground.';
        else if (OK[state.ground].indexOf(resolved) !== -1) note.innerHTML = 'Manual pick: <strong>' + LABELS[resolved] + '</strong> holds up on the ' + GROUNDS[state.ground] + ' ground — exactly what the kit recommends.';
        else note.innerHTML = 'Careful: <strong>' + LABELS[resolved] + '</strong> loses contrast on the ' + GROUNDS[state.ground] + ' ground. The kit recommends <strong>' + LABELS[AUTO[state.ground]] + '</strong> here.';
      }
    }

    $$('.seg__btn[data-bg]').forEach(b => b.addEventListener('click', () => {
      state.ground = b.dataset.bg;
      $$('.seg__btn[data-bg]').forEach(x => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
      apply();
    }));
    $$('.pill[data-variant]').forEach(b => b.addEventListener('click', () => {
      state.variant = b.dataset.variant;
      $$('.pill[data-variant]').forEach(x => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
      apply();
    }));
    if (sizeInput) sizeInput.addEventListener('input', () => { state.size = parseInt(sizeInput.value, 10); apply(); });
    const gridToggle = $('#logoGridToggle');
    if (gridToggle) gridToggle.addEventListener('change', () => stage.classList.toggle('show-grid', gridToggle.checked));
    apply();
  })();
})();

/* ==========================================================================
   06 · Craft accordion, lookbook lightbox, booking form, newsletter, clock
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, toast, trapTab, esc, reduced } = window.__ml;

  /* ---------- Craft accordion ---------- */
  const accItems = $$('.acc-item');
  accItems.forEach(item => {
    const btn = $('.acc-trigger', item), panel = $('.acc-panel', item);
    if (!btn || !panel) return;
    const sync = () => panel.setAttribute('aria-hidden', String(!item.classList.contains('is-open')));
    sync();
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      accItems.forEach(other => {
        if (other === item) return;
        other.classList.remove('is-open');
        const b = $('.acc-trigger', other), p = $('.acc-panel', other);
        if (b) b.setAttribute('aria-expanded', 'false');
        if (p) p.setAttribute('aria-hidden', 'true');
      });
      item.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
      panel.setAttribute('aria-hidden', String(!willOpen));
    });
  });

  /* ---------- Lookbook lightbox ---------- */
  const LOOKS = [
    { img: 'assets/mockups/rigid-box.webp', tag: 'Packaging', title: 'The rigid box', desc: 'An open cream rigid box lined with gold tissue, sealed with a burgundy crescent sticker. It is the first thing you touch and the last thing you throw away — most people keep it for jewellery, letters or buttons.', alt: 'An open cream rigid box lined with gold tissue paper and sealed with a MoonLight sticker.' },
    { img: 'assets/mockups/social.webp', tag: 'Social', title: 'The social profile', desc: 'One icon, one voice. On a phone the burgundy avatar and gold monogram do all the work, so the grid can stay quiet and let the pieces speak.', alt: 'A phone showing the MoonLight social profile with a burgundy header and gold monogram.' },
    { img: 'assets/mockups/paper-shopping-bag.webp', tag: 'Retail', title: 'The carrier', desc: 'A cream paper bag with burgundy ribbon handles and the stacked lockup foil-stamped in gold. Sturdy enough for the box, handsome enough to carry on its own.', alt: 'A cream paper shopping bag with burgundy handles and the gold MoonLight stacked logo.' },
    { img: 'assets/mockups/website.webp', tag: 'Digital', title: 'The digital flagship', desc: 'A burgundy hero, generous paper-white space and one gold accent per screen. The same 60 / 25 / 10 / 5 balance you are looking at right now, applied to commerce.', alt: 'A laptop on a stone desk displaying the MoonLight jewellery storefront with a burgundy hero.' },
    { img: 'assets/mockups/business-card-stack.webp', tag: 'Stationery', title: 'The calling card', desc: 'Letterpressed cream stock at 600 gsm with the horizontal lockup. Heavy enough to remember, plain enough to write a note on the back.', alt: 'A stack of cream MoonLight business cards printed with the horizontal logo.' },
    { img: 'assets/mockups/mailer-box.webp', tag: 'Packaging', title: 'The mailer', desc: 'A clean white corrugated mailer for pieces that travel light. The full-colour lockup sits front and centre, held by a single strip of signature tape.', alt: 'A white corrugated mailer box with the burgundy and gold MoonLight logo.' },
    { img: 'assets/mockups/packing-tape.webp', tag: 'Packaging', title: 'The signature tape', desc: 'Branded paper tape turning every parcel into a small event. Printed in MoonLight burgundy on cream, with the crescent repeating along the roll.', alt: 'A roll of white MoonLight packing tape unwinding across a burgundy surface.' },
    { img: 'assets/mockups/postcard.webp', tag: 'Stationery', title: 'The postcard', desc: 'A thank-you card that doubles as a bookmark. The stacked lockup is printed in burgundy and gold on uncoated cream board, with a handwritten line on the back.', alt: 'A MoonLight postcard with a burgundy and gold logo on a cream card.' },
    { img: 'assets/mockups/envelope-and-note.webp', tag: 'Stationery', title: 'The invitation', desc: 'Envelope and note card for private viewings and quiet announcements: burgundy envelope, cream card, gold crescent seal. The kind of mail you open slowly.', alt: 'A cream envelope and MoonLight note card resting on a burgundy background.' },
    { img: 'assets/mockups/mac-dock.webp', tag: 'Digital', title: 'The app icon', desc: 'A crescent on burgundy, right at home in the dock. The app icon keeps the monogram simple so it stays legible at 32 pixels and still feels like MoonLight at 1024.', alt: 'The MoonLight app icon sitting in a macOS dock with other apps.' }
  ];
  const lightbox = $('#lightbox');
  let lbIndex = 0, lbLastFocus = null;
  const lbImg = $('#lbImg'), lbTitle = $('#lbTitle'), lbDesc = $('#lbDesc'), lbTag = $('#lbTag'), lbCount = $('#lbCount');

  function preload(i) { const l = LOOKS[(i + LOOKS.length) % LOOKS.length]; const im = new Image(); im.src = l.img; }
  function fillLightbox(i) {
    const l = LOOKS[i];
    lbImg.src = l.img; lbImg.alt = l.alt;
    lbTitle.textContent = l.title; lbDesc.textContent = l.desc; lbTag.textContent = l.tag;
    lbCount.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(LOOKS.length).padStart(2, '0');
    preload(i + 1); preload(i - 1);
  }
  function showLightbox(i, instant) {
    lbIndex = (i + LOOKS.length) % LOOKS.length;
    if (instant) { fillLightbox(lbIndex); return; }
    lbImg.classList.add('is-swapping');
    setTimeout(() => { fillLightbox(lbIndex); lbImg.classList.remove('is-swapping'); }, 150);
  }
  function openLightbox(i) {
    if (!lightbox) return;
    lbLastFocus = document.activeElement;
    lbIndex = i;
    fillLightbox(lbIndex);
    lightbox.hidden = false; document.body.classList.add('is-locked');
    setTimeout(() => { const c = $('#lbClose'); if (c) c.focus(); }, 50);
  }
  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true; document.body.classList.remove('is-locked');
    if (lbLastFocus && lbLastFocus.focus) lbLastFocus.focus();
  }
  if (lightbox) {
    const gridEl = $('#lookGrid');
    if (gridEl) gridEl.addEventListener('click', e => {
      const card = e.target.closest('.look-card'); if (!card) return;
      openLightbox(parseInt(card.dataset.index, 10) || 0);
    });
    $('#lbClose').addEventListener('click', closeLightbox);
    $('#lbPrev').addEventListener('click', () => showLightbox(lbIndex - 1));
    $('#lbNext').addEventListener('click', () => showLightbox(lbIndex + 1));
    lightbox.addEventListener('click', e => { if (e.target.closest('[data-lb-close]')) closeLightbox(); });
    lightbox.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); showLightbox(lbIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); showLightbox(lbIndex + 1); }
      else trapTab(lightbox, e);
    });
    /* swipe on touch devices */
    let sx = 0, sy = 0;
    const fig = $('.lightbox__figure', lightbox);
    if (fig) {
      fig.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      fig.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) showLightbox(lbIndex + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
  }

  /* ---------- Booking form ---------- */
  const form = $('#bookingForm'), success = $('#bookingSuccess');
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const WHEN_LABELS = { flexible: "I'm flexible", 'this-week': 'This week', 'next-week': 'Next week', weekend: 'A weekend', video: 'Video call instead' };

  function setError(input, errEl, msg) {
    if (!input || !errEl) return;
    errEl.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    const field = input.closest('.field'); if (field) field.classList.toggle('is-valid', !msg && input.value.trim() !== '');
  }
  function validateName(silent) {
    const input = $('#bkName'), err = $('#bkNameErr'), v = input.value.trim();
    let msg = '';
    if (!v) msg = 'Please tell us your name.';
    else if (v.length < 2 || !/[A-Za-zÀ-ÿ]/.test(v)) msg = 'Please enter your full name (at least 2 characters).';
    if (!silent || input.getAttribute('aria-invalid') === 'true') setError(input, err, msg);
    return !msg;
  }
  function validateEmail(silent) {
    const input = $('#bkEmail'), err = $('#bkEmailErr'), v = input.value.trim();
    let msg = '';
    if (!v) msg = 'We need an email to send your confirmation.';
    else if (!emailRe.test(v)) msg = 'That email looks incomplete — try something like you@example.com.';
    if (!silent || input.getAttribute('aria-invalid') === 'true') setError(input, err, msg);
    return !msg;
  }
  if (form) {
    const nameIn = $('#bkName'), emailIn = $('#bkEmail'), submit = $('#bkSubmit');
    nameIn.addEventListener('blur', () => validateName(false));
    emailIn.addEventListener('blur', () => validateEmail(false));
    nameIn.addEventListener('input', () => { if (nameIn.getAttribute('aria-invalid') === 'true') validateName(false); });
    emailIn.addEventListener('input', () => { if (emailIn.getAttribute('aria-invalid') === 'true') validateEmail(false); });

    function requestFitting() {
      if (submit.disabled) return;
      const okName = validateName(false), okEmail = validateEmail(false);
      if (!okName || !okEmail) {
        (okName ? emailIn : nameIn).focus();
        toast('Almost there — check the highlighted fields', { icon: 'i-sparkle', duration: 2400 });
        return;
      }
      submit.classList.add('is-loading'); submit.disabled = true;
      const label = $('.btn-submit__label', submit); if (label) label.textContent = 'Sending…';
      setTimeout(() => {
        const name = nameIn.value.trim(), first = name.split(/\s+/)[0];
        const email = emailIn.value.trim(), when = $('#bkWhen').value, interest = $('#bkInterest');
        const note = $('#bkNote').value.trim();
        const whenText = WHEN_LABELS[when] || when, interestText = interest.options[interest.selectedIndex].text;
        $('#bookingSuccessTitle').textContent = 'Thank you, ' + first + '.';
        $('#bookingSuccessCopy').textContent = "Your fitting request is in. We'll reply at " + email + ' within one working day with a few times that suit you.';
        const rows = [['Name', name], ['Preferred time', whenText], ['Interested in', interestText]];
        if (note) rows.push(['Your note', note]);
        $('#bookingSuccessRecap').innerHTML = rows.map(r => '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('');
        form.hidden = true; success.hidden = false; submit.classList.remove('is-loading'); submit.disabled = false;
        if (label) label.textContent = 'Request my fitting';
        success.focus({ preventScroll: true });
        const top = success.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
        window.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
        toast('Fitting request received — talk soon', { gold: true, duration: 3200 });
        if (window.__mlBurst) { const r = success.getBoundingClientRect(); window.__mlBurst(r.left + 32, r.top + 32, 30); }
      }, 1100);
    }
    /* Submit is handled on click / Enter as well as on submit, so the demo still works
       inside sandboxed preview iframes where native form submission is blocked. */
    form.addEventListener('submit', e => { e.preventDefault(); requestFitting(); });
    submit.addEventListener('click', e => { e.preventDefault(); requestFitting(); });
    [nameIn, emailIn].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); requestFitting(); } }));
    const again = $('#bkAgain');
    if (again) again.addEventListener('click', () => {
      success.hidden = true; form.hidden = false; form.reset();
      [nameIn, emailIn].forEach(i => { i.removeAttribute('aria-invalid'); const f = i.closest('.field'); if (f) f.classList.remove('is-valid'); });
      $('#bkNameErr').textContent = ''; $('#bkEmailErr').textContent = '';
      nameIn.focus();
    });
  }

  /* ---------- Newsletter ---------- */
  const newsForm = $('#newsForm');
  if (newsForm) {
    const input = $('#newsEmail'), msgEl = $('#newsMsg');
    const clear = () => { newsForm.classList.remove('has-error'); input.removeAttribute('aria-invalid'); msgEl.classList.remove('is-error'); msgEl.textContent = ''; };
    const newsBtn = newsForm.querySelector('button[type="submit"]');
    input.addEventListener('input', clear);
    function subscribe() {
      const v = input.value.trim();
      if (!emailRe.test(v)) {
        newsForm.classList.add('has-error'); input.setAttribute('aria-invalid', 'true'); msgEl.classList.add('is-error');
        msgEl.textContent = v ? 'That email looks incomplete — check for a typo.' : 'Add your email to join the moon letter.';
        input.focus(); return;
      }
      clear(); newsForm.reset();
      msgEl.textContent = "You're on the list — welcome to the moon letter.";
      toast('Subscribed to the moon letter', { icon: 'i-sparkle', gold: true });
      const r = newsForm.getBoundingClientRect(); if (window.__mlBurst) window.__mlBurst(r.left + r.width / 2, r.top, 20);
    }
    newsForm.addEventListener('submit', e => { e.preventDefault(); subscribe(); });
    if (newsBtn) newsBtn.addEventListener('click', e => { e.preventDefault(); subscribe(); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); subscribe(); } });
  }

  /* ---------- Lisbon clock + atelier open status ---------- */
  (function clock() {
    const timeEl = $('#clockTime'), statusEl = $('#atelierStatus');
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    function tick() {
      const now = new Date();
      let parts;
      try { parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'short' }).formatToParts(now); }
      catch (e) { parts = new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now); }
      const get = t => { const p = parts.find(x => x.type === t); return p ? p.value : ''; };
      const day = get('weekday'), hour = parseInt(get('hour'), 10) % 24, minute = get('minute');
      const time = String(hour).padStart(2, '0') + ':' + minute;
      const zone = get('timeZoneName') || 'WET';
      if (timeEl) timeEl.textContent = time + ' ' + zone.replace('GMT+1', 'WEST').replace('GMT+0', 'WET');
      if (statusEl) {
        const idx = days.indexOf(day), open = idx >= 1 && idx <= 6 && hour >= 11 && hour < 19;
        statusEl.classList.toggle('is-open', open); statusEl.classList.toggle('is-closed', !open);
        let txt;
        if (open) txt = 'Open now · until 19:00 Lisbon time (' + time + ')';
        else if (idx === 0) txt = 'Closed today · opens Monday at 11:00 Lisbon time';
        else if (hour < 11) txt = 'Opens today at 11:00 Lisbon time';
        else txt = 'Closed for today · opens tomorrow at 11:00 Lisbon time';
        statusEl.innerHTML = '<i aria-hidden="true"></i>' + txt;
      }
    }
    tick(); setInterval(tick, 20000);
  })();

  /* ---------- To top ---------- */
  const toTop = $('#toTop');
  if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
})();

/* ==========================================================================
   07 · The jewellery box — drawer, quantities, persistence, reserve flow
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, money, esc, toast, trapTab, reduced } = window.__ml;
  const visualFor = window.__mlArt.visualFor;
  const byId = id => (window.__mlProducts ? window.__mlProducts.byId(id) : null);
  const drawer = $('#boxDrawer'), backdrop = $('#boxBackdrop'), list = $('#boxList'), empty = $('#boxEmpty'), foot = $('#boxFoot');
  const subEl = $('#boxSubtotal'), closeBtn = $('#boxClose'), titleCount = $('#boxTitleCount'), toggle = $('#boxToggle'), countBadge = $('#boxCount');
  if (!drawer) return;

  let items = [];
  try { items = JSON.parse(localStorage.getItem('ml-box') || '[]') || []; } catch (e) { items = []; }
  items = items.filter(i => i && i.key && typeof i.price === 'number').map(i => Object.assign({}, i, { qty: Math.max(1, Math.min(9, i.qty || 1)) }));

  function save() { try { localStorage.setItem('ml-box', JSON.stringify(items)); } catch (e) {} }

  /* Catalogue pieces use their photograph; custom Luna Rings (no catalogue match) keep the SVG artwork. */
  function boxArt(it, idx) {
    const p = it.id ? byId(it.id) : null;
    return visualFor(p || it, 'bx-' + idx, {
      alt: (p && p.alt) || '', w: p && p.imgW, h: p && p.imgH, eager: true,
      metal: it.metal || 'gold', gem: it.gem || 'diamond'
    });
  }
  function totals() { return items.reduce((a, i) => ({ count: a.count + i.qty, sum: a.sum + i.qty * i.price }), { count: 0, sum: 0 }); }

  function render() {
    const { count, sum } = totals();
    if (countBadge) { countBadge.textContent = count > 9 ? '9+' : String(count); countBadge.hidden = count === 0; }
    if (toggle) toggle.setAttribute('aria-label', 'Open your jewellery box, ' + count + (count === 1 ? ' item' : ' items'));
    if (titleCount) titleCount.textContent = '(' + count + ')';
    if (empty) empty.hidden = items.length > 0;
    if (foot) foot.hidden = items.length === 0;
    if (subEl) subEl.textContent = money(sum);
    if (!list) return;
    list.innerHTML = items.map((it, idx) => {
      const nm = esc(it.name);
      return '<li class="box-item" data-key="' + esc(it.key) + '" data-idx="' + idx + '">' +
        '<div class="box-item__art">' + boxArt(it, idx) + '</div>' +
        '<div class="box-item__body">' +
          '<div class="box-item__top"><span class="box-item__name">' + nm + '</span><span class="box-item__price">' + money(it.price * it.qty) + '</span></div>' +
          '<p class="box-item__meta">' + esc(it.meta || '') + '</p>' +
          '<div class="box-item__bottom">' +
            '<div class="qty" role="group" aria-label="Quantity for ' + nm + '">' +
              '<button class="qty__btn" type="button" data-box-dec aria-label="Decrease quantity of ' + nm + '"' + (it.qty <= 1 ? ' disabled' : '') + '><svg width="14" height="14" aria-hidden="true"><use href="#i-minus"/></svg></button>' +
              '<span class="qty__val" aria-live="polite">' + it.qty + '</span>' +
              '<button class="qty__btn" type="button" data-box-inc aria-label="Increase quantity of ' + nm + '"' + (it.qty >= 9 ? ' disabled' : '') + '><svg width="14" height="14" aria-hidden="true"><use href="#i-plus"/></svg></button>' +
            '</div>' +
            '<button class="box-item__remove" type="button" data-box-remove aria-label="Remove ' + nm + ' from your box"><svg width="17" height="17" aria-hidden="true"><use href="#i-close"/></svg></button>' +
          '</div>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  function bumpBadge() {
    if (!countBadge || countBadge.hidden || !countBadge.animate || reduced) return;
    try { countBadge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' }); } catch (e) {}
  }

  function addProduct(id, qty) {
    const p = byId(id); if (!p) return;
    qty = Math.max(1, Math.min(9, qty || 1));
    const key = 'product|' + id, ex = items.find(i => i.key === key);
    if (ex) ex.qty = Math.min(9, ex.qty + qty);
    else items.push({ key: key, id: id, name: p.name, price: p.price, qty: qty, meta: p.catLabel + ' · ' + p.meta, art: p.art, metal: p.metal, gem: p.gem || 'diamond' });
    save(); render(); bumpBadge();
    toast(p.name + (qty > 1 ? ' ×' + qty : '') + ' added to your box', { gold: true, duration: 2600 });
  }

  function addCustom(item) {
    if (!item || !item.key) return;
    const ex = items.find(i => i.key === item.key);
    if (ex) ex.qty = Math.min(9, ex.qty + 1);
    else items.push({ key: item.key, name: item.name, price: item.price, qty: 1, meta: item.meta, art: item.art || 'solitaire', metal: item.metal || 'gold', gem: item.gem || 'diamond' });
    save(); render(); bumpBadge();
    toast('Luna Ring added — ' + money(item.price), { gold: true, duration: 2600 });
    setTimeout(openBox, 300);
  }

  /* ---------- Open / close ---------- */
  let lastFocus = null, closeTimer = 0;
  function openBox() {
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    drawer.classList.remove('is-closing');
    drawer.hidden = false; if (backdrop) backdrop.hidden = false;
    document.body.classList.add('is-locked');
    if (window.__mlCloseMenu) window.__mlCloseMenu();
    setTimeout(() => { if (closeBtn && !drawer.hidden) closeBtn.focus(); }, 90);
  }
  function closeBox(restore) {
    if (drawer.hidden) return;
    drawer.classList.add('is-closing');
    if (backdrop) backdrop.hidden = true;
    document.body.classList.remove('is-locked');
    closeTimer = setTimeout(() => {
      drawer.hidden = true; drawer.classList.remove('is-closing');
      if (restore !== false && lastFocus && lastFocus.focus) lastFocus.focus();
    }, reduced ? 20 : 340);
  }

  if (toggle) toggle.addEventListener('click', openBox);
  if (closeBtn) closeBtn.addEventListener('click', () => closeBox());
  if (backdrop) backdrop.addEventListener('click', () => closeBox());
  drawer.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); closeBox(); }
    else trapTab(drawer, e);
  });

  /* ---------- List interactions ---------- */
  if (list) list.addEventListener('click', e => {
    const li = e.target.closest('.box-item'); if (!li) return;
    const idx = parseInt(li.dataset.idx, 10), it = items[idx]; if (!it) return;
    const inc = e.target.closest('[data-box-inc]'), dec = e.target.closest('[data-box-dec]'), rem = e.target.closest('[data-box-remove]');
    if (inc) {
      if (it.qty >= 9) return;
      it.qty = Math.min(9, it.qty + 1); save(); render(); bumpBadge();
      const again = list.children[idx] && list.children[idx].querySelector('[data-box-inc]'); if (again) again.focus();
    } else if (dec) {
      if (it.qty <= 1) return;
      it.qty -= 1; save(); render(); bumpBadge();
      const again = list.children[idx] && list.children[idx].querySelector('[data-box-dec]'); if (again) again.focus();
    } else if (rem) {
      li.classList.add('is-leaving');
      const name = it.name, key = it.key;
      setTimeout(() => {
        const at = items.findIndex(i => i.key === key);
        if (at !== -1) items.splice(at, 1);
        save(); render(); bumpBadge();
        toast(name + ' removed from your box', { icon: 'i-close', duration: 2200 });
        const first = list.querySelector('.box-item [data-box-inc]') || closeBtn; if (first && drawer.contains(document.activeElement) === false) first.focus();
      }, reduced ? 0 : 280);
    }
  });

  const emptyCta = $('#boxEmptyCta');
  if (emptyCta) emptyCta.addEventListener('click', () => {
    closeBox(false);
    if (window.__mlApplyFilter) window.__mlApplyFilter('all');
    const col = $('#collection'); if (col) col.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  });

  const reserve = $('#boxReserve');
  if (reserve) reserve.addEventListener('click', () => {
    if (!items.length) return;
    const summary = items.map(i => i.qty + '× ' + i.name + (i.meta ? ' (' + i.meta + ')' : '')).join('; ');
    closeBox(false);
    const note = $('#bkNote'); if (note) note.value = "I'd like to reserve: " + summary + '.';
    const interest = $('#bkInterest'); if (interest) interest.value = 'edit';
    toast('Box saved — add your details to confirm', { icon: 'i-sparkle', gold: true, duration: 3000 });
    const bk = $('#booking');
    if (bk) bk.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => { if (note) note.focus({ preventScroll: true }); }, reduced ? 50 : 750);
  });

  window.__mlBox = { addProduct: addProduct, addCustom: addCustom, open: openBox, close: closeBox };
  render();
})();

