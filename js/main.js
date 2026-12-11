(() => {
  'use strict';

  /* ==========================================================
     SETTINGS
     ========================================================== */

  // Paste your Google Apps Script web app URL between the quotes (see README.md).
  // It looks like: https://script.google.com/macros/s/AKfy.../exec
  const RSVP_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwHa0SaYdR874182clxz4TVK1AaElnx6EPtn5oTQuQH7MK3ucUrlOPcnkazmGVVZK8Qyg/exec';

  // SHA-256 of the passcode, so the passcode itself isn't sitting in the page source.
  // To change the passcode, run:  printf 'NEWCODE' | shasum -a 256
  const PASS_HASH = 'a486e5558353d0a590552ea5e0b0ccf4d2d9a1ea92d319b2ad5711e9ba10deb1';

  // Saturday, December 26, 2026 at 5:00 PM Pacific
  const PARTY_START = new Date('2026-12-26T17:00:00-08:00');

  const UNLOCK_KEY = 'axi22-unlocked';
  const RSVP_KEY = 'axi22-rsvp';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    remove(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };

  /* ==========================================================
     TRAFFIC LOGGING
     Page views, passcode unlocks, and wrong passcodes go to the same Apps Script
     as RSVPs and land in the Sheet's "Visits" tab. The visitor ID is a random code
     saved on the device, used only to count unique devices; it isn't tied to any
     name or RSVP. Only visits to the live site are logged.
     Open the site once with ?notrack on your own devices to leave them out
     (?track turns logging back on for that device).
     ========================================================== */

  const TRACK_HOST = 'slycann.github.io';
  const VISITOR_KEY = 'axi22-visitor';
  const NOTRACK_KEY = 'axi22-notrack';

  const query = new URLSearchParams(window.location.search);
  if (query.has('notrack')) store.set(NOTRACK_KEY, '1');
  if (query.has('track')) store.remove(NOTRACK_KEY);

  function visitorId() {
    let id = store.get(VISITOR_KEY);
    if (!id) {
      id = 'v' + Math.random().toString(36).slice(2, 10);
      store.set(VISITOR_KEY, id);
    }
    return id;
  }

  function track(event) {
    if (!RSVP_ENDPOINT || window.location.hostname !== TRACK_HOST) return;
    if (store.get(NOTRACK_KEY) === '1') return;
    const device = /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent) ? 'Phone' : 'Computer';
    try {
      fetch(RSVP_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: true,
        body: new URLSearchParams({ type: 'visit', event, visitor: visitorId(), device }),
      }).catch(() => {});
    } catch (e) { /* never let logging break the page */ }
  }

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
        track('Unlocked');
        store.set(UNLOCK_KEY, '1');
        error.textContent = '';
        gate.classList.add('opening');
        root.classList.add('is-unlocked');
        window.scrollTo(0, 0);
        initSite();
        setTimeout(() => gate.remove(), 750);
      } else {
        track('Wrong passcode');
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
          img.src = `images/party-${id}.jpg`;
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
     COUNTDOWN
     ========================================================== */

  function initCountdown() {
    const el = document.getElementById('countdown');
    if (!el) return;
    const units = {
      d: el.querySelector('[data-unit="d"]'),
      h: el.querySelector('[data-unit="h"]'),
      m: el.querySelector('[data-unit="m"]'),
      s: el.querySelector('[data-unit="s"]'),
    };
    const pad = (n) => String(n).padStart(2, '0');

    function tick() {
      const diff = PARTY_START - new Date();
      if (diff <= 0) {
        el.classList.add('done');
        el.textContent = "It's party time, Brothers. Merry Christmas!";
        return false;
      }
      const s = Math.floor(diff / 1000);
      units.d.textContent = Math.floor(s / 86400);
      units.h.textContent = pad(Math.floor((s % 86400) / 3600));
      units.m.textContent = pad(Math.floor((s % 3600) / 60));
      units.s.textContent = pad(s % 60);
      return true;
    }

    if (tick()) {
      const timer = setInterval(() => { if (!tick()) clearInterval(timer); }, 1000);
    }
  }

  /* ==========================================================
     RSVP → GOOGLE SHEET
     ========================================================== */

  // Both RSVP forms (top of page and bottom) share this handler.
  function initRsvp() {
    const forms = Array.from(document.querySelectorAll('form.js-rsvp'), (form) => {
      const btn = form.querySelector('button[type="submit"]');
      const status = document.getElementById(form.dataset.status);
      return {
        form,
        btn,
        label: btn.textContent,
        input: form.querySelector('input[name="name"]'),
        status,
        baseClass: status.className,
      };
    });

    function setStatus(f, kind, text) {
      f.status.className = kind ? `${f.baseClass} ${kind}` : f.baseClass;
      f.status.textContent = text;
    }

    function reset() {
      forms.forEach((f) => {
        f.form.hidden = false;
        f.input.value = '';
        setStatus(f, '', '');
      });
    }

    function showDone(name) {
      const first = name.split(/\s+/)[0];
      forms.forEach((f) => {
        f.form.hidden = true;
        setStatus(f, 'ok', `You're on the list, ${first}. See you on the 26th!`);
        const again = document.createElement('button');
        again.type = 'button';
        again.className = 'rsvp-again';
        again.textContent = 'RSVP for another brother';
        again.addEventListener('click', () => { reset(); f.input.focus(); });
        f.status.append(document.createElement('br'), again);
      });
    }

    const previous = store.get(RSVP_KEY);
    if (previous) showDone(previous);

    forms.forEach((f) => {
      f.form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = f.input.value.replace(/\s+/g, ' ').trim();

        if (name.length < 2) {
          setStatus(f, 'err', 'Please type your name first.');
          f.input.focus();
          return;
        }

        if (!RSVP_ENDPOINT) {
          setStatus(f, 'err', "RSVPs aren't connected yet. Let the host know!");
          return;
        }

        f.btn.disabled = true;
        f.btn.textContent = 'Sending…';
        setStatus(f, '', '');

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);

        try {
          // Google Apps Script doesn't send CORS headers, so this is a "fire and forget" POST.
          await fetch(RSVP_ENDPOINT, {
            method: 'POST',
            mode: 'no-cors',
            body: new URLSearchParams({ name }),
            signal: controller.signal,
          });
          store.set(RSVP_KEY, name);
          showDone(name);
        } catch (err) {
          setStatus(f, 'err', "Couldn't send that. Check your connection and try again.");
        } finally {
          clearTimeout(timeout);
          f.btn.disabled = false;
          f.btn.textContent = f.label;
        }
      });
    });
  }

  /* ==========================================================
     PAGE LAST UPDATED
     Shows the time of the latest commit to the GitHub repo, so it stays
     current on every push. If GitHub can't be reached, the time already in
     the page stays.
     ========================================================== */

  async function initLastUpdated() {
    const el = document.getElementById('last-updated');
    if (!el) return;
    try {
      const res = await fetch('https://api.github.com/repos/slycann/2026-alpha-xi-christmas/commits?per_page=1', {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) return;
      const [latest] = await res.json();
      const when = new Date(latest.commit.committer.date);
      if (Number.isNaN(when.getTime())) return;
      el.dateTime = when.toISOString();
      el.textContent = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Los_Angeles',
        month: 'short', day: 'numeric', year: 'numeric',
        hour: 'numeric', minute: '2-digit',
      }).format(when) + ' PT';
    } catch (err) { /* keep the time already in the page */ }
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
    initCountdown();
    initRsvp();
    initLastUpdated();
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildLights, 150);
    });
  }

  track('Page view');
  initSnow();
  initGate();
})();
