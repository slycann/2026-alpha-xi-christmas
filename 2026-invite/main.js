// Script for the archived 2026 invitation. RSVPs, the countdown, and traffic
// logging were removed when the page was archived on December 29, 2026.
(() => {
  'use strict';

  /* ==========================================================
     SETTINGS
     ========================================================== */

  // SHA-256 of the passcode, so the passcode itself isn't sitting in the page source.
  // To change the passcode, run:  printf 'NEWCODE' | shasum -a 256
  const PASS_HASH = 'a486e5558353d0a590552ea5e0b0ccf4d2d9a1ea92d319b2ad5711e9ba10deb1';

  const UNLOCK_KEY = 'axi22-unlocked';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };

  /* ==========================================================
     PASSCODE GATE
     ========================================================== */

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function initGate() {
    const gate = document.getElementById('gate');
    const form = document.getElementById('gate-form');
    const input = document.getElementById('passcode');
    const error = document.getElementById('gate-error');
    const card = gate.querySelector('.gate-card');

    if (root.classList.contains('is-unlocked')) {
      gate.remove();
      initSite();
      return;
    }

    setTimeout(() => input.focus({ preventScroll: true }), 300);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) return;

      let ok = false;
      try { ok = (await sha256(value)) === PASS_HASH; } catch (err) { ok = false; }

      if (ok) {
        store.set(UNLOCK_KEY, '1');
        error.textContent = '';
        gate.classList.add('opening');
        root.classList.add('is-unlocked');
        window.scrollTo(0, 0);
        initSite();
        setTimeout(() => gate.remove(), 750);
      } else {
        error.textContent = 'Not quite, Brother. Try again.';
        input.value = '';
        card.classList.remove('shake');
        void card.offsetWidth; // restart the animation
        card.classList.add('shake');
        input.focus();
      }
    });
  }

  /* ==========================================================
     PHOTO REELS
     ========================================================== */

  function initReels() {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');

    document.querySelectorAll('.reel-track').forEach((track) => {
      if (track.childElementCount) return;
      const ids = track.dataset.photos.split(',').map((s) => s.trim());
      // Three identical sets; the animation moves exactly one set, so it loops seamlessly.
      for (let copy = 0; copy < 3; copy++) {
        ids.forEach((id) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'reel-item';
          const img = document.createElement('img');
          img.src = `../images/party-${id}.jpg`;
          img.alt = copy === 0 ? 'Brothers at a past Alpha Xi Christmas party' : '';
          img.decoding = 'async';
          img.width = 900;
          img.height = 675;
          btn.appendChild(img);
          if (copy > 0) {
            btn.setAttribute('aria-hidden', 'true');
            btn.tabIndex = -1;
          } else {
            btn.setAttribute('aria-label', 'View photo larger');
          }
          btn.addEventListener('click', () => {
            lightboxImg.src = img.src;
            lightboxImg.alt = 'Brothers at a past Alpha Xi Christmas party';
            if (typeof lightbox.showModal === 'function') lightbox.showModal();
          });
          track.appendChild(btn);
        });
      }
    });

    lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
  }

  /* ==========================================================
     STRING LIGHTS
     ========================================================== */

  function buildLights() {
    const el = document.querySelector('.lights');
    if (!el) return;
    el.textContent = '';
    const colors = ['#e23b4b', '#f0c64a', '#3fae6a', '#f4ead2', '#e23b4b', '#f0c64a'];
    const count = Math.ceil(el.clientWidth / 80) + 1;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('span');
      b.className = 'bulb';
      b.style.left = `${i * 80 + 34.5}px`;
      b.style.setProperty('--c', colors[i % colors.length]);
      b.style.animationDelay = `${-((i * 0.37) % 2.4)}s`;
      el.appendChild(b);
    }
  }

  /* ==========================================================
     SNOW
     ========================================================== */

  function initSnow() {
    const canvas = document.getElementById('snow');
    if (!canvas || reduceMotion) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, flakes = [];

    function makeFlake(randomY) {
      const gold = Math.random() < 0.22;
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -10,
        r: Math.random() * 1.9 + 0.7,
        vy: Math.random() * 0.6 + 0.35,
        sway: Math.random() * 1.2 + 0.3,
        phase: Math.random() * Math.PI * 2,
        a: Math.random() * 0.5 + 0.35,
        c: gold ? '236, 211, 138' : '255, 255, 255',
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(110, Math.round((w * h) / 14000));
      while (flakes.length < target) flakes.push(makeFlake(true));
      flakes.length = target;
    }

    let t = 0;
    function frame() {
      t += 0.01;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += Math.sin(t * f.sway + f.phase) * 0.35;
        if (f.y > h + 10) Object.assign(f, makeFlake(false));
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${f.c}, ${f.a})`;
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  /* ==========================================================
     BOOT
     ========================================================== */

  let siteReady = false;
  function initSite() {
    if (siteReady) return;
    siteReady = true;
    initReels();
    buildLights();
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildLights, 150);
    });
  }

  initSnow();
  initGate();
})();
