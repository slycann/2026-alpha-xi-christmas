(() => {
  'use strict';

  /* ==========================================================
     SETTINGS
     ========================================================== */

  // The Google Apps Script web app that reads and writes the party Sheet (see README.md).
  const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwHa0SaYdR874182clxz4TVK1AaElnx6EPtn5oTQuQH7MK3ucUrlOPcnkazmGVVZK8Qyg/exec';

  // New memories send a notification to this ntfy topic (https://ntfy.sh). Anyone who reads this
  // file can see the topic, so if junk starts arriving, change it here and subscribe to the new one
  // in the ntfy app. Set it to '' to turn notifications off.
  const ALERT_TOPIC = 'axi-wall-397a9f418190';

  // SHA-256 of the passcode, so the passcode itself isn't sitting in the page source.
  // To change the passcode, run:  printf 'NEWCODE' | shasum -a 256
  const PASS_HASH = 'a486e5558353d0a590552ea5e0b0ccf4d2d9a1ea92d319b2ad5711e9ba10deb1';

  const UNLOCK_KEY = 'axi22-unlocked';
  const RSVP_KEY = 'axi22-rsvp';   // the name this device RSVP'd with
  const MAX_MEMORY = 600;

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    remove(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };

  /* ==========================================================
     TRAFFIC LOGGING
     Page views, passcode unlocks, and wrong passcodes go to the Apps Script and land
     in the Sheet's "Visits" tab. The visitor ID is a random code saved on the device,
     used only to count unique devices; it's never sent with a memory, so it isn't tied
     to any name. Only visits to the live site are logged.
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
    if (!SCRIPT_URL || window.location.hostname !== TRACK_HOST) return;
    if (store.get(NOTRACK_KEY) === '1') return;
    const device = /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent) ? 'Phone' : 'Computer';
    try {
      fetch(SCRIPT_URL, {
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
        initSite();
        const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
        if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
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
     PHOTOS
     ========================================================== */

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');

  function openPhoto(src, alt) {
    lightboxImg.src = src;
    lightboxImg.alt = alt;
    if (typeof lightbox.showModal === 'function') lightbox.showModal();
  }

  function initPhotos() {
    lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });

    // The main photo and the album photos under it
    document.querySelectorAll('.js-photo').forEach((btn) => {
      const photo = btn.querySelector('img');
      btn.addEventListener('click', () => openPhoto(photo.src, photo.alt));
    });

    initReels();
  }

  function initReels() {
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
          btn.addEventListener('click', () => openPhoto(img.src, 'Brothers at a past Alpha Xi Christmas party'));
          track.appendChild(btn);
        });
      }
    });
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
     MEMORY WALL ↔ GOOGLE SHEET
     Reading:  GET  SCRIPT_URL?action=memories
               → { ok, memories: [{ id, name, memory, at, editedBy, editedAt }] }
     Posting:  POST type=memory with the name, the memory, and device details that
               are saved in the Sheet but never sent back to the page.
     Editing:  POST type=edit with the memory's id, the new text, the text it replaces,
               and the editor's name. The Sheet's Edits tab keeps every version.
     ========================================================== */

  // Broad labels only ("Safari", "iPhone"), not the full browser fingerprint.
  function deviceDetails() {
    const ua = navigator.userAgent;
    const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const first = (pairs) => (pairs.find(([re]) => re.test(ua)) || [null, 'Other'])[1];
    let timezone = '';
    try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* leave blank */ }
    let referrer = '';
    try { referrer = document.referrer ? new URL(document.referrer).hostname : 'Direct link'; } catch (e) { /* leave blank */ }
    return {
      device: iPad || /Tablet/.test(ua) ? 'Tablet' : /Mobi|Android|iPhone|iPod/i.test(ua) ? 'Phone' : 'Computer',
      browser: first([
        [/FBAN|FBAV/, 'Facebook app'], [/Instagram/, 'Instagram app'], [/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'],
        [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari'],
      ]),
      os: iPad ? 'iPadOS' : first([
        [/iPhone|iPod/, 'iOS'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/CrOS/, 'ChromeOS'], [/Macintosh/, 'macOS'], [/Linux/, 'Linux'],
      ]),
      screen: `${window.screen.width}x${window.screen.height}`,
      timezone,
      language: navigator.language || '',
      referrer,
    };
  }

  // Tells the host's phone about a new memory. The memory is already saved by now, so if ntfy
  // can't be reached the visitor isn't bothered with it.
  const alerted = new Set();
  function sendAlert({ id, name, memory }) {
    if (!ALERT_TOPIC || window.location.hostname !== TRACK_HOST || alerted.has(id)) return;
    alerted.add(id);
    try {
      fetch('https://ntfy.sh/', {
        method: 'POST',
        keepalive: true, // still goes out if they close the page right away
        body: JSON.stringify({
          topic: ALERT_TOPIC,
          title: `New memory from ${name}`,
          message: memory,
          tags: ['christmas_tree'],
          click: 'https://slycann.github.io/2026-alpha-xi-christmas/#memories',
        }),
      }).catch(() => {});
    } catch (e) { /* never let an alert break the page */ }
  }

  async function callScript(url, options) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  function initMemories() {
    const form = document.getElementById('memory-form');
    const nameInput = document.getElementById('memory-name');
    const textInput = document.getElementById('memory-text');
    const count = document.getElementById('memory-count');
    const btn = form.querySelector('button[type="submit"]');
    const btnLabel = btn.textContent;
    const status = document.getElementById('memory-status');
    const note = document.getElementById('wall-note');
    const wall = document.getElementById('wall');
    let ready = null; // resolves to true once the Sheet is confirmed ready for memories

    function setStatus(kind, text) {
      status.className = kind ? `memory-status ${kind}` : 'memory-status';
      status.textContent = text;
    }

    function make(tag, className, text) {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text) el.textContent = text; // textContent only: typed text is never run as HTML
      return el;
    }

    // "Dec 29, 1:07 PM", in the visitor's own time zone; the year appears once it's not this year
    function timeText(iso) {
      const when = new Date(iso);
      const options = { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
      if (when.getFullYear() !== new Date().getFullYear()) options.year = 'numeric';
      return new Intl.DateTimeFormat('en-US', options).format(when);
    }

    function card(m, isNew) {
      const li = make('li', isNew ? 'memory is-new' : 'memory');
      const meta = make('p', 'memory-meta');
      meta.append(make('span', 'memory-by', m.name));
      if (m.at) {
        const time = make('time', '', timeText(m.at));
        time.dateTime = m.at;
        meta.append(time);
      }
      if (m.editedBy) meta.append(make('span', '', `edited by ${m.editedBy}${m.editedAt ? `, ${timeText(m.editedAt)}` : ''}`));
      if (m.id) { // older versions of the script don't send an id, and can't take edits
        const edit = make('button', 'memory-edit', 'Edit');
        edit.type = 'button';
        edit.setAttribute('aria-label', `Edit ${m.name}'s memory`);
        edit.addEventListener('click', () => openEditor(li, m));
        meta.append(edit);
      }
      li.append(make('p', 'memory-text', m.memory), meta);
      return li;
    }

    // Anyone can fix a memory; their name is shown on it afterward.
    function openEditor(li, m) {
      const editor = make('form', 'memory-editor');
      editor.noValidate = true;
      const text = make('textarea');
      text.rows = 1;
      text.maxLength = MAX_MEMORY;
      text.value = m.memory;
      text.enterKeyHint = 'send';
      text.setAttribute('aria-label', `${m.name}'s memory`);
      const who = make('input');
      who.type = 'text';
      who.maxLength = 60;
      who.placeholder = 'Your name';
      who.setAttribute('aria-label', 'Edited by (your name)');
      who.autocomplete = 'name';
      const save = make('button', 'btn btn-gold', 'Save');
      save.type = 'submit';
      const cancel = make('button', 'memory-edit', 'Cancel');
      cancel.type = 'button';
      const problem = make('p', 'memory-problem');
      problem.setAttribute('role', 'alert');
      editor.append(text, who, save, cancel, problem);

      const close = (updated) => {
        const next = card(updated, false);
        li.replaceWith(next);
        const again = next.querySelector('.memory-edit');
        if (again) again.focus({ preventScroll: true });
      };
      cancel.addEventListener('click', () => close(m));
      editor.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(m); });
      text.addEventListener('input', () => fit(text));
      sendOnEnter(text, editor);

      editor.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (save.disabled) return;
        const memory = text.value.trim();
        const name = who.value.replace(/\s+/g, ' ').trim();
        if (memory.length < 2) { problem.textContent = "The memory can't be empty."; text.focus(); return; }
        if (memory === m.memory) { close(m); return; }
        if (name.length < 2) { problem.textContent = 'Add your name so people know who made the edit.'; who.focus(); return; }

        save.disabled = true;
        save.textContent = 'Saving…';
        problem.textContent = '';
        try {
          const { device, browser, timezone } = deviceDetails();
          const result = await callScript(SCRIPT_URL, {
            method: 'POST',
            body: new URLSearchParams({ type: 'edit', id: m.id, was: m.memory, memory, editor: name, device, browser, timezone }),
          });
          if (result.ok && result.memory) { close(result.memory); return; }
          problem.textContent = result.error || "That didn't save. Please try again.";
          if (result.memory) { // someone else edited it first: carry on from their version
            m = result.memory;
            text.value = m.memory;
            fit(text);
          }
        } catch (err) {
          problem.textContent = "Couldn't save that. Check your connection and try again.";
        }
        save.disabled = false;
        save.textContent = 'Save';
      });

      li.classList.remove('is-new');
      li.replaceChildren(editor);
      fit(text);
      text.focus();
      text.setSelectionRange(text.value.length, text.value.length);
    }

    // Enter sends; Shift+Enter starts a new line.
    function sendOnEnter(textarea, target) {
      textarea.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
        e.preventDefault();
        target.requestSubmit();
      });
    }

    // Text boxes start as one line and grow with the text.
    function fit(textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight + 2}px`; // + top and bottom border
    }

    // The limit is only mentioned once it's close.
    function fitText() {
      fit(textInput);
      const left = MAX_MEMORY - textInput.value.length;
      count.hidden = left > 100;
      count.textContent = `${left} character${left === 1 ? '' : 's'} left`;
    }

    async function load() {
      note.textContent = 'Loading memories…';
      let data;
      try {
        data = await callScript(`${SCRIPT_URL}?action=memories`);
      } catch (err) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = 'Try again';
        retry.addEventListener('click', () => { ready = load(); });
        note.textContent = "The memories didn't load. ";
        note.append(retry);
        return false;
      }
      // An older version of the script answers without a list, and would file a
      // memory as an RSVP. Keep the form closed until the current one is live.
      if (!data || !Array.isArray(data.memories)) {
        form.hidden = true;
        note.textContent = 'The wall opens soon. Check back shortly to add your memory.';
        return false;
      }
      form.hidden = false;
      wall.replaceChildren(...data.memories.map((m) => card(m, false)));
      note.textContent = data.memories.length ? '' : 'No memories yet. Yours can be the first on the wall.';
      return true;
    }

    textInput.addEventListener('input', fitText);
    window.addEventListener('resize', () => {
      fitText();
      wall.querySelectorAll('textarea').forEach(fit);
    });
    sendOnEnter(textInput, form);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (btn.disabled) return;
      const name = nameInput.value.replace(/\s+/g, ' ').trim();
      const memory = textInput.value.trim();
      if (name.length < 2) { setStatus('err', 'Please add your name.'); nameInput.focus(); return; }
      if (memory.length < 2) { setStatus('err', 'Please add your memory.'); textInput.focus(); return; }

      btn.disabled = true;
      btn.textContent = 'Adding…';
      setStatus('', '');
      try {
        if (!(await ready)) {
          ready = load();
          if (!(await ready)) { if (!form.hidden) setStatus('err', "Couldn't reach the wall. Your memory is still here, so try again in a moment."); return; }
        }
        const result = await callScript(SCRIPT_URL, {
          method: 'POST',
          body: new URLSearchParams({
            type: 'memory', name, memory, rsvp: store.get(RSVP_KEY) || '', website: form.elements.website.value, ...deviceDetails(),
          }),
        });
        if (!result.ok) { setStatus('err', result.error || "That didn't go through. Please try again."); return; }
        if (result.memory) sendAlert(result.memory);
        note.textContent = '';
        wall.prepend(card(result.memory || { name, memory, at: new Date().toISOString() }, true));
        textInput.value = '';
        fitText();
        setStatus('ok', `Thank you, ${name.split(' ')[0]}. Your memory is on the wall.`);
      } catch (err) {
        setStatus('err', "Couldn't send that. Check your connection and try again.");
      } finally {
        btn.disabled = false;
        btn.textContent = btnLabel;
      }
    });

    ready = load();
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
    initPhotos();
    buildLights();
    initMemories();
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
