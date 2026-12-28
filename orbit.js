/* S2's orbit around Sgr A*, as seen on the sky from Earth. */
{
  /* ---------- 1. The measured orbit (GRAVITY Collaboration 2021, Table 2) ---------- */
  const rad = Math.PI / 180;
  const a = 124.982;          // size of the orbit on the sky, milliarcseconds
  const e = 0.884215;         // eccentricity: 0 is a circle, 1 never comes back
  const inc = 134.685 * rad;  // tilt
  const w = 66.259 * rad;     // where in the orbit the closest point is
  const node = 227.175 * rad; // direction of the tilt
  const P = 16.0458;          // years per orbit
  const T0 = 2018.37899;      // date of closest approach
  const AU = a * 8.2749;      // orbit size in astronomical units (distance 8274.9 parsecs)
  const KMS = 4.74047;        // 1 AU per year in km/s

  /* ---------- 2. The physics ---------- */
  // Kepler's equation, M = E - e sin E, has no direct solution, so use Newton's method.
  const solveE = (M) => {
    let E = Math.PI;
    for (let k = 0; k < 50; k++) {
      const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-10) break;
    }
    return E;
  };
  // Tilt the flat ellipse into the plane of the sky.
  const A = Math.cos(w) * Math.cos(node) - Math.sin(w) * Math.sin(node) * Math.cos(inc);
  const B = Math.cos(w) * Math.sin(node) + Math.sin(w) * Math.cos(node) * Math.cos(inc);
  const F = -Math.sin(w) * Math.cos(node) - Math.cos(w) * Math.sin(node) * Math.cos(inc);
  const G = -Math.sin(w) * Math.sin(node) + Math.cos(w) * Math.cos(node) * Math.cos(inc);
  const root = Math.sqrt(1 - e * e);
  const K = (2 * Math.PI * AU * KMS * Math.sin(inc)) / (P * root);

  const atE = (E) => {
    const X = a * (Math.cos(E) - e), Y = a * root * Math.sin(E);
    const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
    const r = AU * (1 - e * Math.cos(E));
    return {
      x: -(B * X + G * Y),   // east is left on sky maps
      y: -(A * X + F * Y),   // north is up
      r,                     // distance from the black hole, AU
      speed: ((2 * Math.PI * AU) / P) * KMS * Math.sqrt((2 * AU) / r - 1),
      away: K * (Math.cos(w + nu) + e * Math.cos(w)), // km/s, positive = away from us
      years: ((E - e * Math.sin(E)) / (2 * Math.PI)) * P,
    };
  };

  /* ---------- 3. Drawing ---------- */
  const $ = (id) => document.getElementById(id);
  const sky = $('sky'), time = $('time');
  const N = 360, path = Array.from({ length: N + 1 }, (_, k) => atE((k / N) * 2 * Math.PI));
  window.s2 = { P, path, at: (t) => atE(solveE((t / P) * 2 * Math.PI)) }; // used by the Work wheel
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots = Array.from({ length: 50 }, () => [-78 + rnd() * 186, -183 + rnd() * 208])
    .filter(([x, y]) => !(Math.abs(x) < 26 && y > -22 && y < 6) && !(x > 30 && y > 6) && !(x > 25 && x < 85 && y > -182 && y < -160)); // keep labels clear
  const dots = spots.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.35 + rnd() * 0.75).toFixed(2)}" fill="currentColor"/>`).join('');
  const line = 'M' + path.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('L');
  const bar = 500 / 8.2749;
  sky.innerHTML = `${dots}<path d="${line}" fill="none" style="stroke:var(--line)" stroke-width="1"/><path id="done" fill="none" stroke="#7FB2FF" stroke-width="2.6"/>
    <circle r="3.4" style="fill:var(--plate)" stroke="currentColor" stroke-width="1.6"/><text x="8" y="-9" text-anchor="middle">Black hole</text>
    <path d="M${108 - bar} 22v4h${bar}v-4" fill="none" stroke="currentColor" stroke-width=".7"/><text x="108" y="19" text-anchor="end">500 × Earth to Sun</text>
    <g class="star" id="star"><circle r="13" fill="transparent"/><circle r="5.4" fill="#FF8573"/><text id="tag" x="10" y="1.8">S2</text></g>`;
  const fit = () => sky.clientWidth && sky.querySelectorAll('text').forEach((t) => t.setAttribute('font-size', (sky.clientWidth < 500 ? 13 : 15) / Math.min(sky.clientWidth / 188, sky.clientHeight / 211)));
  new ResizeObserver(fit).observe(sky);
  fit();

  /* ---------- 4. Time ---------- */
  const now = () => {
    const d = new Date(), y = d.getFullYear(), s = new Date(y, 0, 1);
    return y + (d - s) / (new Date(y + 1, 0, 1) - s);
  };
  const start = T0 + P * Math.floor((now() - T0) / P); // the lap S2 is on now
  time.min = 0;
  time.max = P;
  const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
  const num = (v) => Math.round(v).toLocaleString('en-GB');

  const show = (t) => {
    const s = atE(solveE((t / P) * 2 * Math.PI));
    const yr = start + t, whole = Math.floor(yr);
    const label = month.format(new Date(whole, 0, 1 + (yr - whole) * 365));
    time.value = t;
    time.style.setProperty('--p', `${(t / P) * 100}%`);
    // blue: the path covered since the closest approach
    $('done').setAttribute('d', 'M' + [...path.filter((p) => p.years < t), s].map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('L'));
    $('date').textContent = label;
    $('star').setAttribute('transform', `translate(${s.x} ${s.y})`);
    const isNow = Math.abs(yr - now()) < 0.03;
    $('tag').textContent = isNow ? 'S2, today' : 'S2';
    const read = $('read'), b = document.createElement('b');
    b.textContent = `${num(Math.abs(s.away))} km/s ${s.away < 0 ? 'towards' : 'away from'} us`;
    read.replaceChildren(`Moving at ${num(s.speed)} km/s, `, b, `. It is ${num(s.r)} times further from the black hole than Earth is from the Sun.`);
    time.setAttribute('aria-valuetext', `${label}, ${b.textContent}`);
  };

  /* ---------- 5. Controls ---------- */
  let raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; $('play').textContent = 'Play one orbit'; };
  const run = (from, length, ms, ease = (k) => k) => {
    stop();
    const t0 = performance.now();
    const step = (n) => {
      const k = Math.max(0, Math.min(1, (n - t0) / ms));
      show((from + length * ease(k)) % P);
      if (k < 1) raf = requestAnimationFrame(step); else stop();
    };
    raf = requestAnimationFrame(step);
  };
  const todayT = () => now() - start;
  time.addEventListener('input', () => { stop(); show(+time.value); });
  $('today').addEventListener('click', () => { stop(); show(todayT()); });
  $('play').addEventListener('click', () => {
    if (raf) return stop();
    run(+time.value, P, 14000);
    $('play').textContent = 'Pause';
  });
  const star = $('star');
  star.addEventListener('pointerdown', (ev) => { stop(); star.setPointerCapture(ev.pointerId); ev.preventDefault(); });
  star.addEventListener('pointermove', (ev) => {
    if (!star.hasPointerCapture(ev.pointerId)) return;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(sky.getScreenCTM().inverse());
    let best = path[0], d = Infinity;
    for (const q of path) { const h = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (h < d) { d = h; best = q; } }
    show(Math.min(best.years, P - 0.001));
  });

  show(todayT());
  // One opening move, the first time the orbit scrolls into view:
  // S2 swings from its closest approach to where it is today.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seen = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      seen.disconnect();
      run(0, todayT(), 2600, (k) => 1 - (1 - k) ** 3);
    }, { threshold: 0.5 });
    seen.observe(sky);
  }
}
