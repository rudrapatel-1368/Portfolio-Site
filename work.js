/* The Work page: a wheel of projects, a grid ("Bento") view, and one page per project. */
{
  /* ---------- 1. Your projects. To add one, add a line here and an <article> in work.html ---------- */
  const projects = [
    { id: 'sage', name: 'SAGE', tags: 'Physics / Python / In progress', draw: true },
    { id: 'parse', name: 'PARSE', tags: 'AI / Backend / Live app', img: 'img/parse.webp' },
    { id: 'hajri-mitra', name: 'Hajri Mitra', tags: 'AI / Hackathon / 4th place', img: 'img/hajri.webp' },
  ];
  const SLOTS = 9; // cards around the wheel; the projects repeat to fill it

  const $ = (id) => document.getElementById(id);
  const body = document.body, wheel = $('wheel'), canvas = $('canvas'), ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mod = (n, m) => ((n % m) + m) % m;

  /* ---------- 2. Card pictures ---------- */
  // SAGE's picture is live: the star moves on its real orbit (the maths is in orbit.js).
  // The parts that never change are drawn once and kept, so each update is only a line and two dots.
  const orbit = (W, H, base) => {
    const s = Math.min(H / 236, W / 206), u = s / 3.4; // u keeps lines in proportion
    const X = (p) => W / 2 + (p.x - 16) * s, Y = (p) => H / 2 + (p.y + 79) * s;
    const trace = (g, pts) => { g.beginPath(); pts.forEach((p) => g.lineTo(X(p), Y(p))); g.stroke(); };
    const still = sheet(W, H), b = still.getContext('2d');
    if (base) base(b); // rounded corners, for the wheel
    b.fillStyle = '#14181B'; b.fillRect(0, 0, W, H);
    b.fillStyle = '#96A3B8';
    for (let i = 1; i < 70; i++) { b.beginPath(); b.arc(((i * 7919) % 1268) / 1268 * W, ((i * 104729) % 800) / 800 * H, (0.8 + (i % 3) * 0.7) * u, 0, 7); b.fill(); }
    b.lineJoin = 'round'; b.strokeStyle = '#4F585D'; b.lineWidth = 2 * u; trace(b, s2.path);
    return (g, time) => {
      const now = s2.at((time / 1400) % s2.P);
      g.clearRect(0, 0, W, H); g.drawImage(still, 0, 0);
      g.lineJoin = 'round'; g.strokeStyle = '#7FB2FF'; g.lineWidth = 6 * u; trace(g, [...s2.path.filter((p) => p.years < now.years), now]);
      g.strokeStyle = '#E4E8E8'; g.lineWidth = 4 * u; g.beginPath(); g.arc(X({ x: 0 }), Y({ y: 0 }), 9 * u, 0, 7); g.stroke();
      g.fillStyle = '#FF8573'; g.beginPath(); g.arc(X(now), Y(now), 17 * u, 0, 7); g.fill();
    };
  };
  const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const corners = (g, w, h, r) => { // only the inside of a rounded card can be drawn on from here
    g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath(); g.clip();
  };
  const live = projects.find((p) => p.draw);
  projects.forEach((p) => {
    if (p.draw) return;
    p.photo = new Image();
    p.photo.onload = () => { cut(p); dirty = true; };
    p.photo.src = p.img;
  });
  // Each picture is cut once to the exact size it has on screen, corners included.
  const cut = (p) => {
    if (!pw || (!p.draw && !p.photo.naturalWidth)) return;
    p.pic = sheet(pw, ph);
    const g = p.pic.getContext('2d'), round = (c) => corners(c, pw, ph, 12 * d);
    if (p.draw) { p.update = orbit(pw, ph, round); p.update(g, clock); return; }
    g.imageSmoothingQuality = 'high'; round(g); g.drawImage(p.photo, 0, 0, pw, ph);
  };

  /* ---------- 3. The wheel ---------- */
  // Sizes ending in w or h are in CSS pixels, except pw and ph (one card) and HD (the canvas), which are screen pixels.
  let H = 0, HD = 0, cw = 0, ch = 0, cx = 0, cy = 0, pw = 0, ph = 0, d = 1, dirty = true, clock = 6000, drawn = 0;
  let pos = calm ? 0 : -3, target = 0, speed = 0, bend = 0, settled = 0, idle = 0, shown = -1, view = '';

  // 0 is full quality. It goes up by itself on a device that can't keep up: softer first, then flat cards.
  let level = (navigator.deviceMemory || 8) <= 3 ? 1 : 0;
  try { level = Math.max(level, +sessionStorage.getItem('wheel-level') || 0); } catch {}

  const size = () => {
    const r = wheel.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const phone = r.width < 820, side = parseFloat(getComputedStyle($('head')).paddingLeft);
    d = Math.min(devicePixelRatio || 1, [2, 1.5, 1.25][level]);
    H = r.height;
    cw = phone ? r.width - side * 2 : Math.min(r.width * 0.52, H * 0.6 * 1.585);
    ch = cw / 1.585; cx = side + cw / 2; cy = phone ? H * 0.46 : H * 0.55;
    const w = Math.round(cw * d), h = Math.round(ch * d), tall = Math.round(H * d);
    if (w !== pw || h !== ph) { pw = w; ph = h; projects.forEach(cut); }
    if (canvas.width !== pw || HD !== tall) { canvas.width = pw; canvas.height = HD = tall; } // only as wide as a card
    Object.assign(canvas.style, { left: `${side}px`, width: `${pw / d}px`, height: `${HD / d}px` });
    $('cap').style.top = phone ? '' : `${cy}px`;
    Object.assign($('glow').style, { left: `${side}px`, top: `${cy - ch / 2}px`, width: `${cw}px`, height: `${ch}px` });
    paint();
  };

  // A point s along the strip of cards. Flat when k = 0; as k grows the strip curls into a circle.
  const place = (s, k) => {
    const y = Math.sin(k * s) / k, z = (Math.cos(k * s) - 1) / k, eye = cw * 0.65, zoom = eye / (eye - z);
    return { y: cy + y * zoom, zoom, z };
  };
  const card = (pic, s0, k) => {
    if (!pic) return;
    if (!k) { // resting: one crisp picture
      const y = Math.round((cy + s0) * d - ph / 2);
      if (y < HD && y + ph > 0) ctx.drawImage(pic, 0, y);
      return;
    }
    // moving: thin rows, each placed on the curve. Rows start and end on whole screen pixels, so no gaps show between them.
    // Past the angle "edge" the strip turns away behind itself, where nothing would be seen, so it isn't drawn.
    const eye = cw * 0.65, edge = Math.acos(1 / (1 + eye * k)) / k + 1;
    if (Math.abs(s0) - ch / 2 > edge) return;
    const rows = Math.ceil(ph / (level ? 5 : 4));
    let a = place(s0 - ch / 2, k), ay = Math.round(a.y * d), from = 0;
    for (let j = 1; j <= rows; j++) {
      const b = place(s0 - ch / 2 + (j / rows) * ch, k), by = Math.round(b.y * d), to = Math.round((j / rows) * ph);
      const at = Math.abs(s0 - ch / 2 + ((j - 0.5) / rows) * ch), top = Math.min(ay, by), tall = Math.abs(by - ay);
      if (tall && at < edge && top < HD && top + tall > 0) {
        const w = pw * (a.zoom + b.zoom) / 2;
        ctx.drawImage(pic, 0, from, pw, to - from, (pw - w) / 2, top, w, tall);
      }
      a = b; ay = by; from = to;
    }
  };
  const paint = () => {
    ctx.clearRect(0, 0, pw, HD);
    const pitch = ch * 1.075, k = level > 1 ? 0 : bend * ((2 * Math.PI) / (SLOTS * pitch)), mid = Math.round(pos), half = k ? (SLOTS - 1) / 2 : 2;
    const cards = [];
    for (let i = mid - half; i <= mid + half; i++) {
      const s = (i - pos) * pitch;
      cards.push({ i, s, z: k ? place(s, k).z : 0 });
    }
    cards.sort((p, q) => p.z - q.z).forEach((c) => card(projects[mod(c.i, projects.length)].pic, c.s, k)); // far ones first
    dirty = false;
  };

  /* ---------- 4. The title. With a mouse it breaks into blobs and re-forms; on touch screens and in Safari, where that is slow, it fades ---------- */
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches, safari = /^((?!chrome|chromium|android).)*safari/i.test(navigator.userAgent);
  const melt = (el, id, from, to, ms, wait = 0) => {
    clearTimeout(el.t); cancelAnimationFrame(el.r);
    if (calm || !fine || safari || level) {
      el.style.filter = ''; el.style.transition = calm ? '' : `opacity ${to ? 120 : 260}ms ${wait / 2}ms`; el.style.opacity = to ? 0 : 1;
      return;
    }
    const blur = $(id).firstElementChild;
    el.style.transition = '';
    el.t = setTimeout(() => {
      const t0 = performance.now();
      el.style.filter = `url(#${id})`;
      const step = (n) => {
        const k = Math.max(0, Math.min(1, (n - t0) / ms)), e = 1 - (1 - k) ** 2;
        blur.setAttribute('stdDeviation', from + (to - from) * e);
        el.style.opacity = 1;
        if (k < 1) el.r = requestAnimationFrame(step);
        else if (to) el.style.opacity = 0;
        else el.style.filter = '';
      };
      step(t0);
    }, wait);
  };
  const title = $('name'), tags = $('tags');
  const caption = () => {
    const near = Math.round(pos), calmNow = Math.abs(speed) < 0.9 && Math.abs(pos - near) < 0.2;
    if (calmNow && shown < 0) {
      shown = mod(near, projects.length);
      const p = projects[shown];
      title.textContent = p.name; tags.textContent = p.tags; $('cap').href = `#${p.id}`;
      melt(title, 'goo1', 14, 0, 520); melt(tags, 'goo2', 5, 0, 420, 160);
    } else if (!calmNow && shown >= 0) {
      shown = -1;
      melt(title, 'goo1', 0, 14, 200); melt(tags, 'goo2', 0, 5, 140);
    }
  };

  /* ---------- 5. Motion ---------- */
  const settle = () => { // always land on a card, and always move at least one
    const far = target - settled;
    let n = Math.round(far);
    if (!n && Math.abs(far) > 0.08) n = Math.sign(far);
    target = settled += n;
  };
  const go = (n) => { clearTimeout(idle); target = settled = Math.round(target) + n; };
  let last = 0, slow = 0, count = 0;
  const frame = (t) => {
    requestAnimationFrame(frame);
    const gap = t - last; last = t;
    if (view === 'project' || document.hidden) return;
    clock = t + 6000;
    if (view === 'bento') { if (tile && t - drawn > 30) { drawn = t; tile(mini.getContext('2d'), clock); } return; }

    if (calm) { if (pos !== target) { pos = target; dirty = true; } }
    else if (pos !== target || speed || bend) {
      // Small fixed steps: the wheel takes the same time to turn on a slow phone as on a fast laptop.
      for (let left = Math.min(0.1, Math.max(0.001, gap / 1000)); left > 0; left -= 1 / 120) {
        const dt = Math.min(left, 1 / 120);
        speed += ((target - pos) * 62 - speed * 13.5) * dt;
        pos += speed * dt;
        const want = Math.min(1, Math.abs(speed) / 3);
        bend += (want - bend) * Math.min(1, dt * (want > bend ? 11 : 5));
      }
      if (bend < 0.004 && Math.abs(speed) < 0.012) bend = 0;
      if (Math.abs(target - pos) < 0.0004 && Math.abs(speed) < 0.002) { pos = target; speed = 0; }
      dirty = true;
      if (gap < 250) { count++; slow += gap; }
    } else {
      // At rest: the only time it's safe to change quality without a visible jump.
      if (count > 40) {
        if (slow / count > 24 && level < 2) { level++; pw = 0; try { sessionStorage.setItem('wheel-level', level); } catch {} size(); }
        count = slow = 0;
      }
      if (live.update && t - drawn > 30) { drawn = t; live.update(live.pic.getContext('2d'), clock); dirty = true; } // the star only moves while the wheel is still
    }
    if (dirty) paint();
    caption();
    if (wheel.classList.contains('over')) {
      const e = Math.min(1, gap / 70);
      lx += (mx - lx) * e; ly += (my - ly) * e;
      $('label').style.transform = `translate(${lx + 16}px, ${ly + 12}px)`;
    } else { lx = mx; ly = my; }
  };

  /* ---------- 6. Mouse, touch and keys ---------- */
  let mx = 0, my = 0, lx = 0, ly = 0, drag = null, moved = 0;
  const hit = () => { // which card is under the pointer: -1 above, 0 front, 1 below
    if (Math.abs(mx - cx) > cw / 2) return null;
    const n = (my - cy) / (ch * 1.075), r = Math.round(n);
    return Math.abs(r) < 2 && Math.abs(n - r) < 0.47 ? r : null;
  };
  addEventListener('wheel', (e) => {
    if (view !== 'wheel' || e.ctrlKey) return;
    e.preventDefault();
    target += Math.max(-1.2, Math.min(1.2, (e.deltaY * (e.deltaMode ? 30 : 1)) / 420));
    clearTimeout(idle); idle = setTimeout(settle, 110);
  }, { passive: false });
  const point = (e) => {
    const r = wheel.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    if (e.pointerType !== 'mouse') return;
    const h = e.target.closest('#cap') ? null : hit();
    wheel.classList.toggle('over', h === 0 && !drag);
    canvas.style.cursor = h === null ? '' : 'pointer';
    $('glow').style.setProperty('--x', `${mx - cx + cw / 2}px`);
    $('glow').style.setProperty('--y', `${my - cy + ch / 2}px`);
  };
  // The whole area can be swiped, not just the cards.
  wheel.addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary) return;
    point(e); clearTimeout(idle);
    drag = { id: e.pointerId, y: e.clientY, from: target, cap: e.target.closest('#cap'), at: e.timeStamp, ly: e.clientY, v: 0 }; moved = 0;
  });
  wheel.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) {
      const far = drag.y - e.clientY, ms = e.timeStamp - drag.at;
      if (moved <= 6 && Math.abs(far) > 6) wheel.setPointerCapture(e.pointerId);
      moved = Math.max(moved, Math.abs(far)); target = drag.from + far / (ch * 0.7);
      if (ms > 0) { drag.v = drag.v * 0.6 + ((drag.ly - e.clientY) / ms) * 0.4; drag.at = e.timeStamp; drag.ly = e.clientY; }
    }
    point(e);
  });
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { v, cap, at } = drag; drag = null;
    if (moved > 6) { // a quick flick carries on a little
      if (e.timeStamp - at < 80) target += Math.max(-1.5, Math.min(1.5, (v * 160) / ch));
      return settle();
    }
    target = settled;
    if (cap) return; // it's a link, so it opens by itself
    const h = e.type === 'pointerup' ? hit() : null;
    if (h === 0) location.hash = projects[mod(settled, projects.length)].id; else if (h) go(h);
  };
  wheel.addEventListener('pointerup', up); wheel.addEventListener('pointercancel', up);
  wheel.addEventListener('pointerleave', () => wheel.classList.remove('over'));
  wheel.addEventListener('dragstart', (e) => e.preventDefault());
  $('cap').addEventListener('click', (e) => { if (moved > 6 && e.detail) e.preventDefault(); }); // that was a swipe, not a tap
  addEventListener('keydown', (e) => {
    if (view !== 'wheel' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
  });

  /* ---------- 7. Bento view ---------- */
  $('bento').innerHTML = projects.map((p, i) => `<a class="b" href="#${p.id}" style="--i:${i}"><span class="shot">${
    p.draw ? '<canvas width="1268" height="800"></canvas>' : `<img src="${p.img}" alt="">`}</span><span class="row"><b>${p.name}</b><span>${p.tags}</span></span></a>`).join('');
  // SAGE's tile is drawn at whatever shape the tile is, so the whole orbit always fits.
  const mini = $('bento').querySelector('canvas');
  let tile = null;
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 2);
    if (!mini.clientWidth) return;
    mini.width = Math.round(mini.clientWidth * d); mini.height = Math.round(mini.clientHeight * d);
    tile = orbit(mini.width, mini.height); tile(mini.getContext('2d'), clock);
  }).observe(mini);
  $('bento').addEventListener('pointermove', (e) => {
    const s = e.target.closest('.b')?.firstElementChild;
    if (!s) return;
    const r = s.getBoundingClientRect();
    s.style.setProperty('--x', `${e.clientX - r.left}px`); s.style.setProperty('--y', `${e.clientY - r.top}px`);
  });

  /* ---------- 8. Which view is showing ---------- */
  let home = calm ? 'bento' : 'wheel';
  try { home = sessionStorage.getItem('work-view') || home; } catch {}
  const show = () => {
    const id = location.hash.slice(1), p = projects.findIndex((q) => q.id === id);
    const before = view;
    view = p >= 0 ? 'project' : home;
    body.dataset.view = view;
    document.querySelectorAll('#details > article').forEach((a) => { a.hidden = a.id !== id; });
    document.querySelectorAll('#views button').forEach((b) => b.setAttribute('aria-pressed', b.value === view));
    document.title = p >= 0 ? `${projects[p].name}, Rudra Patel` : 'Work, Rudra Patel';
    if (p >= 0 && before !== 'wheel') { pos = target = settled = p; speed = bend = 0; dirty = true; } // so "All work" returns to this project
    scrollTo(0, 0);
    size();
    if (p >= 0 && before) $('back').firstElementChild.focus({ preventScroll: true }); // keyboard users land at the top of the project
  };
  $('views').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.value;
    if (!v) return;
    home = v;
    try { sessionStorage.setItem('work-view', v); } catch {}
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    show();
  });
  addEventListener('hashchange', show);
  new ResizeObserver(size).observe(wheel);
  body.classList.add('js');
  show();
  requestAnimationFrame(frame);
}
