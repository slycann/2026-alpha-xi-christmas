(() => {
  'use strict';

  // The rules are read from the chart's table (data-weekday / data-offset),
  // so editing a row there updates everything on the page.
  const rows = Array.from(document.querySelectorAll('#rules tr'));
  const offsetFor = new Map(rows.map((tr) => [Number(tr.dataset.weekday), Number(tr.dataset.offset)]));

  // UTC keeps the weekday the same no matter where the visitor is.
  const christmas = (year) => new Date(Date.UTC(year, 11, 25));
  const partyDate = (year) => {
    const day = christmas(year);
    return new Date(Date.UTC(year, 11, 25 + offsetFor.get(day.getUTCDay())));
  };
  const format = (date, options) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(date);

  // The next party: this year's until the day after it happens, then next year's.
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const nextYear = partyDate(now.getFullYear()).getTime() >= today ? now.getFullYear() : now.getFullYear() + 1;

  /* ---------- Year picker ---------- */
  const years = document.getElementById('years');
  const why = document.getElementById('answer-why');
  const answer = document.getElementById('answer-date');

  function pick(year) {
    const weekday = christmas(year).getUTCDay();
    why.textContent = `Christmas ${year} is a ${format(christmas(year), { weekday: 'long' })}, so the party is`;
    answer.textContent = format(partyDate(year), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    rows.forEach((tr) => tr.classList.toggle('is-picked', Number(tr.dataset.weekday) === weekday));
    years.querySelectorAll('.year').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.year) === year)));
  }

  for (let year = nextYear; year < nextYear + 8; year++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'year';
    btn.dataset.year = year;
    const label = document.createElement('b');
    label.textContent = year;
    btn.append(label, format(partyDate(year), { weekday: 'short', month: 'short', day: 'numeric' }));
    btn.addEventListener('click', () => pick(year));
    years.appendChild(btn);
  }
  pick(nextYear);

  /* ---------- Hover / focus details on each party marker ---------- */
  const plot = document.getElementById('plot');
  const tip = document.getElementById('tip');

  function showTip(tr, mark) {
    const weekday = Number(tr.dataset.weekday);
    const upcoming = [];
    for (let y = nextYear; upcoming.length < 3; y++) if (christmas(y).getUTCDay() === weekday) upcoming.push(y);
    const strong = document.createElement('b');
    strong.textContent = `Party on ${format(partyDate(upcoming[0]), { weekday: 'long', month: 'long', day: 'numeric' })}`;
    tip.replaceChildren(strong, `Next up: ${upcoming.join(', ')}`);
    tip.hidden = false;
    const box = plot.getBoundingClientRect();
    const m = mark.getBoundingClientRect();
    const left = m.left - box.left + m.width / 2 - tip.offsetWidth / 2;
    tip.style.left = `${Math.max(0, Math.min(left, box.width - tip.offsetWidth))}px`;
    tip.style.top = `${m.top - box.top - tip.offsetHeight - 8}px`;
  }
  const hideTip = () => { tip.hidden = true; };

  rows.forEach((tr) => {
    const mark = tr.querySelector('.party .mark');
    mark.addEventListener('pointerenter', () => showTip(tr, mark));
    mark.addEventListener('pointerleave', hideTip);
    mark.addEventListener('focus', () => showTip(tr, mark));
    mark.addEventListener('blur', hideTip);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });

  /* ---------- String lights ---------- */
  const lights = document.querySelector('.lights');
  const colors = ['#e23b4b', '#f0c64a', '#3fae6a', '#f4ead2', '#e23b4b', '#f0c64a'];
  function buildLights() {
    lights.replaceChildren(...Array.from({ length: Math.ceil(lights.clientWidth / 80) + 1 }, (_, i) => {
      const bulb = document.createElement('span');
      bulb.className = 'bulb';
      bulb.style.left = `${i * 80 + 34.5}px`;
      bulb.style.setProperty('--c', colors[i % colors.length]);
      bulb.style.animationDelay = `${-((i * 0.37) % 2.4)}s`;
      return bulb;
    }));
  }
  buildLights();
  let timer;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(buildLights, 150); });
})();
