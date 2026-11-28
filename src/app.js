(() => {
  const { groups, links } = window.ZWD;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };

  /* ---------- theme ---------- */
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : darkQuery.matches;
  const saved = store.get('zwd-theme');
  if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
  $('#themeBtn').addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    store.set('zwd-theme', root.dataset.theme);
  });

  /* ---------- toast and copy ---------- */
  const toast = $('#toast');
  let toastTimer;
  function say(msg) {
    // an open modal dialog sits above everything, so the toast moves inside it
    const open = $('dialog[open]');
    (open || document.body).appendChild(toast);
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }
  function copy(text, done, onFail) {
    const fail = () => { onFail(); say('Copying is blocked here. The text is selected, so copy it by hand.'); };
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(text).then(() => say(done), fail);
  }

  /* ---------- QR dialog ---------- */
  const qr = $('#qr');
  function showQR(i) {
    const l = links[i], rows = l.qr, n = rows.length, q = 4;
    let d = '';
    rows.forEach((row, y) => {
      for (let x = 0; x < n; x++) if (row[x] === '1') d += `M${x + q} ${y + q}h1v1h-1z`;
    });
    $('#qrBox').innerHTML = `<svg viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#ffffff"/><path d="${d}" fill="#070a17"/></svg>`;
    $('#qrTitle').textContent = l.name;
    $('#qrUrl').value = l.url;
    $('#qrOpen').href = l.url;
    qr.dataset.i = i;
    if (!qr.open) qr.showModal();
  }
  const selectUrl = () => { const f = $('#qrUrl'); f.focus(); f.select(); };
  function copyLink(i) {
    copy(links[i].url, `${links[i].name} link copied`, () => { showQR(i); selectUrl(); });
  }
  $('#qrCopy').addEventListener('click', () => copy($('#qrUrl').value, 'Link copied', selectUrl));

  document.addEventListener('click', e => {
    const c = e.target.closest('[data-copy]');
    if (c) return copyLink(+c.dataset.copy);
    const s = e.target.closest('[data-qr]');
    if (s) return showQR(+s.dataset.qr);
    if (e.target.closest('[data-close]')) return e.target.closest('dialog').close();
    if (e.target.tagName === 'DIALOG') e.target.close();
  });

  $('#copyAll').addEventListener('click', () => {
    const text = 'Zero White Dreams\n\n' + groups.map(g =>
      g.title + '\n' + links.filter(l => l.group === g.key).map(l => `${l.name}: ${l.url}`).join('\n')
    ).join('\n\n');
    copy(text, `All ${links.length} links copied`, () => {
      $('#alltext').value = text;
      $('#all').showModal();
      $('#alltext').select();
    });
  });

  /* ---------- search palette ---------- */
  const palette = $('#palette'), input = $('#q'), list = $('#results');
  let hits = [], at = 0;
  const hay = links.map(l => {
    const g = groups.find(g => g.key === l.group);
    return `${l.name} ${l.desc} ${l.url} ${g.word} ${g.title}`.toLowerCase();
  });
  const subseq = (needle, text) => {
    let i = 0;
    for (const ch of text) if (ch === needle[i]) i++;
    return i === needle.length;
  };
  function search(query) {
    const q = query.trim().toLowerCase();
    if (!q) return links.map((_, i) => i);
    const words = q.split(/\s+/);
    const scored = [];
    links.forEach((l, i) => {
      const name = l.name.toLowerCase();
      let score = 0;
      if (name.startsWith(q)) score = 4;
      else if (name.includes(q)) score = 3;
      else if (words.every(w => hay[i].includes(w))) score = 2;
      else if (q.length > 2 && subseq(q.replace(/\s/g, ''), name.replace(/\s/g, ''))) score = 1;
      if (score) scored.push([score, i]);
    });
    // loose letter matching is only a fallback for typos
    const strong = scored.filter(s => s[0] > 1);
    return (strong.length ? strong : scored).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(s => s[1]);
  }
  function mark() {
    $$('a', list).forEach((a, k) => {
      a.classList.toggle('on', k === at);
      a.setAttribute('aria-selected', k === at);
      if (k === at) { input.setAttribute('aria-activedescendant', a.id); a.scrollIntoView({ block: 'nearest' }); }
    });
  }
  function render() {
    hits = search(input.value);
    at = 0;
    input.removeAttribute('aria-activedescendant');
    list.innerHTML = hits.length ? hits.map(i => {
      const l = links[i];
      return `<li role="presentation"><a id="r${i}" role="option" href="${l.url}" target="_blank" rel="noopener noreferrer" style="--gem:var(--${l.group})"><span class="seal">${l.mono}</span><span><b>${l.name}</b><small>${l.desc}</small></span></a></li>`;
    }).join('') : '<li class="empty">Nothing matches. Try “games”, “code” or “chat”.</li>';
    mark();
  }
  function openPalette() {
    if ($('dialog[open]')) return;
    input.value = '';
    palette.showModal();
    render();
    input.focus();
  }
  $$('[data-search]').forEach(b => b.addEventListener('click', openPalette));
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (hits.length) { at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; mark(); }
    } else if (e.key === 'Enter' && hits.length) {
      e.preventDefault();
      $$('a', list)[at].click();
    }
  });
  list.addEventListener('pointermove', e => {
    const a = e.target.closest('a');
    if (!a) return;
    const k = $$('a', list).indexOf(a);
    if (k !== at) { at = k; mark(); }
  });
  list.addEventListener('click', e => { if (e.target.closest('a')) setTimeout(() => palette.close(), 0); });
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA/.test(e.target.tagName);
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
      e.preventDefault();
      openPalette();
    }
  });

  /* ---------- card sheen and current section ---------- */
  $$('.card').forEach(card => card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));
  const navLinks = $$('nav a');
  function spy() {
    let current = '';
    $$('.hall').forEach(h => { if (h.getBoundingClientRect().top < innerHeight * .42) current = h.id; });
    navLinks.forEach(a => a.setAttribute('aria-current', a.hash === '#' + current));
  }
  addEventListener('scroll', spy, { passive: true });
  spy();

  /* ---------- the sky: one star per link, one constellation per section ---------- */
  const canvas = $('#sky'), ctx = canvas.getContext('2d');
  if (!ctx) return;

  const rotX = (p, a) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
  const rotY = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
  const rotZ = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
  const norm = p => { const m = Math.hypot(...p) || 1; return p.map(v => v / m); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let seed = 21;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // six constellations sit on the points of a tilted octahedron, so they never overlap
  const axes = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  const centers = axes.map(p => rotZ(rotY(rotX(p, .5), .55), .42));
  const stars = [];
  const clusters = groups.map((g, gi) => {
    const c = centers[gi];
    const u = norm(cross(c, Math.abs(c[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(c, u);
    const mine = links.map((l, i) => [l, i]).filter(([l]) => l.group === g.key);
    const n = mine.length;
    const ids = mine.map(([, i], k) => {
      const a = k / n * Math.PI * 2 + gi * .9;
      const r = n === 1 ? 0 : (n === 2 ? .23 : .22 + n * .017) * (.85 + rand() * .3);
      const p = norm(c.map((x, j) => x + (u[j] * Math.cos(a) + v[j] * Math.sin(a)) * r));
      const depth = .96 + rand() * .1;
      stars[i] = { p: p.map(x => x * depth), phase: rand() * 6.28, i, group: g.key };
      return i;
    });
    return { key: g.key, word: g.word, c, ids };
  });
  const dust = Array.from({ length: 260 }, () => {
    const z = rand() * 2 - 1, a = rand() * Math.PI * 2, s = Math.sqrt(1 - z * z), r = 1.05 + rand() * .45;
    return [s * Math.cos(a) * r, z * r, s * Math.sin(a) * r, .4 + rand() * 1.1];
  });
  const ring = (tx, tz, r) => Array.from({ length: 145 }, (_, k) => {
    const a = k / 144 * Math.PI * 2;
    return rotZ(rotX([Math.cos(a) * r, 0, Math.sin(a) * r], tx), tz);
  });
  const rings = [ring(0, 0, 1.14), ring(1.15, .5, 1.04), ring(-.6, -.95, .93)];

  let colors = {}, W = 0, dpr = 1;
  function readColors() {
    const s = getComputedStyle(root);
    const get = k => s.getPropertyValue('--' + k).trim();
    colors = { ink: get('ink'), muted: get('muted'), gold: get('gold'), bg: get('bg'), bg2: get('bg2'), dark: isDark() };
    groups.forEach(g => colors[g.key] = get(g.key));
  }

  let yaw = 0, pitch = 0, velocity = 0, target = null, pauseUntil = 0;
  let selected = 0, hover = -1, down = null, screen = [], born = null, clock = 0;

  const aim = c => {
    const ty = Math.atan2(-c[0], c[2]);
    const tp = Math.atan2(c[1], Math.hypot(c[0], c[2]));
    return { yaw: yaw + Math.atan2(Math.sin(ty - yaw), Math.cos(ty - yaw)), pitch: tp };
  };
  { const first = aim(clusters[0].c); yaw = first.yaw + .22; pitch = first.pitch * .55; }

  function draw() {
    if (!W) return;
    const t = born === null || reduced ? 1 : Math.min(1, (clock - born) / 1700);
    const grow = .25 + .75 * (1 - Math.pow(1 - t, 3));   // the sky unfolds from zero
    const mid = W / 2, R = W * .355;
    const project = (p, k = 1) => {
      const q = rotX(rotY(p, yaw), pitch);
      const s = 3.6 / (3.6 - q[2]);
      return { x: mid + q[0] * R * s * k, y: mid + q[1] * R * s * k, z: q[2], s };
    };
    const alpha = z => Math.max(.16, Math.min(1, .62 + z * .48));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);

    // dust
    ctx.fillStyle = colors.muted;
    dust.forEach(d => {
      const q = project(d, grow);
      ctx.globalAlpha = .12 + Math.max(0, q.z + 1) * .17;
      ctx.beginPath(); ctx.arc(q.x, q.y, d[3] * q.s * .7, 0, 7); ctx.fill();
    });

    // armillary rings with engraved ticks
    ctx.strokeStyle = colors.gold; ctx.lineWidth = .8;
    rings.forEach((pts, ri) => {
      const pr = pts.map(p => project(p, grow));
      for (let k = 1; k < pr.length; k++) {
        ctx.globalAlpha = .08 + Math.max(0, pr[k].z + 1) * .18;
        ctx.beginPath(); ctx.moveTo(pr[k - 1].x, pr[k - 1].y); ctx.lineTo(pr[k].x, pr[k].y); ctx.stroke();
        if (ri === 0 && k % 3 === 0) {
          const o = project(pts[k].map(v => v * (k % 12 === 0 ? 1.055 : 1.028)), grow);
          ctx.beginPath(); ctx.moveTo(pr[k].x, pr[k].y); ctx.lineTo(o.x, o.y); ctx.stroke();
        }
      }
    });

    // the zero at the centre
    ctx.globalAlpha = .9; ctx.strokeStyle = colors.gold; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(mid, mid, R * .075, R * .105, 0, 0, 7); ctx.stroke();
    ctx.globalAlpha = .45; ctx.lineWidth = .7;
    ctx.beginPath(); ctx.ellipse(mid, mid, R * .05, R * .088, .32, 0, 7); ctx.stroke();

    screen = stars.map(st => ({ ...project(st.p, grow), st }));
    const activeKey = stars[selected].group;

    clusters.forEach(cl => {
      const col = colors[cl.key], lit = cl.key === activeKey;
      const head = project(cl.c, grow);
      // thread from zero
      ctx.strokeStyle = col; ctx.lineWidth = .7; ctx.setLineDash([2, 5]);
      ctx.globalAlpha = alpha(head.z) * .38;
      const len = Math.hypot(head.x - mid, head.y - mid);
      if (len > R * .13) {
        const a = Math.atan2(head.y - mid, head.x - mid);
        ctx.beginPath(); ctx.moveTo(mid + Math.cos(a) * R * .12, mid + Math.sin(a) * R * .12); ctx.lineTo(head.x, head.y); ctx.stroke();
      }
      ctx.setLineDash([]);
      // constellation lines
      ctx.lineWidth = lit ? 1.4 : .9;
      cl.ids.forEach((id, k) => {
        if (!k) return;
        const a = screen[cl.ids[k - 1]], b = screen[id];
        ctx.globalAlpha = alpha((a.z + b.z) / 2) * (lit ? .85 : .5);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      });
    });

    // stars, back to front
    [...screen].sort((a, b) => a.z - b.z).forEach(q => {
      const { st } = q, col = colors[st.group];
      const on = st.i === selected, over = st.i === hover;
      const twinkle = reduced ? 1 : 1 + Math.sin(clock / 700 + st.phase) * .12;
      const r = Math.max(2.4, W * .0078) * q.s * twinkle * (on || over ? 1.45 : 1);
      const a = alpha(q.z);
      const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 5);
      glow.addColorStop(0, col); glow.addColorStop(1, col + '00');
      ctx.globalAlpha = a * (colors.dark ? .5 : .26); ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(q.x, q.y, r * 5, 0, 7); ctx.fill();
      // four-point star
      ctx.globalAlpha = a; ctx.fillStyle = col;
      const big = r * 3.1, small = r * .5;
      ctx.beginPath();
      ctx.moveTo(q.x, q.y - big);
      ctx.quadraticCurveTo(q.x + small * .45, q.y - small * .45, q.x + big, q.y);
      ctx.quadraticCurveTo(q.x + small * .45, q.y + small * .45, q.x, q.y + big);
      ctx.quadraticCurveTo(q.x - small * .45, q.y + small * .45, q.x - big, q.y);
      ctx.quadraticCurveTo(q.x - small * .45, q.y - small * .45, q.x, q.y - big);
      ctx.fill();
      ctx.beginPath(); ctx.arc(q.x, q.y, r * .85, 0, 7); ctx.fill();
      ctx.fillStyle = colors.dark ? '#ffffff' : colors.bg2;
      ctx.beginPath(); ctx.arc(q.x, q.y, r * .38, 0, 7); ctx.fill();
      if (on) {
        ctx.strokeStyle = colors.gold; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(q.x, q.y, r * 3.6 + (reduced ? 0 : Math.sin(clock / 380) * 1.6), 0, 7); ctx.stroke();
      }
    });

    // constellation names, pushed outward from the zero
    const size = Math.max(14, W * .029);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = `italic 500 ${size}px "Bodoni Moda", Didot, Georgia, serif`;
    clusters.forEach(cl => {
      const pts = cl.ids.map(i => screen[i]);
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      const z = pts.reduce((s, p) => s + p.z, 0) / pts.length;
      if (z < -.35) return;
      const y = cy < mid ? Math.min(...pts.map(p => p.y)) - size * 1.35 : Math.max(...pts.map(p => p.y)) + size * 1.35;
      const half = ctx.measureText(cl.word).width / 2 + 4;
      const x = Math.max(half, Math.min(W - half, cx));
      const yy = Math.max(size, Math.min(W - size, y));
      ctx.globalAlpha = Math.min(1, (z + .35) * 1.5);
      ctx.strokeStyle = colors.bg; ctx.lineWidth = 4; ctx.strokeText(cl.word, x, yy);
      ctx.fillStyle = colors.ink; ctx.fillText(cl.word, x, yy);
    });

    // name tag for the star under the pointer
    if (hover > -1) {
      const q = screen[hover], text = links[hover].name;
      ctx.font = `500 13.5px Jost, system-ui, sans-serif`;
      const w = ctx.measureText(text).width + 24;
      const x = Math.max(4, Math.min(W - w - 4, q.x - w / 2));
      const y = q.y > 70 ? q.y - 48 : q.y + 22;
      ctx.globalAlpha = .97; ctx.fillStyle = colors.ink;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, 28, 14); else ctx.rect(x, y, w, 28);
      ctx.fill();
      ctx.fillStyle = colors.bg; ctx.fillText(text, x + w / 2, y + 15);
    }
    ctx.globalAlpha = 1;
  }

  /* the card under the sky always shows the chosen star */
  function choose(i) {
    selected = i;
    const l = links[i], panel = $('#chosen');
    panel.style.setProperty('--gem', `var(--${l.group})`);
    $('#cSeal').textContent = l.mono;
    $('#cName').textContent = l.name;
    $('#cDesc').textContent = l.desc;
    $('#cOpen').href = l.url;
    $('#cOpen').setAttribute('aria-label', `Open ${l.name} (new tab)`);
    $('#cCopy').dataset.copy = i;
    $('#cQr').dataset.qr = i;
    $$('.legend button').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === l.group));
    draw();
  }
  function flyTo(c) {
    target = aim(c);
    velocity = 0;
    pauseUntil = performance.now() + 7000;
    if (reduced) { yaw = target.yaw; pitch = target.pitch; target = null; draw(); }
  }
  $$('.legend button').forEach(b => b.addEventListener('click', () => {
    const cl = clusters.find(c => c.key === b.dataset.go);
    flyTo(cl.c);
    choose(cl.ids[0]);
  }));
  $('#next').addEventListener('click', () => {
    const i = (selected + 1) % links.length;
    flyTo(norm(stars[i].p));
    choose(i);
  });

  const pick = e => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const reach = e.pointerType === 'touch' ? 28 : 20;
    let best = -1, score = Infinity;
    screen.forEach(q => {
      const d = Math.hypot(q.x - x, q.y - y), s = d - q.z * 7;   // nearer stars win ties
      if (d < reach && s < score) { score = s; best = q.st.i; }
    });
    return best;
  };
  canvas.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0 };
    target = null; velocity = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', e => {
    if (down) {
      const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
      down.lx = e.clientX; down.ly = e.clientY;
      down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
      yaw += dx * .0065; velocity = dx * .0065;
      pitch = Math.max(-1.25, Math.min(1.25, pitch - dy * .0045));
      hover = -1;
    } else {
      hover = pick(e);
      canvas.classList.toggle('hot', hover > -1);
    }
    if (reduced) draw();
  });
  const release = e => {
    if (!down) return;
    if (e.type === 'pointerup' && down.moved < 7) {
      const i = pick(e);
      if (i > -1) { choose(i); pauseUntil = performance.now() + 7000; }
    }
    down = null;
    pauseUntil = Math.max(pauseUntil, performance.now() + 1500);
    canvas.classList.remove('drag');
    draw();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => { hover = -1; canvas.classList.remove('hot'); if (reduced) draw(); });
  canvas.addEventListener('keydown', e => {
    const step = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .18], ArrowDown: [0, -.18] }[e.key];
    if (!step) return;
    e.preventDefault();
    target = null; yaw += step[0];
    pitch = Math.max(-1.25, Math.min(1.25, pitch + step[1]));
    pauseUntil = performance.now() + 5000;
    draw();
  });

  function resize() {
    W = canvas.clientWidth;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(W * dpr);
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(() => { readColors(); draw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  darkQuery.addEventListener('change', () => { readColors(); draw(); });
  document.fonts?.ready.then(draw);

  let visible = true, last = 0;
  // several changes can arrive in one batch, so only the newest one counts
  new IntersectionObserver(entries => visible = entries[entries.length - 1].isIntersecting).observe(canvas);
  function frame(now) {
    const step = Math.min(3, last ? (now - last) / 16.67 : 1);
    last = now; clock = now;
    if (born === null) born = now;
    if (visible) {
      if (target) {
        const k = 1 - Math.pow(.92, step);
        yaw += (target.yaw - yaw) * k; pitch += (target.pitch - pitch) * k;
        if (Math.abs(target.yaw - yaw) + Math.abs(target.pitch - pitch) < .004) target = null;
      } else if (!down) {
        yaw += velocity * step; velocity *= Math.pow(.94, step);
        if (hover < 0 && now > pauseUntil) yaw += .0017 * step;
      }
      draw();
    }
    requestAnimationFrame(frame);
  }

  readColors();
  choose(0);
  resize();
  if (!reduced) requestAnimationFrame(frame);
})();
