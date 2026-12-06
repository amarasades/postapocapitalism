/* ---------- GROUND 6: concrete rubble (preview, Dec 6: ?ground=6) ----------
   Seen from straight above, at the letter's scale (sheet = 175 mm, `mm` canvas px per mm): the letter was found in the
   ruins, lying on the biggest piece of a broken reinforced-concrete floor. Two or three slabs at different heights, a
   few cm apart: weathered cast tops (stains, pores, worn patches showing the sand and fine gravel, faint formwork board
   marks on one, a core hole, rusted bolt stubs), broken edges that fall away lumpy with the coarse aggregate standing
   out, rusted rebar bent out over the gaps with rust bled into the concrete round it, and down in the gaps smaller
   chunks, grit, dust and a little moss, one dry weed. Built as a height field (heights in canvas px), lit from the
   upper left like the 3D sheet: normals, a shadow swept along the light so the slab edges throw long shadows down into
   the gaps, occlusion at two radii, warm sun and cool sky in the shade. Per-pixel 2D canvas, no svg (CLAUDE.md §2b),
   no canvas blur (Safari). */
(() => {
  if (window.GROUND_N !== 6) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-6");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  // nearest jittered point: its id and how far inside its cell we are (sand grains in the worn top)
  const cell = (x, y, c) => { const gx = Math.floor(x), gy = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const px = gx + i + hs(gx + i, gy + j, c), py = gy + j + hs(gx + i, gy + j, c + 1), d = (px - x) ** 2 + (py - y) ** 2;
      if (d < d1) { d2 = d1; d1 = d; id = hs(gx + i, gy + j, c + 2); } else if (d < d2) d2 = d; }
    return [id, Math.sqrt(d2) - Math.sqrt(d1)]; };

  // one grain per cell, kept inside it (cheap): sets gD (distance / radius) and gId
  let gD = 9, gId = 0;
  const grain = (x, y, size, c, rmin, rvar) => { const ci = Math.floor(x / size), cj = Math.floor(y / size), r = (rmin + rvar * hs(ci, cj, c + 1)) * size;
    const px = (ci + .5) * size + (hs(ci, cj, c + 2) - .5) * (size - 2 * r), py = (cj + .5) * size + (hs(ci, cj, c + 3) - .5) * (size - 2 * r);
    gId = hs(ci, cj, c); const dx = (x - px) / r, dy = (y - py) / r, a = hs(ci, cj, c + 4) * 6.283, u = dx * Math.cos(a) + dy * Math.sin(a), v = (-dx * Math.sin(a) + dy * Math.cos(a)) * (1.2 + .5 * hs(ci, cj, c + 5));
    gD = Math.sqrt(u * u + v * v) + .18 * vn(x * 3 / size, y * 3 / size, c + 6); };
  const draw = () => {
    const W = card.clientWidth, H = card.clientHeight; if (W < 50 || H < 50) return;
    const s = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * s), ch = Math.round(H * s), N = cw * ch, long = W >= H;
    const cr = card.getBoundingClientRect(), mk = card.querySelector(".mark").getBoundingClientRect();
    const mmC = Math.max(.7, mk.width * (4 / 5.2) / 175), mm = mmC * s;     // CSS px per mm, canvas px per mm
    // the text's real line boxes (the column's block boxes are full width) and the two small labels
    let t0 = 1e9, t1 = -1e9, u0 = 1e9, u1 = -1e9; const rg = document.createRange(), tw = document.createTreeWalker(card.querySelector(".mark + div"), NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (!n.textContent.trim()) continue; rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 2) { t0 = Math.min(t0, q.left - cr.left); t1 = Math.max(t1, q.right - cr.left); u0 = Math.min(u0, q.top - cr.top); u1 = Math.max(u1, q.bottom - cr.top); } }
    const labs = [...card.querySelectorAll(".num")].map(e => e.getBoundingClientRect()).filter(q => q.width).map(q => [q.left - cr.left, q.top - cr.top, q.right - cr.left, q.bottom - cr.top]);
    // owner, Dec 6: no stain behind the text, it reads on the grey concrete as it is (whiter ink in CSS)
    const quiet = () => 0, quiet0 = (X, Y) => { const dx = Math.max(t0 - 16 - X, 0, X - t1 - 16), dy = Math.max(u0 - 16 - Y, 0, Y - u1 - 16); return Math.max(0, 1 - Math.hypot(dx, dy) / 50); };

    // ---- layout, in mm on the card ----
    const Wm = W / mmC, Hm = H / mmC;
    const mcx = (mk.left - cr.left + mk.width / 2) / mmC, mcy = (mk.top - cr.top + mk.height / 2) / mmC;
    const SX0 = mcx - 88, SX1 = mcx + 88, SY0 = mcy - 68, SY1 = mcy + 68;          // the open sheet
    const TX0 = t0 / mmC, TX1 = t1 / mmC, TY0 = u0 / mmC, TY1 = u1 / mmC;
    const labB = Math.max(SY1, ...labs.map(l => l[3] / mmC));
    const R = rng(6061);
    // a broken edge: midpoint displacement down to ~1.6 mm pieces, each level's kick capped so a gap never closes
    const rough = (pts, amax, closed) => { let out = [pts[0]];
      const sub = (a, b, lv) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.6) { out.push(b); return; }
        const k = (R() - .5) * Math.min(L * .3, amax * (lv < 2 ? 1 : .8 ** (lv - 1))), m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / L * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) / L * k];
        sub(a, m, lv + 1); sub(m, b, lv + 1); };
      const P = closed ? [...pts, pts[0]] : pts; for (let n = 1; n < P.length; n++) sub(P[n - 1], P[n], 0); return out; };
    // the gap's centreline, wandering
    const wander = (a, b, k, amp) => { const pts = [a]; for (let n = 1; n < k; n++) { const t = n / k; pts.push([a[0] + (b[0] - a[0]) * t + (long ? (R() - .5) * amp : 0), a[1] + (b[1] - a[1]) * t + (long ? 0 : (R() - .5) * amp)]); } pts.push(b); return pts; };
    const offs = (pts, o) => pts.map((p, n) => { const a = pts[Math.max(0, n - 1)], b = pts[Math.min(pts.length - 1, n + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o]; });
    let gc, gw; const slabs = [], bars = [], bolts = [];
    let core = null, weed = null, moss = [];
    if (long) {
      const lo = SX1 + 3, hi = Math.max(lo + 14, TX0 - 4); gw = Math.max(13, Math.min(30, (hi - lo) * .55));
      const gx = Math.max(lo + gw / 2, (lo + hi) / 2 - 2);
      gc = wander([gx + 5, -25], [gx - 7, Hm + 25], 5, 7);              // runs top to bottom, B on its right (+x)
      const gA = offs(gc, gw / 2), gB = offs(gc, -gw / 2);                 // offs: +o is -x when travelling down
      // B's bottom edge, under the text; C, a lower piece in the bottom right
      const yb = Math.min(Hm - 20, Math.max(TY1 + 15, Hm * .78)), cx0 = gx + Math.max(70, (Wm - gx) * .42);
      const bL = gB.filter(p => p[1] < yb), bE = [bL[bL.length - 1][0], yb + 3];
      // A, with its bottom-left corner broken away
      { const cut = Math.min(SX0 - 6, 48); slabs.push({ poly: rough([[-30, -25], [gA[0][0], -25], ...gA.slice(1, -1), [gA[gA.length - 1][0], Hm + 25], [cut, Hm + 25], [-30, Hm - Math.max(34, Hm - SY1 - 4)]], gw * .22, true), T: 0, tx: .004, ty: .006, D: 52, form: 1, tone: 1 }); }
      slabs.push({ poly: rough([[gB[0][0], -25], [Wm + 30, -25], [Wm + 30, yb - 8], [cx0 + 30, yb + 4], [bE[0] + 25, yb - 3], bE, ...bL.slice(1).reverse()], gw * .22, true), T: -24, tx: -.01, ty: .012, D: 46, form: 0, tone: .96 });
      slabs.push({ poly: rough([[cx0, Hm + 30], [cx0 - 6, yb + 30], [cx0 + 36, yb + 22], [Wm * .82, yb + 20], [Wm + 30, yb + 12], [Wm + 30, Hm + 30]], 5, true), T: -58, tx: -.05, ty: .07, D: 30, form: 0, tone: .93 });
      const ga = f => { const n = Math.min(gc.length - 2, Math.floor(f * (gc.length - 1))), t = f * (gc.length - 1) - n; return [gc[n][0] + (gc[n + 1][0] - gc[n][0]) * t, gc[n][1] + (gc[n + 1][1] - gc[n][1]) * t]; };
      const yA = y => (y + 25) / (Hm + 50);
      // rebar: out of A's edge into the gap, out of B's edge back across it, out of B's bottom, C's top, A's cut corner
      const pA = ga(yA(TY0 + 10)), pA2 = ga(yA(Math.min(yb - 8, TY1 - 30))), pB = ga(yA((TY0 + TY1) / 2 + 12));
      bars.push({ x: pA[0] - gw / 2 - 16, y: pA[1], a: .08, L: gw * .5 + 30, z: -38, bend: .55, ba: .5, droop: 26 });
      bars.push({ x: pA2[0] - gw / 2 - 20, y: pA2[1], a: -.06, L: gw * .5 + 22, z: -40, bend: .7, ba: -.25, droop: 40 });
      bars.push({ x: pB[0] + gw / 2 + 14, y: pB[1], a: Math.PI + .1, L: gw * .5 + 26, z: -24 - 34, bend: .5, ba: -.6, droop: 30 });
      bars.push({ x: TX0 + (Wm - TX0) * .74, y: yb - 12, a: Math.PI / 2 + .12, L: 46, z: -24 - 36, bend: .45, ba: .35, droop: 22 });
      bars.push({ x: TX0 + (Wm - TX0) * .74 - 52, y: yb - 6, a: Math.PI / 2 - .2, L: 22, z: -24 - 36, bend: .8, ba: 0, droop: 8 });
      bars.push({ x: Wm * .82 + 14, y: yb + 32, a: -Math.PI / 2 - .25, L: 30, z: -58 - 30, bend: .6, ba: -.7, droop: 10 });
      // bent back up out of the break and over B's top, lying on it in the sun (above the text)
      { const p0 = ga(yA(Math.max(12, TY0 - 42))); bars.push({ x: p0[0] + gw / 2 + 6, y: p0[1] + 4, a: Math.PI - .12, L: 105, z: -24 - 34, rise: 34 + 4.5, bend: .04, b2: .3, ba: -2.98, droop: 0 }); }
      bolts.push([Math.max(14, SX0 * .45), Math.min(SY1 - 20, mcy + 18), 0], [Wm * .9, Hm - 16, 2], [Wm * .9 + 21, Hm - 13, 2]);
      core = { x: SX0 + (SX1 - SX0) * .74, y: Math.max(17, SY0 - 25), r: Math.max(9, Math.min(21, (SY0 - 7) / 2)) };
      weed = [gc[gc.length - 1][0] + 22, yb + 18, 1, -.5]; moss = [[gx - 10, Hm - 18, 30], [weed[0] + 8, weed[1] + 6, 26], [16, Hm - 8, 22]];
    } else {
      const lo = labB + 3, hi = Math.max(lo + 14, TY0 - 4); gw = Math.max(12, Math.min(26, (hi - lo) * .55));
      const gy = Math.max(lo + gw / 2, (lo + hi) / 2);
      gc = wander([-25, gy + 4], [Wm + 25, gy - 5], 4, 6);                // left to right, B below (+y)
      const gA = offs(gc, -gw / 2), gB = offs(gc, gw / 2);                 // travelling right, +o is down
      const c0 = [SX1 + 10, -25], c1 = [Wm + 25, SY0 + 14];
      slabs.push({ poly: rough([[-25, -25], [c0[0] - 7, -25], [(c0[0] + c1[0]) / 2 - 4, (c0[1] + c1[1]) / 2 + 9], [Wm + 25, c1[1] + 10], ...gA.slice().reverse()], gw * .22, true), T: 0, tx: .005, ty: .004, D: 50, form: 1, tone: 1 });
      slabs.push({ poly: rough([...gB, [Wm + 25, Hm + 25], [-25, Hm + 25]], gw * .22, true), T: -22, tx: .008, ty: -.006, D: 44, form: 0, tone: .96 });
      slabs.push({ poly: rough([[c0[0] + 7, -25], [Wm + 25, -25], [Wm + 25, c1[1] - 8], [(c0[0] + c1[0]) / 2 + 9, (c0[1] + c1[1]) / 2 - 4]], 4, true), T: -44, tx: .05, ty: -.04, D: 28, form: 0, tone: .93 });
      const ga = f => { const n = Math.min(gc.length - 2, Math.floor(f * (gc.length - 1))), t = f * (gc.length - 1) - n; return [gc[n][0] + (gc[n + 1][0] - gc[n][0]) * t, gc[n][1] + (gc[n + 1][1] - gc[n][1]) * t]; };
      const p1 = ga(.32), p2 = ga(.66), p3 = ga(.5);
      bars.push({ x: p1[0], y: p1[1] - gw / 2 - 15, a: Math.PI / 2 + .1, L: gw * .5 + 26, z: -38, bend: .55, ba: .55, droop: 30 });
      bars.push({ x: p2[0] + 30, y: p2[1] - gw / 2 - 18, a: Math.PI / 2 - .06, L: gw * .5 + 20, z: -40, bend: .7, ba: -.3, droop: 40 });
      bars.push({ x: p3[0] + 14, y: p3[1] + gw / 2 + 13, a: -Math.PI / 2 - .12, L: gw * .5 + 22, z: -22 - 34, bend: .5, ba: -.5, droop: 24 });
      bars.push({ x: (c0[0] + c1[0]) / 2 + 22, y: (c0[1] + c1[1]) / 2 - 8, a: Math.PI * .8, L: 22, z: -44 - 30, bend: .6, ba: .5, droop: 10 });
      { const p0 = ga(.17); bars.push({ x: p0[0] + 4, y: p0[1] - gw / 2 - 6, a: Math.PI / 2 + .3, L: 80, z: -36, rise: 36 + 4.5, bend: .04, b2: .3, ba: 2.7, droop: 0 }); }
      bolts.push([Math.max(12, SX0 * .45), mcy - 10, 0], [Wm - 13, Hm - 9, 1]);
      core = { x: SX0 + (SX1 - SX0) * .3, y: Math.max(14, SY0 * .45), r: Math.max(8, Math.min(17, SY0 * .45 - 5)) };
      weed = [Wm * .74, gy + gw * .25, .62, -2.3]; moss = [[Wm * .72, gy + 3, 20], [Wm * .06, gy + 2, 18], [Wm * .8, gy - 1, 14]];
    }
    const NS = slabs.length;

    // ---- slab masks: id per pixel, distance to the nearest gap inside, to the nearest slab outside ----
    const id = new Int8Array(N).fill(-1);
    { const m = document.createElement("canvas"); m.width = cw; m.height = ch; const g = m.getContext("2d", { willReadFrequently: true });
      for (let k = 0; k < NS; k++) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(mm, 0, 0, mm, 0, 0); g.beginPath(); slabs[k].poly.forEach(([x, y], n) => n ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = "#fff"; g.fill();
        if (k === 0 && core) { g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(core.x, core.y, core.r, 0, 6.283); g.fill(); g.globalCompositeOperation = "source-over"; }
        const a = g.getImageData(0, 0, cw, ch).data; for (let p = 0; p < N; p++) if (a[4 * p + 3] > 127) id[p] = k; } }
    const chamfer = inside => { const D = new Float32Array(N); for (let p = 0; p < N; p++) D[p] = inside(p) ? 1e6 : 0;
      for (let j = 0, p = 0; j < ch; j++) for (let i = 0; i < cw; i++, p++) { let v = D[p]; if (!v) continue; if (i > 0) v = Math.min(v, D[p - 1] + 1);
        if (j > 0) { v = Math.min(v, D[p - cw] + 1); if (i > 0) v = Math.min(v, D[p - cw - 1] + 1.414); if (i < cw - 1) v = Math.min(v, D[p - cw + 1] + 1.414); } D[p] = v; }
      for (let j = ch - 1, p = N - 1; j >= 0; j--) for (let i = cw - 1; i >= 0; i--, p--) { let v = D[p]; if (!v) continue; if (i < cw - 1) v = Math.min(v, D[p + 1] + 1);
        if (j < ch - 1) { v = Math.min(v, D[p + cw] + 1); if (i < cw - 1) v = Math.min(v, D[p + cw + 1] + 1.414); if (i > 0) v = Math.min(v, D[p + cw - 1] + 1.414); } D[p] = v; }
      return D; };
    const dIn = chamfer(p => id[p] >= 0), dOut = chamfer(p => id[p] < 0);

    // ---- low-frequency fields on a coarse grid (every 4 canvas px), bilinear per pixel ----
    const G = 4, gw4 = Math.ceil(cw / G) + 2, gh4 = Math.ceil(ch / G) + 2;
    const grid = f => { const a = new Float32Array(gw4 * gh4); for (let j = 0; j < gh4; j++) for (let i = 0; i < gw4; i++) a[j * gw4 + i] = f(i * G / mm, j * G / mm); return a; };
    const nWarp = grid((x, y) => fbm(x / 140, y / 140, 3, 101)), nBrk = grid((x, y) => fbm(x / 22, y / 22, 3, 111)), nLump = grid((x, y) => fbm(x / 6, y / 6, 3, 121));
    const nStain = grid((x, y) => fbm(x / 55, y / 55, 4, 131)), nWear = grid((x, y) => fbm(x / 30, y / 30, 3, 141)), nDust = grid((x, y) => fbm(x / 28, y / 28, 3, 151));
    const nDirt = grid((x, y) => fbm(x / 9, y / 9, 3, 161)), nLich = grid((x, y) => fbm(x / 45, y / 45, 2, 171)), nMed = grid((x, y) => fbm(x / 14, y / 14, 2, 181));
    const B = (a, o, fx, fy) => (a[o] * (1 - fx) + a[o + 1] * fx) * (1 - fy) + (a[o + gw4] * (1 - fx) + a[o + gw4 + 1] * fx) * fy;
    const nQ = grid((x, y) => quiet(x * mmC, y * mmC)), qA = new Float32Array(N);

    // formwork boards on the slab marked `form`: 100–150 mm wide, across at a slight angle
    const fa = long ? .06 : 1.52, fc = Math.cos(fa), fsn = Math.sin(fa), FB = []; { const FR = rng(77); for (let u = -400; u < 1200; u += 100 + 50 * FR()) FB.push([u, (FR() - .5) * .5, FR()]); }
    const board = u => { let lo = 0, hi = FB.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (FB[m][0] <= u) lo = m; else hi = m; } return lo; };

    // ---- the height field (canvas px) and albedo ----
    const hgt = new Float32Array(N), alb = new Float32Array(N * 3), wet = new Float32Array(N);
    const FLOOR = -115, PASTE = [150, 147, 140], FRAC = [164, 160, 151], DIRT = [104, 95, 82];
    const coreQ = core ? [core.x * mm, core.y * mm, core.r * mm] : null;
    (() => {   // its own function, so V8 keeps it optimised across redraws
    for (let j = 0, p = 0; j < ch; j++) { const fj = j / G, j0 = fj | 0, gfy = fj - j0;
      for (let i = 0; i < cw; i++, p++) { const fi = i / G, i0 = fi | 0, gfx = fi - i0, gi = j0 * gw4 + i0, q = qA[p] = B(nQ, gi, gfx, gfy);
        const mx = i / mm, my = j / mm, k = id[p], o = 3 * p;
        let h, r, g, b;
        if (k >= 0) {
          const sl = slabs[k], warp = B(nWarp, gi, gfx, gfy);
          let top = sl.T + sl.tx * mx + sl.ty * my + 1.6 * warp;
          // where it broke: the edge falls away over a lumpy fracture band, 5–26 mm wide, with spalled scallops behind it
          let d = dIn[p] / mm;
          if (coreQ && k === 0) { const dc = Math.sqrt((i - coreQ[0]) ** 2 + (j - coreQ[1]) ** 2) / mm - core.r; if (dc < d + .5) { d = 99; top -= .8 * ss(1.2, 0, dc); } }   // the core's wall is sawn, not broken
          const bw = (5 + 14 * cl(.5 + B(nBrk, gi, gfx, gfy))) * (1 - .5 * q), lump = B(nLump, gi, gfx, gfy), u = d / bw;
          const gn = hs(i, j, 5); r = PASTE[0] * (.96 + .08 * gn); g = PASTE[1] * (.96 + .08 * gn); b = PASTE[2] * (.96 + .08 * gn);
          if (u < 1) {
            const f = (1 - u) ** 2.1, D = sl.D * (.75 + .5 * cl(.5 + B(nMed, gi, gfx, gfy)));
            h = top - D * f + (lump * 6 + (hs(i, j, 7) - .5) * .9) * (1 - u) ** .6 * (1 - f * .3);
            const fr = ss(.98, .7, u + .25 * lump);   // the fresh broken face: paler than the weathered top
            r += (FRAC[0] - r) * fr; g += (FRAC[1] - g) * fr; b += (FRAC[2] - b) * fr;
            // the break runs through the gravel: stones cut flush, 3–12 mm, grey, buff, dark, the odd quartz
            if (fr > .05) { grain(mx, my, 6, 301, .25, .22); if (gId < .6 && gD < 1) { const cid = gId, e2 = ss(1, .8, gD) * fr, gr = cid * 23.7 % 1, C = gr < .35 ? [126, 124, 120] : gr < .6 ? [168, 152, 124] : gr < .8 ? [84, 82, 80] : gr < .92 ? [146, 112, 86] : [196, 192, 182];
              const v = .9 + .2 * hs(i, j, 303); r += (C[0] * v - r) * e2; g += (C[1] * v - g) * e2; b += (C[2] * v - b) * e2; h += .5 * e2; } }
          } else {
            // a spall here and there just behind the edge
            const sp = ss(.28, .46, lump + .35 * B(nMed, gi, gfx, gfy)) * ss(2.6, 1, u) * (1 - q);
            h = top - 4 * sp + .25 * B(nDirt, gi, gfx, gfy) + (gn - .5) * .18;
          }
          if (d > 2) {
            // weathered skin: pores (bugholes), worn patches showing sand and fine gravel, stains, lichen, board marks
            const wear = ss(-.15, .4, B(nWear, gi, gfx, gfy) + .15 * lump) * (1 - .8 * q), sn = B(nStain, gi, gfx, gfy), md = B(nMed, gi, gfx, gfy);
            const pc = 7, ci = Math.floor(mx / pc), cj = Math.floor(my / pc), ph = hs(ci, cj, 191);
            if (ph < .1 + .14 * ss(.1, .5, md)) { const pr = .3 + 1.1 * hs(ci, cj, 193) ** 3, px = (ci + .5) * pc + (hs(ci, cj, 195) - .5) * (pc - 2 * pr - .4), py = (cj + .5) * pc + (hs(ci, cj, 197) - .5) * (pc - 2 * pr - .4), dd = Math.sqrt((mx - px) ** 2 + (my - py) ** 2);
              if (dd < pr) { const t = 1 - dd / pr; h -= (.3 + pr * .5) * Math.sqrt(t) * (1 - .6 * q); const dk = 1 - .3 * Math.sqrt(t) * (1 - .5 * q); r *= dk; g *= dk; b *= dk; } }
            if (wear > .02) { grain(mx, my, 1.9, 201, .2, .2); const cid = gId;
              if (cid < .25 + .6 * wear && gD < 1) { const e2 = ss(1, .75, gD) * wear * .75, gr = cid * 9.7 % 1, C = gr < .45 ? [138, 136, 132] : gr < .7 ? [170, 160, 140] : gr < .85 ? [96, 94, 92] : gr < .95 ? [186, 180, 168] : [150, 118, 92];
                r += (C[0] - r) * e2; g += (C[1] - g) * e2; b += (C[2] - b) * e2; h += .08 * e2; }
              else { const dk = 1 - .06 * wear; r *= dk; g *= dk; b *= dk; h -= .12 * wear; } }
            // stains: grime where water stood, a faint green-black film in the lows, paler sun-bleached highs
            // (a dried puddle leaves a darker ring at its edge: the tide mark)
            const sn2 = sn + .06 * B(nDirt, gi, gfx, gfy), st = ss(.08, .3, sn2) * (.7 + .3 * ss(.3, .55, sn2)), bl = ss(-.1, -.4, sn), tide = Math.exp(-(((sn2 - .16) / .02) ** 2)) * .04;
            r *= 1 - .13 * st - tide + .05 * bl; g *= 1 - .115 * st - tide + .05 * bl; b *= 1 - .095 * st - tide * .9 + .04 * bl;
            const gs = ss(.2, .5, md + .4 * sn) * .5; r *= 1 - .1 * gs; g *= 1 - .05 * gs; b *= 1 - .12 * gs;
            // lichen: small crusty rosettes in clusters, mostly grey-green, now and then orange or black
            if (B(nLich, gi, gfx, gfy) > .26 && q < .5) { const lc = 6, li = Math.floor(mx / lc), lj = Math.floor(my / lc), lh = hs(li, lj, 211);
              if (lh < .4) { const lr = .8 + 2.2 * hs(li, lj, 213), lx = (li + .5) * lc + (hs(li, lj, 215) - .5) * (lc - 2 * lr), ly = (lj + .5) * lc + (hs(li, lj, 217) - .5) * (lc - 2 * lr), dd = Math.hypot(mx - lx, my - ly) / lr;
                if (dd < 1 + .4 * vn(mx * 2.2, my * 2.2, 219)) { const kind = hs(li, lj, 221), C = kind < .7 ? [160, 164, 144] : kind < .92 ? [70, 70, 64] : [176, 128, 64], a = .26 * ss(.26, .45, B(nLich, gi, gfx, gfy)) * (.5 + .5 * ss(.2, .9, dd)) * (.7 + .3 * hs(i, j, 223));
                  r += (C[0] - r) * a; g += (C[1] - g) * a; b += (C[2] - b) * a; h += .15 * a; } } }
            // formwork: the board seams as faint ridges, each board a hair higher or lower, the grain printed in
            if (sl.form) { const u2 = mx * fc + my * fsn, v2 = -mx * fsn + my * fc, n = board(u2), fb = FB[n], e = Math.min(u2 - fb[0], (FB[n + 1] ? FB[n + 1][0] : 1e9) - u2), fk = 1 - .75 * wear;
              h += (fb[1] + .35 * ss(.9, 0, e) - .2 * ss(1.8, .9, e)) * fk;
              const gr2 = vn(u2 * 1.1 + fb[2] * 40, v2 * .045, 225) + .5 * vn(u2 * 2.6, v2 * .1, 227); const gk = 1 + (.035 * gr2 - .05 * ss(.9, 0, e)) * fk; r *= gk; g *= gk; b *= gk * .995; }
          }
          // dust settles toward the broken edges and in the lows
          const du = ss(.0, .5, B(nDust, gi, gfx, gfy) + .5 * ss(30, 4, d)) * .35 * (1 - .6 * q); r += (176 - r) * du; g += (169 - g) * du; b += (156 - b) * du;
          const tone = sl.tone * (1 + .04 * warp); r *= tone; g *= tone; b *= tone;
          // calmer and darker behind the text: an old water stain the light text sits on
          if (q) { const dk = 1 - .2 * q; r *= dk; g *= dk; b *= dk * 1.01; }
        } else {
          // down in the gaps: dirt, dust, grit; damp in the shade
          const dt = B(nDirt, gi, gfx, gfy), d = dOut[p] / mm;
          h = FLOOR + 6 * dt + 10 * ss(20, 0, d) * (.6 + .4 * cl(.5 + B(nMed, gi, gfx, gfy))) + (hs(i, j, 9) - .5) * 1.2;
          const l = .85 + .25 * dt + (hs(i, j, 11) > .9 ? .25 : 0);
          r = DIRT[0] * l; g = DIRT[1] * l; b = DIRT[2] * l;
          // the core hole: a sawn wall going straight down (the far side catches the light), dirt and leaf litter in the bottom
          if (coreQ) { const dd = core.r - Math.hypot(i - coreQ[0], j - coreQ[1]) / mm; if (dd > -1) { const A0 = slabs[0], tp = A0.T + A0.tx * mx + A0.ty * my;
            h = Math.max(h, tp - .6 - Math.max(0, dd) * 22); if (h > FLOOR + 20) { const v = .92 + .1 * hs(i, j, 13); r = 150 * v; g = 146 * v; b = 138 * v; } } }
          const du = ss(-.1, .4, B(nDust, gi, gfx, gfy)) * .4; r += (168 - r) * du; g += (160 - g) * du; b += (146 - b) * du;
          wet[p] = 1;
        }
        hgt[p] = h * mm; alb[o] = r; alb[o + 1] = g; alb[o + 2] = b;
      } }
    })();

    // ---- stamped pieces: an angular polygon with a bevelled, tilted top ----
    const SR = rng(6067);
    const KIND = [[140, 138, 134], [124, 122, 120], [168, 158, 138], [96, 94, 92], [178, 172, 160], [150, 120, 92], [116, 108, 98]], KW = [.3, .2, .16, .12, .08, .07, .07];
    const pick = r => { let a = 0; for (let n = 0; n < KW.length; n++) { a += KW[n]; if (r < a) return KIND[n]; } return KIND[0]; };
    // rel: sits on whatever is under its centre (aggregate in a broken face); else absolute height z0 (px)
    const stamp = (cx, cy, r, z0, ht, bevK, col, opt = {}) => {
      const nv = 5 + Math.floor(SR() * 4), rot = SR() * 6.283, el = .55 + SR() * .45, vx = [], vy = [];
      for (let n = 0; n < nv; n++) { const a = (n + .2 + SR() * .6) / nv * 6.283, rr = r * (.7 + SR() * .45), px = Math.cos(a) * rr, py = Math.sin(a) * rr * el;
        vx.push(cx + px * Math.cos(rot) - py * Math.sin(rot)); vy.push(cy + px * Math.sin(rot) + py * Math.cos(rot)); }
      const ex = [], ey = [], eo = []; for (let n = 0; n < nv; n++) { const m = (n + 1) % nv, dx = vx[m] - vx[n], dy = vy[m] - vy[n], L = Math.hypot(dx, dy) || 1; ex.push(dy / L); ey.push(-dx / L); eo.push((dy * vx[n] - dx * vy[n]) / L); }
      const tx = (SR() - .5) * .5 * ht / r, ty = (SR() - .5) * .5 * ht / r, bev = Math.max(1, r * el * bevK), tone = .86 + .26 * SR(), c0 = col || pick(SR()), seed = SR() * 1000 | 0;
      const x0 = Math.max(0, Math.floor(cx - r - 1)), x1 = Math.min(cw - 1, Math.ceil(cx + r + 1)), y0 = Math.max(0, Math.floor(cy - r - 1)), y1 = Math.min(ch - 1, Math.ceil(cy + r + 1));
      if (x0 > x1 || y0 > y1) return;
      if (opt.rel) z0 = hgt[Math.min(ch - 1, Math.max(0, Math.round(cy))) * cw + Math.min(cw - 1, Math.max(0, Math.round(cx)))];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        let d = -1e9; for (let n = 0; n < nv; n++) { const e = ex[n] * x + ey[n] * y - eo[n]; if (e > d) d = e; }
        if (d >= 0) continue;
        const t = Math.min(1, -d / bev), p = y * cw + x, hh = z0 + ht * (opt.round ? Math.sqrt(t * (2 - t)) : t * t * (3 - 2 * t)) * (opt.lump ? 1 + opt.lump * vn(x / r * 2.6, y / r * 2.6, seed) : 1) + (tx * (x - cx) + ty * (y - cy)) * t + (opt.rough ? (hs(x, y, seed) - .5) * opt.rough : 0);
        if (hh <= hgt[p]) continue;
        hgt[p] = hh; if (opt.only && id[p] !== opt.only - 1 && opt.only > 0) continue;
        const gr = tone * (1 + .12 * (hs(x, y, seed + 1) - .5)) * (opt.speck && hs(x, y, seed + 2) > .93 ? .75 : 1);
        alb[3 * p] = c0[0] * gr; alb[3 * p + 1] = c0[1] * gr; alb[3 * p + 2] = c0[2] * gr; wet[p] = 0;
      }
    };
    // coarse aggregate standing a little proud of the broken faces (most of it is cut flush, above), never round the core
    const nearCore = (x, y) => core && Math.hypot(x / mm - core.x, y / mm - core.y) < core.r + 14;
    { const tries = Math.round(N / (mm * mm) / 70);
      for (let n = 0; n < tries; n++) { const x = SR() * cw, y = SR() * ch, p = (y | 0) * cw + (x | 0), k = id[p]; if (k < 0 || nearCore(x, y)) { SR(); continue; }
        const d = dIn[p] / mm; if (d > 14 || d < .5) { SR(); continue; }
        const r = (1.5 + 4.5 * SR() ** 2) * mm; stamp(x, y, r, 0, r * (.15 + .2 * SR()), .4, null, { rel: 1 }); } }
    // down in the gaps: a few big broken chunks with flat tops, smaller ones round them, grit everywhere
    { const area = N / (mm * mm), big = Math.round(area / 2600), mid = Math.round(area / 300);
      const conc = () => [150 + 16 * SR(), 146 + 14 * SR(), 138 + 12 * SR()];
      const put = (r, hk, bev, n2) => { for (let n = 0, tries = 0; n < n2 && tries < n2 * 30; tries++) { const x = SR() * cw, y = SR() * ch, p = (y | 0) * cw + (x | 0); if (id[p] >= 0 || nearCore(x, y)) continue;
          const d = dOut[p] / mm, rr = r() * mm; if (SR() > .35 + .65 * ss(25, 0, d)) continue; n++;
          const z = Math.max(FLOOR * mm, hgt[p] - rr * .35); stamp(x, y, rr, z, rr * hk * (.7 + .5 * SR()), bev, SR() < .8 ? conc() : null, { rough: .25 * mm, speck: 1, lump: .22 }); } };
      put(() => 12 + 16 * SR(), .75, .12, big); put(() => 4 + 8 * SR() ** 1.5, .7, .2, mid);
      for (let n = 0, M = Math.round(area / 6); n < M; n++) { const x = SR() * cw, y = SR() * ch, p = (y | 0) * cw + (x | 0); if (id[p] >= 0) continue;
        const r = (.5 + 2 * SR() ** 2.5) * mm; stamp(x, y, r, hgt[p] - r * .3, r * .6, .5, SR() < .5 ? [118 + 30 * SR(), 112 + 26 * SR(), 100 + 22 * SR()] : null, { rough: .1 * mm }); } }
    // fragments and grit lying on the slab tops, more near the edges, few behind the text or under the letter
    { const tries = Math.round(N / (mm * mm) / 200);
      for (let n = 0; n < tries; n++) { const x = SR() * cw, y = SR() * ch, p = (y | 0) * cw + (x | 0); if (id[p] < 0) { SR(); continue; }
        const d = dIn[p] / mm, X = x / s, Y = y / s, inSheet = X / mmC > SX0 && X / mmC < SX1 && Y / mmC > SY0 && Y / mmC < SY1;
        if (SR() > (.1 + .9 * ss(35, 4, d)) * (1 - quiet(X, Y)) * (inSheet ? .3 : 1)) continue;
        const big = SR() < .12, r = (big ? 2.5 + 6 * SR() : .4 + 1.6 * SR() ** 1.8) * mm;
        stamp(x, y, r, hgt[p] - .2 * mm, r * (big ? .5 : .55), big ? .25 : .5, big ? [158 + 12 * SR(), 154 + 10 * SR(), 146] : null, { rough: big ? .25 * mm : 0, speck: big }); } }

    // ---- bolt stubs: a cut-off M16 anchor, rusted, a rust bloom round it ----
    const rust = (p, a) => { const o = 3 * p, x = p % cw, y = (p / cw) | 0, v = .5 + .6 * fbm(x / mm / 1.8, y / mm / 1.8, 2, 231) + .15 * (hs(x, y, 233) - .5), C = v < .4 ? [92, 54, 32] : v < .62 ? [124, 68, 36] : [156, 90, 44]; alb[o] += (C[0] - alb[o]) * a; alb[o + 1] += (C[1] - alb[o + 1]) * a; alb[o + 2] += (C[2] - alb[o + 2]) * a; };
    const bloom = (cx, cy, R0, k) => { const x0 = Math.max(0, (cx - R0) * mm | 0), x1 = Math.min(cw - 1, (cx + R0) * mm | 0), y0 = Math.max(0, (cy - R0) * mm | 0), y1 = Math.min(ch - 1, (cy + R0) * mm | 0);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = y * cw + x; if (id[p] < 0) continue; const d = Math.hypot(x / mm - cx, y / mm - cy) / R0, n = fbm(x / mm / 5, y / mm / 5, 3, 241);
        const a = k * cl(1 - d + .45 * n) ** 1.6; if (a > .01) rust(p, a * (.75 + .25 * hs(x, y, 243))); } };
    // an M16 anchor: washer, hex nut (24 mm across flats) and the rod cut off above it, all rusted
    (() => {   // its own function, so V8 keeps it optimised across redraws
    for (const [bx, by, k] of bolts) { const sl = slabs[k] || slabs[0]; bloom(bx + 3, by + 4, 20, .32);
      const z = (sl.T + sl.tx * bx + sl.ty * by), rot = SR() * 1.05, ca = Math.cos(rot), sa = Math.sin(rot), nh = 13, rh = 6 + 8 * SR(), R1 = 17;
      const x0b = 0, x0 = Math.max(0, (bx - R1) * mm | 0), x1 = Math.min(cw - 1, (bx + R1) * mm | 0), y0 = Math.max(0, (by - R1) * mm | 0), y1 = Math.min(ch - 1, (by + R1) * mm | 0);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x / mm - bx, Y = y / mm - by, d = Math.hypot(X, Y), p = y * cw + x; if (d > R1) continue;
        const u = X * ca + Y * sa, v = -X * sa + Y * ca, hx = Math.max(Math.abs(u), Math.abs(u * .5 + v * .866), Math.abs(u * .5 - v * .866)), lump = .15 * vn(X * 1.3, Y * 1.3, 251);
        let hh = -1e9, kr = .95;
        if (hx < 12) { const hn = nh * Math.min(1, (12 - hx) / .7) - 1.6 * ss(10, 13.5, d) + lump; if (hn > hh) { hh = hn; kr = 1; } }   // nut, the corners chamfered
        if (d < 8) { const hr = nh + rh - .9 * ss(6.8, 8, d) + .7 * vn(X * .7, Y * .7, 253); if (hr > hh) hh = hr; }  // the rod, cut and rusted over
        hh = (z + hh) * mm; if (hh > hgt[p]) { hgt[p] = hh; rust(p, 1); const o = 3 * p, f = .5 + .5 * fbm(X / 4, Y / 4, 2, 257), iron = cl(f * 1.6 - .35) * kr * .7; alb[o] += (64 - alb[o]) * iron; alb[o + 1] += (56 - alb[o + 1]) * iron; alb[o + 2] += (50 - alb[o + 2]) * iron; } } }
    })();

    // ---- rebar: 12 mm deformed bar, the concrete spalled off it where it leaves the slab, bent and drooping over the gap ----
    const grv = new Uint8Array(N);
    (() => {   // its own function, so V8 keeps it optimised across redraws
    for (const Bar of bars) {
      const pts = []; let a = Bar.a, x = Bar.x, y = Bar.y; const n = Math.ceil(Bar.L / 1.5);
      const b2 = Bar.b2 || 1; for (let m = 0; m <= n; m++) { const t = m / n; if (t > Bar.bend && t <= b2) a += Bar.ba / Math.max(1, n * (b2 - Bar.bend)); pts.push([x, y, Bar.z + (Bar.rise || 0) * ss(.02, Bar.b2 ? b2 : .3, t) - Bar.droop * Math.max(0, (t - Bar.bend) / (1 - Bar.bend + 1e-6)) ** 1.4]); x += Math.cos(a) * 1.5; y += Math.sin(a) * 1.5; }
      const r = 4; bloom(Bar.x, Bar.y, 13, .4);
      if (!Bar.along) { const e = pts[Math.min(pts.length - 1, Math.round(n * .25))]; bloom(e[0], e[1], 9, .35); }
      for (let pass = 0; pass < 2; pass++) { let acc = 0;   // the spalled groove first, all along, then the bar in it
      for (let m = 1; m < pts.length; m++) {
        const [ax, ay, az] = pts[m - 1], [bx2, by2, bz] = pts[m], L = Math.hypot(bx2 - ax, by2 - ay) || 1, ux = (bx2 - ax) / L, uy = (by2 - ay) / L, R2 = r * 1.5;
        const x0 = Math.max(0, (Math.min(ax, bx2) - R2) * mm | 0), x1 = Math.min(cw - 1, (Math.max(ax, bx2) + R2) * mm | 0), y0 = Math.max(0, (Math.min(ay, by2) - R2) * mm | 0), y1 = Math.min(ch - 1, (Math.max(ay, by2) + R2) * mm | 0);
        for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
          const px = xx / mm - ax, py = yy / mm - ay, t = Math.max(0, Math.min(L, px * ux + py * uy)), d = Math.hypot(px - ux * t, py - uy * t), p = yy * cw + xx, zc = (az + (bz - az) * t / L);
          if (!pass) { if (d < R2 && id[p] >= 0) { const gv = (zc + r * .1 + Math.max(0, d - r) * 1.8 + 1.4 * vn(xx / mm / 2.5, yy / mm / 2.5, 261)) * mm; if (gv < hgt[p]) { hgt[p] = gv; if (!grv[p]) { grv[p] = 1; const o = 3 * p; alb[o] *= .93; alb[o + 1] *= .9; alb[o + 2] *= .86; } } } continue; }
          if (d >= r) continue;
          const along = acc + t, sd = px * -uy + py * ux, rib = .13 * Math.cos((along + sd * .7) * 6.283 / 6.5) ** 2 * ss(r, r * .4, d), hh = (zc + Math.sqrt(r * r - d * d) * .9 + rib + .3 * vn(along * .9, sd * .9, 275) + .12 * (hs(xx, yy, 279) - .5)) * mm;
          if (hh > hgt[p]) { hgt[p] = hh; const o = 3 * p, sc = .6 * fbm(along / 9 + Bar.x, sd / 6, 3, 271) + .4 * (hs(xx, yy, 273) - .5), k = .9 + .2 * hs(xx, yy, 277);
            const C0 = [128, 70, 36], C1 = sc > 0 ? [170, 98, 48] : [66, 44, 32], w = Math.min(1, Math.abs(sc) * 2.2);
            alb[o] = (C0[0] + (C1[0] - C0[0]) * w) * k; alb[o + 1] = (C0[1] + (C1[1] - C0[1]) * w) * k; alb[o + 2] = (C0[2] + (C1[2] - C0[2]) * w) * k; wet[p] = 0; }
        }
        acc += L;
      } }
    }
    })();
    // ---- moss: in the damp of a gap, climbing a little onto the broken faces ----
    (() => {   // its own function, so V8 keeps it optimised across redraws
    for (const [mx0, my0, mr] of moss) {
      const x0 = Math.max(0, (mx0 - mr) * mm | 0), x1 = Math.min(cw - 1, (mx0 + mr) * mm | 0), y0 = Math.max(0, (my0 - mr) * mm | 0), y1 = Math.min(ch - 1, (my0 + mr) * mm | 0);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = y * cw + x, X = x / mm, Y = y / mm, d = Math.hypot(X - mx0, Y - my0) / mr + .5 * fbm(X / 7, Y / 7, 3, 281);
        let a = ss(1, .55, d); if (id[p] >= 0) a *= ss(5, 0, dIn[p] / mm); if (a < .02) continue;
        const tuft = vn(X * 1.8, Y * 1.8, 283) * .5 + .5, f = hs(x, y, 285), o = 3 * p, C = tuft > .55 ? [92, 104, 46] : [58, 70, 32];
        alb[o] += (C[0] * (.85 + .3 * f) - alb[o]) * a; alb[o + 1] += (C[1] * (.85 + .3 * f) - alb[o + 1]) * a; alb[o + 2] += (C[2] * (.85 + .3 * f) - alb[o + 2]) * a;
        hgt[p] += (1.5 * tuft + .5 * f) * mm * a; } }
    })();

    // ---- occlusion: height blurred at ~2 mm and ~14 mm (box passes) ----
    const boxBlur = (src, rad, passes) => { const out = new Float32Array(src), tmp = new Float32Array(N), br = Math.max(1, Math.round(rad));
      for (let pass = 0; pass < passes; pass++) {
        for (let j = 0; j < ch; j++) { let a = 0; const o = j * cw; for (let i = -br; i <= br; i++) a += out[o + Math.min(cw - 1, Math.max(0, i))];
          for (let i = 0; i < cw; i++) { tmp[o + i] = a / (2 * br + 1); a += out[o + Math.min(cw - 1, i + br + 1)] - out[o + Math.max(0, i - br)]; } }
        for (let i = 0; i < cw; i++) { let a = 0; for (let j = -br; j <= br; j++) a += tmp[Math.min(ch - 1, Math.max(0, j)) * cw + i];
          for (let j = 0; j < ch; j++) { out[j * cw + i] = a / (2 * br + 1); a += tmp[Math.min(ch - 1, j + br + 1) * cw + i] - tmp[Math.max(0, j - br) * cw + i]; } } }
      return out; };
    const b1 = boxBlur(hgt, 1.6 * mm, 2), b2 = boxBlur(hgt, 12 * mm, 2);

    // ---- the light: upper left, the 3D sheet's sun. shadows swept along the light, row by row ----
    const Lx = -.5, Ly = -.6, Lz = .62, Ln = Math.hypot(Lx, Ly, Lz), lx = Lx / Ln, ly = Ly / Ln, lz = Lz / Ln, hx = lx, hy = ly, hz = lz + 1, hn = Math.hypot(hx, hy, hz);
    const slope = lz / Math.hypot(lx, ly), kx = lx / Math.abs(ly), stepD = Math.hypot(kx, 1), drop = slope * stepD;
    const SH = new Float32Array(N), sh = new Float32Array(N); SH.set(hgt.subarray(0, cw));
    (() => {   // its own function, so V8 keeps it optimised across redraws
    for (let j = 1; j < ch; j++) { const o = j * cw, q = o - cw;
      for (let i = 0; i < cw; i++) { const bx = i + kx; let back;
        if (bx < 0) back = hgt[o + i]; else { const b0 = bx | 0, f = bx - b0; back = SH[q + b0] * (1 - f) + SH[q + Math.min(cw - 1, b0 + 1)] * f; }
        back -= drop; const h = hgt[o + i];
        sh[o + i] = cl((back - h) / (1.3 * mm)); SH[o + i] = back > h ? back : h; } }
    })();
    const shS = boxBlur(sh, .5 * mm, 1);

    const c = document.createElement("canvas"); c.width = cw; c.height = ch; const x = c.getContext("2d"), img = x.createImageData(cw, ch), d = img.data;
    (() => {   // its own function, so V8 keeps it optimised across redraws
    for (let j = 0, p = 0; j < ch; j++) for (let i = 0; i < cw; i++, p++) {
      const X = i / s, Y = j / s, q = qA[p], relief = 1 - .4 * q, h = hgt[p];
      let gx = (hgt[i < cw - 1 ? p + 1 : p] - hgt[i > 0 ? p - 1 : p]) * .5, gy = (hgt[j < ch - 1 ? p + cw : p] - hgt[j > 0 ? p - cw : p]) * .5;
      const gm = Math.sqrt(gx * gx + gy * gy), cap = 4; if (gm > cap) { gx *= cap / gm; gy *= cap / gm; }   // a cliff face reads as a steep wall, not a black line
      gx *= relief; gy *= relief;
      const nl = Math.sqrt(gx * gx + gy * gy + 1), nx = -gx / nl, ny = -gy / nl, nz = 1 / nl, dif = Math.max(0, nx * lx + ny * ly + nz * lz);
      const shd = shS[p], lit = dif * (1 - shd);
      const d1 = b1[p] - h, ao = (1 - .3 * cl(d1 / (1.8 * mm)) * ss(14 * mm, 5 * mm, d1)) * (1 - .45 * cl((b2[p] - h) / (40 * mm)));
      const sp = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hn), 30) * .06 * (1 - shd);
      // sun warm, sky in the shade cool
      const amb = .36 * ao, sun = .78 * lit;
      const vx = X / W - .45, vy = Y / H - .45, vg = 1.04 - .1 * Math.sqrt(vx * vx + vy * vy);
      const o = 4 * p, a3 = 3 * p;
      d[o] = (alb[a3] * (amb * .93 + sun * 1.04) + spec(sp)) * vg;
      d[o + 1] = (alb[a3 + 1] * (amb * .98 + sun * 1.0) + spec(sp)) * vg;
      d[o + 2] = (alb[a3 + 2] * (amb * 1.1 + sun * .93) + spec(sp)) * vg; d[o + 3] = 255;
    }
    })();
    function spec(v) { return v * 255; }
    x.putImageData(img, 0, 0);

    // ---- one dry weed in a gap: a tuft of dead grass, lit where its blades rise out of the shade ----
    if (weed) { x.save(); x.scale(s, s); const VR = rng(919), X0 = weed[0] * mmC, Y0 = weed[1] * mmC, wk = weed[2], blades = [];
      const aw = weed[3]; for (let b = 0; b < 26; b++) blades.push({ a: aw + (VR() - .5) * 2.4 * (VR() < .8 ? .6 : 1.4), len: (16 + 40 * VR() ** .8) * mmC * wk, w: (1.3 + 1.3 * VR()) * mmC * Math.sqrt(wk), bend: (VR() - .5) * 1.4, dry: VR(), lift: VR() });
      blades.sort((p1, p2) => p1.lift - p2.lift);
      const path = (bl, ox, oy) => { const ca = Math.cos(bl.a), sa = Math.sin(bl.a), pts = [];
        for (let t = 0; t <= 1.0001; t += .1) { const u = t * bl.len, off = bl.bend * u * u / bl.len * .6; pts.push([X0 + ox * t + ca * u - sa * off, Y0 + oy * t + sa * u + ca * off, t]); }
        const nrm = m => { const nx = -(pts[Math.min(m + 1, 10)][1] - pts[Math.max(m - 1, 0)][1]), ny = pts[Math.min(m + 1, 10)][0] - pts[Math.max(m - 1, 0)][0], L = Math.hypot(nx, ny) || 1; return [nx / L, ny / L]; };
        x.beginPath(); pts.forEach(([px, py, t], m) => { const [nx, ny] = nrm(m), hw = bl.w * .5 * (1 - t) ** .8; m ? x.lineTo(px + nx * hw, py + ny * hw) : x.moveTo(px + nx * hw, py + ny * hw); });
        for (let m = 10; m >= 0; m--) { const [px, py, t] = pts[m], [nx, ny] = nrm(m), hw = bl.w * .5 * (1 - t) ** .8; x.lineTo(px - nx * hw, py - ny * hw); }
        x.closePath(); return pts; };
      // the blades stand up out of the gap: their shadows fall long, down and right
      x.fillStyle = "rgba(8,7,6,.3)"; for (const bl of blades) { const o2 = (14 + 30 * bl.lift) * mmC * wk; path(bl, o2 * .8, o2); x.fill(); }
      const shAt = (X, Y) => shS[Math.min(ch - 1, Math.max(0, Math.round(Y * s))) * cw + Math.min(cw - 1, Math.max(0, Math.round(X * s)))];
      for (const bl of blades) {
        const pts = path(bl, 0, 0), e = pts[10], gr = x.createLinearGradient(X0, Y0, e[0], e[1]), litE = (.95 + .25 * bl.lift) * (1 - .55 * shAt(e[0], e[1]));
        const f = (v, k) => v.map(u => Math.round(u * k)).join(",");
        gr.addColorStop(0, `rgb(${f([40, 38, 28], .9)})`); gr.addColorStop(.4, `rgb(${f(bl.dry > .4 ? [138, 122, 82] : [96, 98, 58], litE * .85)})`); gr.addColorStop(1, `rgb(${f([198, 182, 136], litE)})`);
        x.fillStyle = gr; x.fill();
        x.strokeStyle = `rgba(232,222,186,${.1 + .1 * bl.lift})`; x.lineWidth = Math.max(.35, bl.w * .14); x.beginPath(); pts.slice(2, 8).forEach(([px, py], m) => m ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke();
      }
      x.restore(); }

    card.style.backgroundImage = `url(${c.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g6", document.currentScript, draw) : draw;   // drawn once near the screen, then cached (GCACHE)
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
