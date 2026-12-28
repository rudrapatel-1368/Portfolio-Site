/* Hajri Mitra: a pretend attendance register that runs the app's four warning rules.
   Nine school weeks, Monday to Saturday. The last square, bottom right, is today. */
{
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], WEEKS = 9, N = WEEKS * 6;
  const absent = new Array(N).fill(false); // day n is in week floor(n / 6), on weekday n % 6
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pct = (r) => `${Math.round(r * 100)}%`;
  const rate = (from, to) => absent.slice(from, to).filter((a) => !a).length / (to - from);

  /* ---------- 1. The rules, with the app's default limits ---------- */
  const check = () => {
    const base = rate(0, 36), recent = rate(36, N); // six weeks before, last three weeks
    const weeks = Array.from({ length: WEEKS }, (_, w) => rate(w * 6, w * 6 + 6));
    const total = absent.filter(Boolean).length, why = [], proof = new Set();
    const mark = (test) => absent.forEach((a, n) => { if (a && test(n)) proof.add(n); });

    let streak = 0;
    while (streak < N && absent[N - 1 - streak]) streak++;
    if (streak >= 3) { why.push(`Absent ${streak} school days in a row, up to today.`); mark((n) => n >= N - streak); }

    const perDay = DAYS.map((_, d) => absent.filter((a, n) => a && n % 6 === d).length);
    const most = Math.max(...perDay), day = perDay.indexOf(most);
    if (most >= 4 && most / total >= 0.6) { why.push(`${most} of ${total} absences fall on a ${DAYS[day]}.`); mark((n) => n % 6 === day); }

    if (base - recent >= 0.2 && recent <= 0.75) { why.push(`Down from ${pct(base)} to ${pct(recent)} in the last three weeks.`); mark((n) => n >= 36); }

    // slope of the best straight line through the last five weeks
    const y = weeks.slice(4), mean = y.reduce((a, b) => a + b) / 5;
    const slope = y.reduce((sum, v, i) => sum + (i - 2) * (v - mean), 0) / 10;
    const falls = y.slice(1).filter((v, i) => v < y[i] - 1e-9).length;
    if (slope <= -0.06 && falls >= 3 && base - recent >= 0.15) { why.push(`Slipping steadily, about ${Math.round(-slope * 100)} points a week.`); mark((n) => n >= 24); }

    let hint = total ? 'A few absences, but no pattern. The app stays quiet.' : 'Full attendance. Mark some days absent and see what it notices.';
    if (streak === 2) hint = 'Two days in a row. One more and it will speak up.';
    else if (most === 3 && 4 / (total + 1) >= 0.6) hint = `Three ${DAYS[day]}s. One more and it will speak up.`;
    return { base, recent, weeks, why, proof, hint, day: most >= 4 && most / total >= 0.6 ? day : -1, priority: streak >= 3 || why.length > 1 ? 1 : 2 };
  };

  /* ---------- 2. Drawing ---------- */
  const grid = $('days');
  grid.innerHTML = DAYS.map((d, r) => `<span class="day">${d.slice(0, 3)}</span>` + Array.from({ length: WEEKS }, (_, w) =>
    `<button type="button" data-n="${w * 6 + r}" tabindex="-1"></button>`).join('')).join('');
  const cells = [...grid.querySelectorAll('button')].sort((a, b) => a.dataset.n - b.dataset.n), names = [...grid.querySelectorAll('.day')];
  let at = N - 1;
  cells[at].tabIndex = 0;

  const draw = () => {
    const r = check();
    cells.forEach((c, n) => {
      c.textContent = absent[n] ? 'A' : 'P';
      c.className = absent[n] ? (r.proof.has(n) ? 'a proof' : 'a') : '';
      c.setAttribute('aria-label', `${n === N - 1 ? 'Today, ' : ''}${DAYS[n % 6]}, week ${Math.floor(n / 6) + 1}: ${absent[n] ? 'absent' : 'present'}`);
    });
    names.forEach((e, d) => e.classList.toggle('mark', d === r.day));
    $('base').textContent = pct(r.base); $('recent').textContent = pct(r.recent);
    $('trend').setAttribute('points', r.weeks.map((v, w) => `${w * 100 + 50},${96 - v * 88}`).join(' '));
    $('alert').classList.toggle('on', r.why.length > 0);
    $('verdict').textContent = r.why.length ? `Alert, priority ${r.priority} of 3` : 'No alert';
    $('why').innerHTML = (r.why.length ? r.why : [r.hint]).map((t) => `<li>${t}</li>`).join('');
  };

  /* ---------- 3. Marking days: click, drag with a mouse, or arrow keys and space ---------- */
  let brush = null, queue = 0;
  const set = (n, v) => { clearTimeout(queue); absent[n] = v; draw(); };
  const cell = (e) => e.target.closest?.('button[data-n]');
  grid.addEventListener('pointerdown', (e) => {
    const c = cell(e);
    if (!c || e.pointerType !== 'mouse' || e.button) return;
    brush = !absent[c.dataset.n]; set(+c.dataset.n, brush);
  });
  grid.addEventListener('pointerover', (e) => { const c = cell(e); if (c && brush !== null) set(+c.dataset.n, brush); });
  addEventListener('pointerup', () => { brush = null; }); addEventListener('blur', () => { brush = null; });
  grid.addEventListener('click', (e) => { // touch and keyboard; the mouse was handled above
    const c = cell(e);
    if (c && (e.detail === 0 || e.pointerType !== 'mouse')) set(+c.dataset.n, !absent[c.dataset.n]);
  });
  grid.addEventListener('focusin', (e) => { const c = cell(e); if (c) { cells[at].tabIndex = -1; at = +c.dataset.n; c.tabIndex = 0; } });
  grid.addEventListener('keydown', (e) => {
    const d = at % 6, w = Math.floor(at / 6);
    const to = { ArrowUp: d > 0 && at - 1, ArrowDown: d < 5 && at + 1, ArrowLeft: w > 0 && at - 6, ArrowRight: w < WEEKS - 1 && at + 6 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to !== false) cells[to].focus();
  });

  /* ---------- 4. Examples, filled in one day at a time ---------- */
  const examples = {
    mondays: [15, 18, 24, 36, 42, 48],
    week: [10, 50, 51, 52, 53],
    fading: [8, 31, 37, 40, 43, 45, 46, 48, 49, 51, 52],
    clear: [],
  };
  const play = (name) => {
    clearTimeout(queue); absent.fill(false); draw();
    const list = [...examples[name]];
    if (calm) { list.forEach((n) => { absent[n] = true; }); draw(); return; }
    const next = () => { if (!list.length) return; absent[list.shift()] = true; draw(); queue = setTimeout(next, 130); };
    queue = setTimeout(next, 200);
  };
  $('examples').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) play(b.value); });
  draw();
  new IntersectionObserver((seen, watch) => { if (seen[0].isIntersecting) { watch.disconnect(); play('mondays'); } }, { threshold: 0.4 }).observe(grid);
}
