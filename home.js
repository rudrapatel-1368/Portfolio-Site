/* Home page movement: the hero, the sentence that fills in and the star field. */

// Links to the first version of this site looked like /#/work. Send them to the right page.
{ const old = location.hash.match(/^#\/(work|about)/); if (old) location.replace(`${old[1]}.html`); }

{
  const $$ = (s) => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Split text so each piece can move ---------- */
  $$('.name h1 span').forEach((w, n) => {
    w.innerHTML = [...w.textContent].map((c, i) => `<i style="--i:${i + n * 5}">${c}</i>`).join('');
  });
  const say = document.querySelector('.fill');
  say.innerHTML = say.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(' ');
  const words = [...say.children];

  /* ---------- 2. Things that follow the scroll ---------- */
  // Positions are measured once, not on every scroll, and work happens at most once per frame.
  const pic = document.querySelector('.hero img');
  let h = 0, sayTop = 0, sayH = 0, queued = false, lit = [];
  const measure = () => { h = innerHeight; const r = say.getBoundingClientRect(); sayTop = r.top + scrollY; sayH = r.height; onScroll(); };
  const move = () => {
    queued = false;
    const y = scrollY;
    if (y <= h) pic.style.transform = `translate3d(0, ${Math.round(y * 0.18)}px, 0)`;
    const top = sayTop - y;
    if (top > h || top + sayH < 0) return;
    const k = (h * 0.86 - top) / (h * 0.42 + sayH * 0.5);
    words.forEach((w, n) => {
      const o = Math.round(Math.max(0.18, Math.min(1, (k * words.length - n) * 0.8 + 0.18)) * 20) / 20;
      if (lit[n] !== o) w.style.opacity = lit[n] = o; // only touch words that changed
    });
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(move); } };
  if (!calm) { addEventListener('scroll', onScroll, { passive: true }); new ResizeObserver(measure).observe(document.body); }

  // The menu gets a dark backing once you leave the top of the page.
  const nav = document.querySelector('.top'), back = () => nav.classList.toggle('back', scrollY > 24);
  addEventListener('scroll', back, { passive: true }); back();

  /* ---------- 3. The star field: real stars around the Milky Way's central black hole ---------- */
  // name, size of orbit ("), eccentricity, tilt, node, argument (degrees), closest approach (year), period (years)
  // From Gillessen et al. 2017, Table 3: https://arxiv.org/abs/1611.09144
  const table = `S2 .1255 .8839 134.18 226.94 65.51 2002.33 16|S1 .595 .556 119.14 342.04 122.3 2001.8 166|S4 .357 .3905 80.33 258.84 290.8 1957.4 77
S6 .6574 .84 87.24 85.07 116.23 2108.61 192|S8 .4047 .8031 74.37 315.43 346.7 1983.64 92.9|S9 .2724 .644 82.41 156.6 150.6 1976.71 51.3
S12 .2987 .8883 33.56 230.1 317.9 1995.59 58.9|S13 .2641 .425 24.7 74.5 245.2 2004.86 49|S14 .2863 .9761 100.59 226.38 334.59 2000.12 55.3
S17 .3559 .397 96.83 191.62 326 1991.19 76.6|S18 .2379 .471 110.67 49.11 349.46 1993.86 41.9|S19 .52 .75 71.96 344.6 155.2 2005.39 135
S21 .219 .764 58.8 259.64 166.4 2027.4 37|S23 .253 .56 48 249 39 2024.7 45.8|S24 .944 .897 103.67 7.93 290 2024.5 331
S29 .428 .728 105.8 161.96 346.5 2025.96 101|S31 .449 .5497 109.03 137.16 308 2018.07 108|S33 .657 .608 60.5 100.1 303.7 1928 192
S38 .1416 .8201 171.1 101.06 17.99 2003.19 19.2|S39 .37 .9236 89.36 159.03 23.3 2000.06 81.1|S42 .95 .567 67.16 196.14 35.8 2008.24 335
S55 .1078 .7209 150.1 325.5 331.5 2009.34 12.8|S60 .3877 .7179 126.87 170.54 29.37 2023.89 87.1|S71 .973 .899 74 35.16 337.8 1695 346
S89 1.081 .639 87.61 238.99 126.4 1783 406|S175 .414 .9867 88.53 326.83 68.52 2009.51 96.2`;
  const D = Math.PI / 180, { sin, cos, sqrt, PI } = Math;
  const stars = table.split(/[|\n]/).map((row) => {
    const [name, ...v] = row.split(' '), [a, e, i, O, w, T, P] = v.map(Number);
    const [ci, si, cO, sO, cw, sw] = [cos(i * D), sin(i * D), cos(O * D), sin(O * D), cos(w * D), sin(w * D)];
    const X = [cw * sO + sw * cO * ci, cw * cO - sw * sO * ci, sw * si]; // along the orbit's long axis
    const Y = [-sw * sO + cw * cO * ci, -sw * cO - cw * sO * ci, cw * si]; // along its short axis
    const at = (E) => { const p = a * (cos(E) - e), q = a * sqrt(1 - e * e) * sin(E); return X.map((x, k) => p * x + q * Y[k]); };
    // Solve Kepler's equation once for 720 moments of the orbit, then just look positions up.
    const N = 720, track = Array.from({ length: N + 1 }, (_, k) => {
      const M = (k / N) * 2 * PI; let E = PI;
      for (let n = 0; n < 30; n++) E -= (E - e * sin(E) - M) / (1 - e * cos(E));
      return at(E);
    });
    const where = (t) => {
      const u = ((((t - T) / P) % 1) + 1) % 1 * N, k = Math.floor(u), f = u - k, p = track[k], q = track[k + 1];
      return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
    };
    return { name, where, ring: Array.from({ length: 65 }, (_, k) => at((k / 64) * 2 * PI)) };
  });
  const c = document.getElementById('stars'), g = c.getContext('2d');
  const view = document.querySelector('.sky-in'); // the black hole is centred here; its sky carries on above and below
  let sharp = 1.5, slow = 0, W, H, V, up, shown = 0, mx = 0, my = 0, rx = 0, ry = 0, year = 2026.99, last = 0, seen = false;
  const size = () => { const d = Math.min(devicePixelRatio || 1, sharp); W = c.clientWidth; H = c.clientHeight; V = view.offsetHeight; up = view.offsetTop; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (calm) draw(0); };
  const out = document.getElementById('year');
  const draw = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; year += dt * 1.5;
    rx += (mx - rx) * 0.05; ry += (my - ry) * 0.05;
    const wide = W > 820, spin = t * 0.00006 + rx * 0.7, tip = 0.25 + ry * 0.5, s = (wide ? V * 0.95 : W * 0.95), ox = wide ? W * 0.66 : W * 0.5, oy = up + (wide ? V * 0.5 : V * 0.36);
    const [cy, sy, cx, sx] = [cos(spin), sin(spin), cos(tip), sin(tip)];
    const flat = ([x, y, z]) => { const X = x * cy + z * sy, Z = z * cy - x * sy, Y = y * cx - Z * sx, q = 2.4 / (2.4 + Y * 0 + Z * cx + y * sx); return [ox - X * s * q, oy - Y * s * q, q]; };
    g.clearRect(0, 0, W, H);
    const line = (pts) => { for (let k = 0; k < pts.length; k++) { const f = flat(pts[k]); k ? g.lineTo(f[0], f[1]) : g.moveTo(f[0], f[1]); } };
    const [s2, ...rest] = stars;
    // All the blue orbits are one line, all the blue tails two, so the browser draws very little.
    g.beginPath(); rest.forEach((st) => line(st.ring)); g.lineWidth = 1; g.strokeStyle = 'rgba(127,178,255,.24)'; g.stroke();
    g.beginPath(); rest.forEach((st) => line([0, 0.5, 1, 1.5, 2].map((b) => st.where(year - b)))); g.strokeStyle = 'rgba(127,178,255,.4)'; g.stroke();
    g.beginPath(); rest.forEach((st) => line([0, 0.4, 0.8].map((b) => st.where(year - b)))); g.lineWidth = 2; g.strokeStyle = 'rgba(127,178,255,.7)'; g.stroke();
    g.beginPath(); g.fillStyle = '#E4E8E8';
    rest.forEach((st) => { const f = flat(st.where(year)); g.moveTo(f[0] + 3, f[1]); g.arc(f[0], f[1], 2.6 * f[2], 0, 7); });
    g.fill();
    g.beginPath(); line(s2.ring); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,133,115,.55)'; g.stroke();
    g.beginPath(); line(Array.from({ length: 10 }, (_, k) => s2.where(year - k * 0.16))); g.lineWidth = 3.5; g.strokeStyle = '#FF8573'; g.stroke();
    const f = flat(s2.where(year));
    g.beginPath(); g.arc(f[0], f[1], 6 * f[2], 0, 7); g.fillStyle = '#FF8573'; g.fill();
    g.font = '500 15px "Schibsted Grotesk", sans-serif'; g.fillText('S2', f[0] + 12, f[1] + 5);
    g.beginPath(); g.arc(ox, oy, 5, 0, 7); g.fillStyle = '#000'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
    const now = Math.floor(year); if (now !== shown) out.textContent = shown = now;
  };
  const loop = (t) => {
    if (!seen) return;
    // If frames keep arriving late, draw fewer pixels rather than stutter.
    const gap = t - last; if (gap < 200) slow = Math.max(0, slow + (gap > 24 ? 1 : -0.5));
    if (slow > 25 && sharp > 0.75) { sharp -= 0.375; slow = 0; size(); }
    draw(t); requestAnimationFrame(loop); };
  new ResizeObserver(size).observe(c);
  if (!calm) {
    new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(loop); }).observe(c);
    addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  }
}
