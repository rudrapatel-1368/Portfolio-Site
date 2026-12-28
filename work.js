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
  // SAGE's picture is drawn live: the star moves on its real orbit (the maths is in orbit.js).
  const drawOrbit = (c, time) => {
    const g = c.getContext('2d'), W = c.width, H = c.height, s = Math.min(H / 236, W / 206), u = s / 3.4; // u keeps lines in proportion
    const X = (p) => W / 2 + (p.x - 16) * s, Y = (p) => H / 2 + (p.y + 79) * s;
    g.fillStyle = '#14181B'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#96A3B8';
    for (let i = 1; i < 70; i++) { g.beginPath(); g.arc((i * 7919) % W, (i * 104729) % H, (0.8 + (i % 3) * 0.7) * u, 0, 7); g.fill(); }
    const now = s2.at((time / 1400) % s2.P);
    const trace = (pts) => { g.beginPath(); pts.forEach((p) => g.lineTo(X(p), Y(p))); g.stroke(); };
    g.lineJoin = 'round'; g.strokeStyle = '#4F585D'; g.lineWidth = 2 * u; trace(s2.path);
    g.strokeStyle = '#7FB2FF'; g.lineWidth = 6 * u; trace([...s2.path.filter((p) => p.years < now.years), now]);
    g.strokeStyle = '#E4E8E8'; g.lineWidth = 4 * u; g.beginPath(); g.arc(X({ x: 0 }), Y({ y: 0 }), 9 * u, 0, 7); g.stroke();
    g.fillStyle = '#FF8573'; g.beginPath(); g.arc(X(now), Y(now), 17 * u, 0, 7); g.fill();
  };
  projects.forEach((p) => {
    if (p.draw) {
      p.pic = Object.assign(document.createElement('canvas'), { width: 1268, height: 800 });
      drawOrbit(p.pic, 6000);
    } else {
      p.pic = new Image();
      p.pic.onload = () => { p.ready = true; dirty = true; };
      p.pic.src = p.img;
    }
  });

  /* ---------- 3. The wheel ---------- */
  let W = 0, H = 0, cw = 0, ch = 0, cx = 0, cy = 0, phone = false, dirty = true;
  let pos = calm ? 0 : -3, target = 0, speed = 0, bend = 0, settled = 0, idle = 0, shown = -1, view = '';

  const size = () => {
    const r = wheel.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    W = r.width; H = r.height; phone = W < 820;
    canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    const side = parseFloat(getComputedStyle($('head')).paddingLeft);
    cw = phone ? W - side * 2 : Math.min(W * 0.52, H * 0.6 * 1.585);
    ch = cw / 1.585; cx = side + cw / 2; cy = phone ? H * 0.46 : H * 0.55;
    $('cap').style.top = phone ? '' : `${cy}px`;
    Object.assign($('glow').style, { left: `${side}px`, top: `${cy - ch / 2}px`, width: `${cw}px`, height: `${ch}px` });
    dirty = true;
  };

  // A point s along the strip of cards. Flat when k = 0; as k grows the strip curls into a circle.
  const place = (s, k) => {
    const y = k > 1e-6 ? Math.sin(k * s) / k : s, z = k > 1e-6 ? (Math.cos(k * s) - 1) / k : 0;
    const eye = cw * 0.65, zoom = eye / (eye - z);
    return { y: cy + y * zoom, zoom, z };
  };
  const card = (project, s0, k) => {
    const pic = project.pic, R = 12;
    if (!project.draw && !project.ready) return;
    const pw = pic.width, ph = pic.height;
    if (k < 1e-6) { // resting: one crisp picture
      const y = cy + s0 - ch / 2;
      if (y > H || y + ch < 0) return;
      ctx.save(); ctx.beginPath(); ctx.roundRect(cx - cw / 2, y, cw, ch, R); ctx.clip();
      ctx.drawImage(pic, cx - cw / 2, y, cw, ch); ctx.restore();
      return;
    }
    // moving: thin rows, each placed on the curve
    const rows = Math.ceil(ch / 1.6);
    let a = place(s0 - ch / 2, k);
    for (let j = 0; j < rows; j++) {
      const b = place(s0 - ch / 2 + ((j + 1) / rows) * ch, k);
      const top = Math.min(a.y, b.y), end = Math.max(a.y, b.y);
      if (end > 0 && top < H) {
        const edge = Math.min(j + 0.5, rows - j - 0.5) * (ch / rows);
        const cut = edge < R ? R - Math.sqrt(R * R - (R - edge) ** 2) : 0; // round corners
        const zoom = (a.zoom + b.zoom) / 2, w = (cw - cut * 2) * zoom, sx = (cut / cw) * pw;
        ctx.drawImage(pic, sx, (j / rows) * ph, pw - sx * 2, ph / rows, cx - w / 2, top, w, end - top + 0.6);
      }
      a = b;
    }
  };
  const paint = () => {
    ctx.clearRect(0, 0, W, H);
    const pitch = ch * 1.075, k = bend * ((2 * Math.PI) / (SLOTS * pitch)), mid = Math.round(pos), half = (SLOTS - 1) / 2;
    const cards = [];
    for (let i = mid - half; i <= mid + half; i++) {
      const s = (i - pos) * pitch;
      cards.push({ i, s, z: place(s, k).z });
    }
    cards.sort((p, q) => p.z - q.z).forEach((c) => card(projects[mod(c.i, projects.length)], c.s, k)); // far ones first
  };

  /* ---------- 4. The title, which breaks into blobs and re-forms ---------- */
  const melt = (el, id, from, to, ms, wait = 0) => {
    clearTimeout(el.t); cancelAnimationFrame(el.r);
    if (calm) { el.style.opacity = to ? 0 : 1; return; }
    const blur = $(id).firstElementChild;
    el.t = setTimeout(() => {
      const t0 = performance.now();
      el.style.filter = `url(#${id})`;
      const step = (n) => {
        const k = Math.min(1, (n - t0) / ms), e = 1 - (1 - k) ** 2;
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
    const d = target - settled;
    let n = Math.round(d);
    if (!n && Math.abs(d) > 0.08) n = Math.sign(d);
    target = settled += n;
  };
  const go = (n) => { clearTimeout(idle); target = settled = Math.round(target) + n; };
  let last = 0;
  const frame = (t) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t;
    if (view === 'project' || document.hidden) return;
    if (view === 'bento') { drawOrbit(mini, t + 6000); return; }
    drawOrbit(projects.find((p) => p.draw).pic, t + 6000);
    if (calm) { pos = target; speed = 0; } else {
      speed += ((target - pos) * 62 - speed * 13.5) * dt;
      pos += speed * dt;
      const want = Math.min(1, Math.abs(speed) / 3);
      bend += (want - bend) * Math.min(1, dt * (want > bend ? 11 : 5));
      if (bend < 0.002 && want < 0.002) bend = 0;
      if (Math.abs(target - pos) < 0.0004 && Math.abs(speed) < 0.002) { pos = target; speed = 0; }
    }
    paint(); caption();
    lx += (mx - lx) * Math.min(1, dt * 14); ly += (my - ly) * Math.min(1, dt * 14);
    $('label').style.transform = `translate(${lx + 16}px, ${ly + 12}px)`;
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
    const over = e.pointerType === 'mouse' && hit() === 0 && !drag;
    wheel.classList.toggle('over', over);
    canvas.style.cursor = hit() === null ? '' : 'pointer';
    $('glow').style.setProperty('--x', `${mx - cx + cw / 2}px`);
    $('glow').style.setProperty('--y', `${my - cy + ch / 2}px`);
  };
  canvas.addEventListener('pointerdown', (e) => { point(e); drag = { y: e.clientY, from: target }; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) { const d = drag.y - e.clientY; moved = Math.max(moved, Math.abs(d)); target = drag.from + d / (ch * 0.7); }
    point(e);
  });
  const up = (e) => {
    if (!drag) return;
    drag = null;
    if (moved > 6) return settle();
    target = settled;
    const h = e.type === 'pointerup' ? hit() : null;
    if (h === 0) location.hash = projects[mod(settled, projects.length)].id; else if (h) go(h);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => wheel.classList.remove('over'));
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
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 2);
    if (mini.clientWidth) { mini.width = mini.clientWidth * d; mini.height = mini.clientHeight * d; }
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
    if (p >= 0 && before !== 'wheel') pos = target = settled = p; // so "All work" returns to this project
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
