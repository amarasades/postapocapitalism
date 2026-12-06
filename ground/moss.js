/* ---------- GROUND 5: moss and fern bed (Dec 6, preview) ----------
   ?ground=5. The letter has been lying on a damp forest floor for a while: the place taken back. Seen from straight
   above at the letter's scale (sheet = 175 mm, 1 mm = `mm` canvas px). Built like GROUND 4, as a height field lit from
   the upper left:
   - cushions: lumpy domes of moss (stamped with max, so crevices open where they meet), each its own species and tone;
   - shoots: every moss shoot is a star of narrow leaves a few mm across (jittered grid per species, precomputed), its
     leaves swept by the cushion's own curl, tips lighter and yellower (new growth), the gaps between shoots deep and dark;
   - litter (beech leaves, twigs, pine needles) is drawn into a colour + height layer and set INTO the height field, so
     moss shoots poke through its edges and it casts shadows like everything else;
   - the light is dappled (soft sun flecks through a canopy), moss is translucent where lit;
   - where the letter lies (the .mark's sheet) the moss is pressed flat and darker; behind the text it's darker and calm;
   - then, in 2D on top: two or three fern fronds reaching in from the edges with soft shadows, and dew on some tips.
   Canvas only (no svg, no canvas filter: CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 5) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-5");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const TAU = Math.PI * 2;

  const draw = () => {
    const W = card.clientWidth, H = card.clientHeight; if (W < 50 || H < 50) return;
    const s = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * s), ch = Math.round(H * s), N = cw * ch, long = W >= H;
    const cr = card.getBoundingClientRect(), mk = card.querySelector(".mark").getBoundingClientRect();
    const mmC = Math.max(.7, mk.width * (4 / 5.2) / 175), mm = mmC * s;     // CSS px per mm, canvas px per mm
    const Wm = W / mmC, Hm = H / mmC;
    // the text's real line boxes and the small labels
    let t0 = 1e9, t1 = -1e9, u0 = 1e9, u1 = -1e9; const rg = document.createRange(), tw = document.createTreeWalker(card.querySelector(".mark + div"), NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (!n.textContent.trim()) continue; rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 2) { t0 = Math.min(t0, q.left - cr.left); t1 = Math.max(t1, q.right - cr.left); u0 = Math.min(u0, q.top - cr.top); u1 = Math.max(u1, q.bottom - cr.top); } }
    const labs = [...card.querySelectorAll(".num")].map(e => e.getBoundingClientRect()).filter(q => q.width).map(q => [q.left - cr.left, q.top - cr.top, q.right - cr.left, q.bottom - cr.top]);
    // owner, Dec 6: no dark zone behind the text, the text is legible on the moss as it is (whiter ink in CSS)
    const quiet = () => 0, quiet0 = (X, Y) => { const dx = Math.max(t0 - 20 - X, 0, X - t1 - 20), dy = Math.max(u0 - 20 - Y, 0, Y - u1 - 20); return Math.max(0, 1 - Math.hypot(dx, dy) / (long ? 60 : 36)); };
    // where the letter lies: the open sheet, ~175 x 145 mm round the mark's centre, a touch askew
    const LX = (mk.left - cr.left + mk.width / 2) / mmC, LY = (mk.top - cr.top + mk.height / 2) / mmC, LA = .05, LCa = Math.cos(LA), LSa = Math.sin(LA);
    const pressed = (mx, my) => { const dx = mx - LX, dy = my - LY; if (dx * dx + dy * dy > 15000) return 0; const u = dx * LCa + dy * LSa, v = -dx * LSa + dy * LCa, e = 4 * vn(mx / 9, my / 9, 501);
      const o = Math.max(Math.abs(u) - 84, Math.abs(v) - 70); return ss(6, -6, o + e); };

    // ---- dappled light: soft sun flecks through a canopy (in mm). quiet behind the text ----
    const fleckAt = (mx, my) => { const f = fbm(mx / 85 + 3.1, my / 85, 3, 401) + .35 * vn(mx / 30, my / 30, 409); return ss(.02, .32, f); };

    // ---- cushions: domes stamped with max; each carries a species and a tone ----
    // species: 0 star moss (Polytrichum: big stars), 1 broom moss (Dicranum: sickle leaves swept one way), 2 fine carpet (Hypnum)
    const SP = [{ g: 3.1, k0: 6, k1: 9, R0: .75, R1: 1.5, hw: .15, top: 1.6, curl: .35 },
                { g: 2.1, k0: 5, k1: 7, R0: .8, R1: 1.3, hw: .2, top: 1.1, curl: 1.3 },
                { g: 1.25, k0: 4, k1: 6, R0: .85, R1: 1.4, hw: .26, top: .7, curl: .6 }];
    const CRg = rng(777), cush = [];
    { const area = Wm * Hm, M = Math.round(area / 1500) + 8;
      for (let n = 0; n < M; n++) { const r = 16 + 38 * CRg() ** 1.4, sp = CRg(), x = -20 + CRg() * (Wm + 40), y = -20 + CRg() * (Hm + 40);
        cush.push({ x, y, r, h: r * (.16 + .1 * CRg()), sp: sp < .38 ? 0 : sp < .72 ? 1 : 2, tone: CRg(), dry: CRg() < .14 ? .5 + .5 * CRg() : 0, curl: (CRg() < .5 ? -1 : 1) * (.6 + .6 * CRg()), dir: CRg() * TAU }); } }
    // in canvas px: cushion height (mm) and the winner's index
    // cushions are smooth at the pixel scale: stamped at half resolution, read back bilinear
    const c2w = (cw >> 1) + 2, c2h = (ch >> 1) + 2, m2 = mm / 2, HC2 = new Float32Array(c2w * c2h).fill(-2), CI2 = new Int16Array(c2w * c2h).fill(-1);
    // the lumps, precomputed once at a quarter of the resolution (a cushion reads them at its own offset)
    const qw = (cw >> 2) + 64, qh = (ch >> 2) + 64, NA = new Float32Array(qw * qh), NB = new Float32Array(qw * qh);
    for (let j = 0, b = 0; j < qh; j++) for (let i = 0; i < qw; i++, b++) { const mx = i * 4 / mm, my = j * 4 / mm; NA[b] = .22 * vn(mx / 11, my / 11, 300) + .12 * vn(mx / 7, my / 7, 360); NB[b] = vn(mx / 3.5, my / 3.5, 351); }
    cush.forEach((c, ci) => { const rp = c.r * 1.3 * m2, cx = c.x * m2, cy = c.y * m2, oi = (ci * 13) % 60, oj = (ci * 29) % 60;
      const x0 = Math.max(0, Math.floor(cx - rp)), x1 = Math.min(c2w - 1, Math.ceil(cx + rp)), y0 = Math.max(0, Math.floor(cy - rp)), y1 = Math.min(c2h - 1, Math.ceil(cy + rp)), ir = 1 / c.r;
      for (let y = y0; y <= y1; y++) { const dy = (y - cy) / m2, rq = ((y >> 1) + oj) * qw + oi, ty = (y & 1) * .5;
        for (let x = x0; x <= x1; x++) {
          const dx = (x - cx) / m2, d0 = Math.sqrt(dx * dx + dy * dy) * ir; if (d0 >= 1.3) continue;
          // lumpy outline and a lumpy top: a cushion is a cluster of smaller domes
          const b = rq + (x >> 1), tx = (x & 1) * .5, na = (NA[b] * (1 - tx) + NA[b + 1] * tx) * (1 - ty) + (NA[b + qw] * (1 - tx) + NA[b + qw + 1] * tx) * ty, d = d0 / (1 + na + .08 * NB[b]); if (d >= 1) continue;
          const h = c.h * Math.pow(1 - d * d, .4) * (1 + .5 * na) - 1.2 * d ** 6, p = y * c2w + x;
          if (h > HC2[p]) { HC2[p] = h; CI2[p] = ci; } } } });
    const HC = new Float32Array(N), CI = new Int16Array(N);
    for (let j = 0, p = 0; j < ch; j++) { const fy = j / 2, y0 = Math.min(c2h - 2, fy | 0), ty = fy - y0;
      for (let i = 0; i < cw; i++, p++) { const fx = i / 2, x0 = Math.min(c2w - 2, fx | 0), tx = fx - x0, b = y0 * c2w + x0;
        HC[p] = (HC2[b] * (1 - tx) + HC2[b + 1] * tx) * (1 - ty) + (HC2[b + c2w] * (1 - tx) + HC2[b + c2w + 1] * tx) * ty; CI[p] = CI2[b]; } }

    // ---- per-species shoot grids, precomputed ----
    const grids = SP.map((S, si) => { const nx = Math.ceil(Wm / S.g) + 3, ny = Math.ceil(Hm / S.g) + 3, n = nx * ny, G = { nx, ny, cx: new Float32Array(n), cy: new Float32Array(n), R: new Float32Array(n), k: new Uint8Array(n), rot: new Float32Array(n), ho: new Float32Array(n), tn: new Float32Array(n), ll: new Float32Array(n) };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i, a = hs(i, j, 11 + si * 7), b = hs(i, j, 12 + si * 7), c = hs(i, j, 13 + si * 7), e = hs(i, j, 14 + si * 7);
        G.cx[q] = (i - 1 + .1 + .8 * a) * S.g; G.cy[q] = (j - 1 + .1 + .8 * b) * S.g; G.R[q] = S.g * (S.R0 + (S.R1 - S.R0) * c ** 1.3) * .5 * 1.65;
        G.k[q] = S.k0 + Math.floor(e * (S.k1 - S.k0 + 1)); G.rot[q] = hs(i, j, 15 + si * 7) * TAU; G.ho[q] = (hs(i, j, 16 + si * 7) - .5) * S.top * .9; G.tn[q] = hs(i, j, 17 + si * 7); G.ll[q] = hs(i, j, 18 + si * 7); }
      return G; });

    // ---- litter: leaves, twigs, needles, drawn into a colour layer and a height layer (canvas px) ----
    const LC = document.createElement("canvas"); LC.width = cw; LC.height = ch; const lg = LC.getContext("2d");
    const LH = document.createElement("canvas"); LH.width = cw; LH.height = ch; const lh = LH.getContext("2d");
    lg.scale(mm, mm); lh.scale(mm, mm);   // both in mm
    const R = rng(1201);
    // keep litter clear of the text (mm boxes) and mostly off the letter
    const txt = [t0 / mmC - 14, u0 / mmC - 14, t1 / mmC + 14, u1 / mmC + 14];
    const clearOf = (x, y, pad) => !(x > txt[0] - pad && x < txt[2] + pad && y > txt[1] - pad && y < txt[3] + pad);
    const spot = (pad, tries = 60) => { for (let n = 0; n < tries; n++) { const x = 8 + R() * (Wm - 16), y = 8 + R() * (Hm - 16); if (clearOf(x, y, pad) && pressed(x, y) < .2) return [x, y]; } return null; };
    // a beech leaf, years on the ground: ovate, wavy edge, straight parallel veins, brown, spotted, skeletonised patches
    const beech = (x0, y0, len, ang, tone) => {
      const wid = len * .58, pts = [];
      for (let n = 0; n <= 60; n++) { const t = n / 60, a = t * TAU, u = Math.cos(a), v = Math.sin(a);
        const along = (1 - u) / 2, wk = Math.sin(Math.PI * along ** .85) * (1 - .15 * along), tooth = 1 + .04 * Math.sin(along * 9 * TAU) + .03 * (R() - .5);
        pts.push([(along - .45) * len, v * wid / 2 * wk * tooth]); }
      const ca = Math.cos(ang), sa = Math.sin(ang), P = ([u, v]) => [x0 + u * ca - v * sa, y0 + u * sa + v * ca];
      const path = g => { g.beginPath(); pts.forEach((q, n) => { const [X, Y] = P(q); n ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
      const base = tone < .5 ? [104, 72, 46] : [82, 62, 46];
      lg.save(); path(lg); lg.fillStyle = `rgb(${base})`; lg.fill(); lg.clip();
      // mottling, dark rot spots, a bleached patch
      for (let m = 0; m < 26; m++) { const q = P([(R() - .45) * len, (R() - .5) * wid]), r = len * (.04 + .14 * R()), dk = R() < .55, gg = lg.createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
        gg.addColorStop(0, dk ? `rgba(40,28,18,${.2 + .3 * R()})` : `rgba(150,124,96,${.12 + .18 * R()})`); gg.addColorStop(1, "rgba(0,0,0,0)"); lg.fillStyle = gg; lg.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r); }
      // veins: midrib and 8 pairs of straight laterals
      lg.lineCap = "round"; const mid0 = P([-.45 * len, 0]), mid1 = P([.52 * len, 0]);
      lg.strokeStyle = "rgba(196,150,96,.55)"; lg.lineWidth = .7; lg.beginPath(); lg.moveTo(...mid0); lg.lineTo(...mid1); lg.stroke();
      for (let m = 1; m <= 8; m++) { const u = -.45 * len + m / 9.2 * len * .97; for (const sd of [1, -1]) { const along = (u / len + .45), wk = Math.sin(Math.PI * Math.min(1, along) ** .85) * wid / 2 * .92;
        const a = P([u, 0]), b = P([u + wk * .75, sd * wk]); lg.strokeStyle = "rgba(60,34,18,.35)"; lg.lineWidth = .55; lg.beginPath(); lg.moveTo(...a); lg.lineTo(b[0] + .25, b[1] + .25); lg.stroke();
        lg.strokeStyle = "rgba(200,150,96,.32)"; lg.lineWidth = .35; lg.beginPath(); lg.moveTo(...a); lg.lineTo(...b); lg.stroke(); } }
      lg.restore();
      // the height: a thin plate, curling up a little at the rim, sunk at its tip into the moss
      lh.save(); path(lh); lh.clip(); lh.fillStyle = "rgb(150,150,150)"; path(lh); lh.fill();
      lh.lineJoin = "round"; for (const [wd, c] of [[3.2, 175], [1.6, 205]]) { lh.strokeStyle = `rgb(${c},${c},${c})`; lh.lineWidth = wd; path(lh); lh.stroke(); }
      lh.strokeStyle = "rgb(170,170,170)"; lh.lineWidth = .9; lh.beginPath(); lh.moveTo(...mid0); lh.lineTo(...mid1); lh.stroke();
      lh.restore();
      // holes: chewed and rotted through (the moss shows), erased from both layers
      for (let m = 0; m < 3 + R() * 5; m++) { const q = P([(R() - .3) * len * .8, (R() - .5) * wid * .7]), r = len * (.02 + .06 * R()) ;
        for (const g of [lg, lh]) { g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); for (let n = 0; n < 9; n++) { const a = n / 9 * TAU, rr = r * (.6 + .6 * R()); n ? g.lineTo(q[0] + Math.cos(a) * rr, q[1] + Math.sin(a) * rr) : g.moveTo(q[0] + Math.cos(a) * rr, q[1] + Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore(); } }
    };
    // a twig: a wobbly tapering stick with bark, a side shoot
    const labM = labs.map(l => [l[0] / mmC, l[1] / mmC, l[2] / mmC, l[3] / mmC]);
    const okPt = (x, y, pad) => clearOf(x, y, pad) && labM.every(l => !(x > l[0] - pad && x < l[2] + pad && y > l[1] - pad && y < l[3] + pad));
    // a twig: straight runs that kink at the nodes (wood doesn't curve smoothly), a knob at each node, one or two side
    // shoots, a snapped end; grey-brown bark with lichen crusts. Placed only where all of it stays clear of the text
    const twigPath = (x0, y0, len, ang, w, Rt) => { const pts = []; let a = ang, x = x0, y = y0, t = 0; pts.push([x, y, w, 1]);
      while (t < len) { const seg = 7 + 14 * Rt(), n = Math.ceil(seg / 1.5); a += (Rt() - .5) * .55;
        for (let m = 1; m <= n && t < len; m++) { t += seg / n; x += Math.cos(a) * seg / n; y += Math.sin(a) * seg / n; pts.push([x, y, w * (1 - .4 * t / len) * (1 + .06 * Math.sin(t * 1.7)), m === n ? 1 : 0]); } }
      return pts; };
    const twig = (x0, y0, len, ang, w) => {
      let main = null;
      for (let k = 0; k < 16 && !main; k++) { const Rt = rng(9001 + k * 7), a = ang + (k ? (Rt() - .5) * 1.6 : 0), p = twigPath(x0, y0, len, a, w, Rt);
        if (p.every(q => okPt(q[0], q[1], 10))) { main = [p]; for (let b = 0; b < 2; b++) { const nd = p.filter(q => q[3]), n0 = nd[1 + Math.floor(Rt() * Math.max(1, nd.length - 2))]; if (!n0) continue;
          const sb = twigPath(n0[0], n0[1], len * (.15 + .25 * Rt()), a + (Rt() < .5 ? -1 : 1) * (.5 + .5 * Rt()), n0[2] * .55, Rt); if (sb.every(q => okPt(q[0], q[1], 10))) main.push(sb); } } }
      if (!main) return;
      for (const pts of main) {
        const str = (g, f) => { g.lineCap = "round"; g.lineJoin = "round"; for (let n = 1; n < pts.length; n++) { f(g, pts[n][2]); g.beginPath(); g.moveTo(pts[n - 1][0], pts[n - 1][1]); g.lineTo(pts[n][0], pts[n][1]); g.stroke(); } };
        str(lg, (g, wd) => { g.strokeStyle = "rgb(80,66,52)"; g.lineWidth = wd; });
        str(lg, (g, wd) => { g.strokeStyle = "rgba(122,106,86,.35)"; g.lineWidth = wd * .45; });
        // bark: fine dark fissures along it, pale flecks
        for (let n = 1; n < pts.length; n++) { const wd = pts[n][2], dx = pts[n][0] - pts[n - 1][0], dy = pts[n][1] - pts[n - 1][1], L = Math.hypot(dx, dy) || 1;
          if (R() < .5) { const o = (R() - .5) * wd * .7; lg.strokeStyle = "rgba(40,32,24,.5)"; lg.lineWidth = .25; lg.beginPath(); lg.moveTo(pts[n - 1][0] - dy / L * o, pts[n - 1][1] + dx / L * o); lg.lineTo(pts[n][0] - dy / L * o, pts[n][1] + dx / L * o); lg.stroke(); }
          // knobs at the nodes
          if (pts[n][3]) { lg.fillStyle = "rgba(70,58,46,.8)"; lg.beginPath(); lg.ellipse(pts[n][0], pts[n][1], wd * .62, wd * .55, R() * 3, 0, TAU); lg.fill(); }
          // lichen crusts
          if (R() < .08) for (let m = 0; m < 4; m++) { lg.fillStyle = R() < .6 ? "rgba(150,158,130,.5)" : "rgba(110,120,88,.45)"; lg.beginPath(); lg.ellipse(pts[n][0] + (R() - .5) * wd * .8, pts[n][1] + (R() - .5) * wd * .8, wd * (.12 + .2 * R()), wd * (.1 + .15 * R()), R() * 3, 0, TAU); lg.fill(); } }
        // the snapped end: pale wood
        const e = pts[pts.length - 1]; lg.fillStyle = "rgb(168,148,112)"; lg.beginPath(); lg.arc(e[0], e[1], e[2] * .42, 0, TAU); lg.fill();
        for (const [k, c] of [[1, 120], [.7, 175], [.35, 215]]) str(lh, (g, wd) => { g.strokeStyle = `rgb(${c},${c},${c})`; g.lineWidth = wd * k; });
      }
    };
    // pine needles: pairs from a sheath, thin, brown to grey
    const needles = (x0, y0, n, spread) => { for (let m = 0; m < n; m++) { const x = x0 + (R() - .5) * spread, y = y0 + (R() - .5) * spread * .7, a = R() * TAU, L = 32 + 30 * R(), pair = R() < .5, sp = .05 + .12 * R(), old = R(), c = old < .5 ? [128, 84, 50] : old < .85 ? [104, 80, 58] : [140, 112, 74];
      if (!okPt(x, y, 20) || !okPt(x + Math.cos(a) * L, y + Math.sin(a) * L, 8)) continue;
      for (const da of pair ? [-sp, sp] : [0]) { const bend = (R() - .5) * .3, ex = x + Math.cos(a + da) * L, ey = y + Math.sin(a + da) * L, mx2 = x + Math.cos(a + da + bend) * L * .5, my2 = y + Math.sin(a + da + bend) * L * .5;
        lg.strokeStyle = `rgb(${c})`; lg.lineWidth = 1.3; lg.lineCap = "round"; lg.beginPath(); lg.moveTo(x, y); lg.quadraticCurveTo(mx2, my2, ex, ey); lg.stroke();
        lg.strokeStyle = "rgba(196,150,100,.35)"; lg.lineWidth = .4; lg.stroke();
        lh.strokeStyle = "rgb(45,45,45)"; lh.lineWidth = 1.2; lh.lineCap = "round"; lh.beginPath(); lh.moveTo(x, y); lh.quadraticCurveTo(mx2, my2, ex, ey); lh.stroke(); }
      if (pair) { lg.fillStyle = "rgb(62,42,28)"; lg.fillRect(x - .6, y - .6, 1.3, 1.3); } } };
    // needles first (leaves lie over them), twigs last; heights combine by max so nothing carves a groove in another
    lh.globalCompositeOperation = "lighten";
    { if (long) { needles(Wm * .08, Hm * .2, 9, 90); needles(Wm * .78, Hm * .92, 10, 160); needles(Wm * .45, Hm * .9, 5, 60); } else { needles(Wm * .8, Hm * .5, 6, 80); needles(Wm * .3, Hm * .97, 6, 120); }
      const L1 = long ? [Wm * .93, Hm * .2] : [Wm * .86, Hm * .5], L2 = long ? [Wm * .47, Hm * .9] : [Wm * .1, Hm * .53];
      const p1 = okPt(...L1, 30) ? L1 : spot(30), p2 = okPt(...L2, 30) ? L2 : spot(30);
      if (p1) beech(p1[0], p1[1], long ? 82 : 68, 2.2 + R() * .4, 0);
      if (p2) beech(p2[0], p2[1], long ? 70 : 58, -.6 + R() * .5, 1);
      const tw1 = long ? [Wm * .5, Hm * .05] : [Wm * .95, Hm * .02];
      if (long) twig(tw1[0], tw1[1], 110, .25, 4.6);
      const tw2 = long ? [Wm * .99, Hm * .66] : [Wm * .02, Hm * .5];
      twig(tw2[0], tw2[1], 80, long ? 2.7 : -.3, 3.6);
    }
    const LCd = lg.getImageData(0, 0, cw, ch).data, LHd = lh.getImageData(0, 0, cw, ch).data;
    const boxBlur = (src, rad, w = cw, h = ch) => { const out = new Float32Array(src), tmp = new Float32Array(w * h);
      for (let pass = 0; pass < 2; pass++) {
        for (let j = 0; j < h; j++) { let a = 0; const o = j * w; for (let i = -rad; i <= rad; i++) a += out[o + Math.min(w - 1, Math.max(0, i))];
          for (let i = 0; i < w; i++) { tmp[o + i] = a / (2 * rad + 1); a += out[o + Math.min(w - 1, i + rad + 1)] - out[o + Math.max(0, i - rad)]; } }
        for (let i = 0; i < w; i++) { let a = 0; for (let j = -rad; j <= rad; j++) a += tmp[Math.min(h - 1, Math.max(0, j)) * w + i];
          for (let j = 0; j < h; j++) { out[j * w + i] = a / (2 * rad + 1); a += tmp[Math.min(h - 1, j + rad + 1) * w + i] - tmp[Math.max(0, j - rad) * w + i]; } } }
      return out; };
    // wide blurs are done at a quarter of the resolution (4x4 block means) and read back bilinear
    const w4 = (cw >> 2) + 1, h4 = (ch >> 2) + 1;
    const blur4 = (src, radMM) => { const A = new Float32Array(w4 * h4), C = new Float32Array(w4 * h4);
      for (let j = 0, p = 0; j < ch; j++) { const o = (j >> 2) * w4; for (let i = 0; i < cw; i++, p++) { A[o + (i >> 2)] += src[p]; C[o + (i >> 2)]++; } }
      for (let b = 0; b < A.length; b++) A[b] = C[b] ? A[b] / C[b] : 0;
      return boxBlur(A, Math.max(1, Math.round(radMM * mm / 4)), w4, h4); };
    const smp4 = (A, i, j) => { const fx = Math.max(0, (i - 1.5) / 4), fy = Math.max(0, (j - 1.5) / 4), x0 = Math.min(w4 - 2, fx | 0), y0 = Math.min(h4 - 2, fy | 0), tx = Math.min(1, fx - x0), ty = Math.min(1, fy - y0), b = y0 * w4 + x0;
      return (A[b] * (1 - tx) + A[b + 1] * tx) * (1 - ty) + (A[b + w4] * (1 - tx) + A[b + w4 + 1] * tx) * ty; };
    // how deep inside a piece of litter we are (its alpha blurred over ~2 mm): the rims sink into the moss, the middles rest on it
    const HCb = blur4(HC, 5);
    const LAf = new Float32Array(N); for (let p = 0; p < N; p++) LAf[p] = LCd[4 * p + 3] / 255; const LAB = boxBlur(LAf, Math.max(2, Math.round(1.6 * mm)));

    // ---- the per-pixel moss: height (mm) and albedo ----
    const hgt = new Float32Array(N), alb = new Uint8ClampedArray(N * 3), tipA = new Uint8Array(N), wet = new Uint8Array(N);
    const PAL = [ // per species: deep, mid, tip (light yellow-green)
      [[34, 44, 18], [72, 92, 30], [140, 152, 52]],
      [[38, 46, 20], [84, 98, 36], [150, 156, 66]],
      [[42, 50, 22], [92, 106, 40], [146, 160, 70]]];
    const GAP = [32, 30, 18];
    // quiet (behind the text) and pressed (under the letter), at a quarter of the resolution
    const QP = new Float32Array(qw * qh), PP = new Float32Array(qw * qh);
    for (let j = 0, b = 0; j < qh; j++) for (let i = 0; i < qw; i++, b++) { const qv = quiet(i * 4 / s, j * 4 / s); QP[b] = qv > 0 && qv < 1 ? ss(0, 1, qv + .35 * vn(i * 4 / mm / 22, j * 4 / mm / 22, 611) * (1 - qv) * qv * 4) : qv; PP[b] = pressed(i * 4 / mm, j * 4 / mm); }
    const LL = new Float32Array(256); for (let n = 0; n < 256; n++) LL[n] = .7 + .3 * hs(n, 7, 31);
    for (let j = 0, p = 0; j < ch; j++) { const my = j / mm, rq = (j >> 2) * qw, fy = (j & 3) / 4;
     for (let i = 0; i < cw; i++, p++) {
      const mx = i / mm, ci = CI[p], base = HC[p];
      const c = ci >= 0 ? cush[ci] : null, si = c ? c.sp : 2, S = SP[si], G = grids[si];
      const fx = (i & 3) / 4, b0 = rq + (i >> 2), pr = (PP[b0] * (1 - fx) + PP[b0 + 1] * fx) * (1 - fy) + (PP[b0 + qw] * (1 - fx) + PP[b0 + qw + 1] * fx) * fy, q = (QP[b0] * (1 - fx) + QP[b0 + 1] * fx) * (1 - fy) + (QP[b0 + qw] * (1 - fx) + QP[b0 + qw + 1] * fx) * fy;
      // shoots
      const gi = Math.floor(mx / S.g) + 1, gj = Math.floor(my / S.g) + 1, Gx = G.cx, Gy = G.cy, GR = G.R, nx = G.nx;
      let best = -1e9, bt = 0, btn = 0, bleaf = 0; const curl = c ? c.curl * S.curl : .3;
      for (let dj = -1; dj <= 1; dj++) { const jj = gj + dj; if (jj < 0 || jj >= G.ny) continue;
        for (let di = -1; di <= 1; di++) { const ii = gi + di; if (ii < 0 || ii >= nx) continue; const k = jj * nx + ii;
          const dx = mx - Gx[k], dy = my - Gy[k], r2 = dx * dx + dy * dy, Rk = GR[k]; if (r2 >= Rk * Rk) continue;
          const r = Math.sqrt(r2), tr = r / Rk, kk = G.k[k];
          const u = (Math.atan2(dy, dx) - G.rot[k] - curl * tr) * kk / TAU, jn = Math.round(u), du = (u - jn) * TAU / kk;
          // each leaf its own length
          const lfl = LL[(k * 7 + jn * 13 + si * 61) & 255];
          if (tr > lfl) continue;
          const tl = tr / lfl, perp = r * (du < 0 ? -du : du), hw = Rk * S.hw * Math.sqrt(1 - tl) + Rk * .02;
          let h;
          if (tr < .16) h = S.top * (1.05 - tr);
          else if (perp < hw) { const e = perp / hw; h = S.top * (1 - .9 * tl * tl) + .12 * S.top * (1 - e * e); }
          else continue;
          h += G.ho[k];
          if (h > best) { best = h; bt = tl; btn = G.tn[k]; bleaf = perp / hw; }
        } }
      const flat = base * (1 - .45 * pr);
      let h, cr0, cg0, cb0;
      const tone = c ? c.tone : .5, dry = c ? c.dry : 0;
      if (best > -1e8) {
        h = flat + best * (1 - .6 * pr) * (1 - .3 * q);
        const P = PAL[si], P0 = P[0], P1 = P[1], P2 = P[2], t = bt;
        // deep inside the shoot -> mid -> tip, every shoot its own shade, every cushion its own tone
        const a = ss(.05, .55, t), b = ss(.5, 1, t) * (.55 + .45 * btn), k = (.82 + .3 * btn) * (.78 + .44 * tone), yl = (tone - .5) * .55;
        cr0 = (P0[0] + (P1[0] - P0[0]) * a + (P2[0] - P1[0]) * b) * k * (1 + yl);
        cg0 = (P0[1] + (P1[1] - P0[1]) * a + (P2[1] - P1[1]) * b) * k;
        cb0 = (P0[2] + (P1[2] - P0[2]) * a + (P2[2] - P1[2]) * b) * k * (1 - yl * .6);
        // dry, browning cushions
        if (dry) { const br = dry * (.5 + .5 * NB[rq + (i >> 2)]) * .7; cr0 += (106 - cr0) * br; cg0 += (88 - cg0) * br; cb0 += (48 - cb0) * br; }
        tipA[p] = 255 * ss(.55, 1, t) * (1 - bleaf * .5);
      } else {
        h = flat - 1.4 * S.top; const v = .8 + .4 * hs(i, j, 41);
        cr0 = GAP[0] * v; cg0 = GAP[1] * v; cb0 = GAP[2] * v;
      }
      // the pressed bed under the letter: flattened, yellowed and darker (light-starved)
      if (pr > 0) { const lum = (cr0 + cg0 + cb0) / 3, dk = 1 - .22 * pr; cr0 = (cr0 + (lum * 1.15 - cr0) * .35 * pr) * dk; cg0 = (cg0 + (lum * 1.02 - cg0) * .3 * pr) * dk; cb0 = (cb0 + (lum * .55 - cb0) * .4 * pr) * dk; }
      // the litter, set into the bed: a plate on the smoothed moss, shoots poke through its edges
      const la = LCd[4 * p + 3];
      if (la > 5) { const k2 = la / 255, lh2 = smp4(HCb, i, j) * (1 - .45 * pr) + S.top * (.3 + .9 * ss(.3, .9, LAB[p])) + LHd[4 * p] / 255 * 2.2;
        if (lh2 > h) { const gn = .9 + .2 * hs(i, j, 97) + .08 * NB[b0]; h += (lh2 - h) * k2 + .06 * (gn - 1); cr0 += (LCd[4 * p] * gn - cr0) * k2; cg0 += (LCd[4 * p + 1] * gn - cg0) * k2; cb0 += (LCd[4 * p + 2] * gn - cb0) * k2; tipA[p] *= 1 - k2; wet[p] = 255 * k2; } }
      hgt[p] = h; alb[3 * p] = cr0; alb[3 * p + 1] = cg0; alb[3 * p + 2] = cb0;
    } }
    // ---- occlusion: small (between shoots) and large (cushion crevices) ----
    const bS = boxBlur(hgt, Math.max(2, Math.round(1.4 * mm))), bL = blur4(hgt, 9);

    // ---- light: upper left, dappled; moss glows where lit (translucent leaves) ----
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d"), img = x.createImageData(cw, ch), d = img.data;
    const Lx = -.5, Ly = -.6, Lz = .62, Ln = Math.hypot(Lx, Ly, Lz), lx = Lx / Ln, ly = Ly / Ln, lz = Lz / Ln, hx = lx, hy = ly, hz = lz + 1, hn = Math.hypot(hx, hy, hz);
    const sdx = lx / Math.hypot(lx, ly), sdy = ly / Math.hypot(lx, ly), slope = lz / Math.hypot(lx, ly), STEP = [.6, 1.4, 2.6, 4.2, 6.5, 10].map(v => v * mm);
    const mtw = (cw >> 2) + 1, FL = new Float32Array(mtw * ((ch >> 2) + 2)); for (let b = 0; b < FL.length; b++) { const X = (b % mtw) * 4 / s, Y = Math.floor(b / mtw) * 4 / s; FL[b] = fleckAt(X / mmC, Y / mmC) * (1 - QP[Math.floor(b / mtw) * qw + (b % mtw)]); }
    // the shadow march toward the light as fixed index offsets (it only looks up and left, so never past the end)
    const SO = STEP.map(t => Math.round(sdy * t) * cw + Math.round(sdx * t)), SD = STEP.map(t => t / mm * slope), SX = Math.ceil(-sdx * STEP[STEP.length - 1]) + 1;
    const FLS = FL;
    for (let j = 0, p = 0; j < ch; j++) for (let i = 0; i < cw; i++, p++) {
      const X = i / s, Y = j / s, fx = (i & 3) / 4, fy = (j & 3) / 4, b0 = (j >> 2) * qw + (i >> 2), q = (QP[b0] * (1 - fx) + QP[b0 + 1] * fx) * (1 - fy) + (QP[b0 + qw] * (1 - fx) + QP[b0 + qw + 1] * fx) * fy, relief = 1 - .3 * q, h = hgt[p];
      const gx = (hgt[i < cw - 1 ? p + 1 : p] - hgt[i > 0 ? p - 1 : p]) * .5 * relief, gy = (hgt[j < ch - 1 ? p + cw : p] - hgt[j > 0 ? p - cw : p]) * .5 * relief;   // mm per canvas px
      const sx = gx * mm, sy = gy * mm, nl = Math.hypot(sx, sy, 1), nx = -sx / nl, ny = -sy / nl, nz = 1 / nl, dif = Math.max(0, nx * lx + ny * ly + nz * lz);
      // shadow: march toward the light (heights in mm, steps in canvas px)
      let sh = 0; if (i >= SX) for (let n = 0; n < SO.length; n++) { const e = hgt[Math.max(0, p + SO[n])] - h - SD[n]; if (e > sh) sh = e; } else for (let n = 0; n < SO.length; n++) { const e = hgt[Math.max(0, j + Math.round(sdy * STEP[n])) * cw + Math.max(0, i + Math.round(sdx * STEP[n]))] - h - SD[n]; if (e > sh) sh = e; }
      sh = cl(sh / .7);
      const f0 = (j >> 2) * mtw + (i >> 2), fl = (FLS[f0] * (1 - fx) + FLS[f0 + 1] * fx) * (1 - fy) + (FLS[f0 + mtw] * (1 - fx) + FLS[f0 + mtw + 1] * fx) * fy, sun = (.2 + .8 * fl) * (1 - sh * .85);
      const aoS = cl(1 - (bS[p] - h) / 1.6 * .55), aoL = cl(1 - (smp4(bL, i, j) - h) / 7 * .6);
      const amb = .44 * aoS * aoL + .06, dir = 1.05 * dif / lz * sun * (.45 + .55 * aoS);
      let L = amb + dir;
      let r = alb[3 * p], g = alb[3 * p + 1], b = alb[3 * p + 2];
      // translucence: lit tips glow yellow-green
      const tp = tipA[p] / 255, glow = tp * sun * .35;
      // shade is cool and green-blue, the flecks warm
      const warm = .9 + .14 * fl * (1 - sh);
      let R0 = r * L * warm + glow * 70, G0 = g * L + glow * 60, B0 = b * L * (1.06 - .1 * fl) + glow * 8;
      // wet sheen on leaves and litter (dew)
      const wk = .06 * tp + .22 * wet[p] / 255; if (wk > .01) { const sp = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hn), 30) * sun * wk * 255; R0 += sp; G0 += sp; B0 += sp * .95; }
      // behind the text: darker and calmer
      const qd = 1 - .42 * q;
      const vg = 1.04 - .16 * Math.pow(Math.max(Math.abs(X / W - .5) * 2, Math.abs(Y / H - .5) * 2), 4);
      const o = 4 * p; d[o] = R0 * qd * vg; d[o + 1] = G0 * qd * vg; d[o + 2] = B0 * qd * vg; d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const fleckPx = (X, Y) => FLS[Math.min(FLS.length - 1, (Math.max(0, Math.round(Y * s)) >> 2) * mtw + (Math.max(0, Math.min(cw - 1, Math.round(X * s))) >> 2))] || 0;

    // ---- ferns: 2D, in mm, lying over the moss with soft shadows ----
    const FC = document.createElement("canvas"); FC.width = cw; FC.height = ch; const fg = FC.getContext("2d"); fg.scale(mm, mm);
    x.save(); x.scale(mm, mm);
    const FR = rng(2203);
    // a frond: a curved rachis, alternate pinnae (lanceolate envelope), each pinna cut into rounded pinnules
    const frondGeo = (x0, y0, ang, len, bend, sc, seed) => {
      const Rf = rng(seed), rach = [];
      { let a = ang, X = x0, Y = y0; const n = 80; for (let m = 0; m <= n; m++) { const t = m / n; rach.push([X, Y, a, t]); a += bend / n * (1 + .8 * t) + (Rf() - .5) * .01; X += Math.cos(a) * len / n; Y += Math.sin(a) * len / n; } }
      const at2 = t => rach[Math.min(80, Math.round(t * 80))];
      // pinnae: alternate, not opposite; each its own length, angle and curve; a few dying, a few nibbled
      const pin = [];
      const np = Math.round(15 + 5 * Rf());
      for (let m = 0; m < np; m++) for (const sd of [1, -1]) {
        const t = .06 + .92 * (m + (sd > 0 ? 0 : .45) + (Rf() - .5) * .2) / np; if (t > .985) continue;
        const env = Math.sin(Math.PI * Math.min(1, (t + .12) / 1.16)) ** .75 * (1 - .3 * t * t) + .04, plen = len * .2 * sc * env * (.85 + .3 * Rf());
        if (plen < 2.5) continue;
        const [X, Y, a] = at2(t), pa = a + sd * (1.2 - .5 * t + (Rf() - .5) * .34), pcurve = sd * (.05 + .35 * Rf()) * (Rf() < .7 ? 1 : -.6);
        pin.push({ X, Y, pa, plen, pcurve, sd, t, w: plen * (.24 + .05 * Rf()), dead: Rf() < .14 ? .4 + .6 * Rf() : 0, nib: Rf() < .15, lift: .3 + .7 * Math.sin(Math.PI * Math.min(1, t * 1.2)) });
      }
      return { rach, pin };
    };
    const frond = (geo) => { const { rach, pin } = geo;
      // the outline of one pinna, in mm, as a polygon (lobed edge = pinnules)
      const pinPath = (P, g, ox, oy) => { const ca = Math.cos(P.pa), sa = Math.sin(P.pa), nlob = Math.max(4, Math.round(P.plen / (P.w * .55)));
        const pt = (u, v) => { const cv2 = P.pcurve * u * u / P.plen; return [P.X + ox + ca * u - sa * (v + cv2), P.Y + oy + sa * u + ca * (v + cv2)]; };
        const half = (u, side) => { const t = u / P.plen, env = P.w * .5 * Math.sin(Math.PI * Math.min(1, t * .98 + .02)) ** .6 * (1 - .5 * t);
          const ph = (t * nlob + (side > 0 ? 0 : .45)) % 1, lob = ph < .78 ? Math.sin(ph / .78 * Math.PI * .5) : Math.cos((ph - .78) / .22 * Math.PI * .5), cut = .3 + .7 * lob ** .7;
          return env * (P.nib && t > .55 && side > 0 ? .4 : 1) * cut; };
        g.beginPath(); let q0 = pt(0, 0); g.moveTo(...q0);
        const n = 6 * nlob; for (let k = 1; k <= n; k++) { const u = k / n * P.plen; g.lineTo(...pt(u, half(u, 1))); }
        for (let k = n; k >= 0; k--) { const u = k / n * P.plen; g.lineTo(...pt(u, -half(u, -1))); }
        g.closePath(); return { pt, nlob, half }; };
      // shadows: stacked offset fills, wider and fainter = softer (no canvas blur). Height above the moss grows mid-frond
      for (const [k, al] of [[1.25, .07], [1.1, .08], [1, .1], [.85, .1]]) { x.fillStyle = `rgba(4,8,2,${al})`;
        for (const P of pin) { const hgt2 = (6 + 14 * P.lift) * k, fl = .35 + .65 * fleckPx(P.X * mmC, P.Y * mmC); x.globalAlpha = .5 + .5 * fl; pinPath(P, x, hgt2 * .8, hgt2); x.fill(); } }
      x.globalAlpha = 1;
      // rachis shadow
      x.strokeStyle = "rgba(4,8,2,.3)"; x.lineCap = "round"; for (let m = 1; m < rach.length; m++) { const lf = 6 + 14 * Math.sin(Math.PI * rach[m][3]); x.lineWidth = 2.2 * (1 - .8 * rach[m][3]) + .8; x.beginPath(); x.moveTo(rach[m - 1][0] + lf * .8, rach[m - 1][1] + lf); x.lineTo(rach[m][0] + lf * .8, rach[m][1] + lf); x.stroke(); }
      // pinnae, back to front: lower ones first so the rachis side overlaps
      for (const P of pin) {
        const fl = .5, lit = 1, aside = Math.cos(P.pa) * -.5 + Math.sin(P.pa) * -.6;
        fg.save(); fg.globalCompositeOperation = "source-atop"; fg.fillStyle = "rgba(0,6,0,.28)"; pinPath(P, fg, 1.1, 1.4); fg.fill(); fg.fillStyle = "rgba(0,6,0,.16)"; pinPath(P, fg, 2.2, 2.8); fg.fill(); fg.restore();
        const { pt, nlob, half } = pinPath(P, fg, 0, 0);
        const e = pt(P.plen, 0), gr = fg.createLinearGradient(P.X, P.Y, e[0], e[1]);
        const C0 = [34, 58, 18], C1 = [62, 96, 30], C2 = [92, 124, 44], f = (cA, k) => cA.map(v => Math.round(v * k));
        const dk = P.dead;
        const mixd = (cA, k) => cA.map((v, n) => v + ([120, 92, 46][n] - v) * k);
        gr.addColorStop(0, `rgb(${f(mixd(C0, dk * .5), lit)})`); gr.addColorStop(.4, `rgb(${f(mixd(C1, dk * .7), lit)})`); gr.addColorStop(1, `rgb(${f(mixd(C2, dk), lit * (1 + .1 * aside))})`);
        fg.fillStyle = gr; fg.fill();
        fg.save(); fg.clip();
        // each pinnule: its own vein, lit side (pinnae are slightly tented along the costa)
        fg.lineCap = "round";
        for (let k = 0; k < nlob; k++) { const u = (k + .5) / nlob * P.plen; for (const sd of [1, -1]) {
          const hw = half(u, sd), a = pt(u, 0), b = pt(u + hw * .55, sd * hw * .9);
          fg.strokeStyle = `rgba(150,180,90,${.22 * lit})`; fg.lineWidth = Math.max(.25, P.w * .035); fg.beginPath(); fg.moveTo(...a); fg.lineTo(...b); fg.stroke();
          // the gap between pinnules: a darker line where lobes meet
          const g0 = pt((k + 1) / nlob * P.plen, 0), g1 = pt((k + 1) / nlob * P.plen + hw * .3, sd * hw * .75);
          fg.strokeStyle = "rgba(10,24,4,.28)"; fg.lineWidth = Math.max(.2, P.w * .03); fg.beginPath(); fg.moveTo(...g0); fg.lineTo(...g1); fg.stroke(); } }
        // the tent: one half of the pinna faces the light
        const lside = (-Math.sin(P.pa)) * lx + Math.cos(P.pa) * ly > 0 ? 1 : -1;
        fg.beginPath(); fg.moveTo(...pt(-1, 0)); fg.lineTo(...pt(P.plen + 1, 0)); fg.lineTo(...pt(P.plen + 1, -lside * P.w)); fg.lineTo(...pt(-1, -lside * P.w)); fg.closePath();
        fg.fillStyle = `rgba(0,10,0,${.12 + .06 * (1 - fl)})`; fg.fill();
        // brown edges on the old ones, blotches
        if (dk > .3) { fg.lineJoin = "round"; pinPath(P, fg, 0, 0); fg.strokeStyle = `rgba(112,80,36,${.6 * dk})`; fg.lineWidth = P.w * .25; fg.stroke(); }
        for (let k = 0; k < 3; k++) { const q2 = pt(P.plen * (.2 + .7 * FR()), (FR() - .5) * P.w * .5), rr = P.w * (.3 + .4 * FR()), gg = fg.createRadialGradient(q2[0], q2[1], 0, q2[0], q2[1], rr);
          gg.addColorStop(0, FR() < .5 ? "rgba(170,190,90,.12)" : "rgba(10,20,4,.16)"); gg.addColorStop(1, "rgba(0,0,0,0)"); fg.fillStyle = gg; fg.fillRect(q2[0] - rr, q2[1] - rr, rr * 2, rr * 2); }
        fg.restore();
        // the costa (pinna midrib)
        fg.beginPath(); for (let k = 0; k <= 10; k++) { const q2 = pt(k / 10 * P.plen * .95, 0); k ? fg.lineTo(...q2) : fg.moveTo(...q2); }
        fg.strokeStyle = `rgba(150,170,96,${.28 * lit})`; fg.lineWidth = Math.max(.3, P.w * .05); fg.stroke();
        pinPath(P, fg, 0, 0); fg.strokeStyle = "rgba(14,26,6,.35)"; fg.lineWidth = .3; fg.stroke();
      }
      // the rachis on top: one tapered body (green-brown, darker on the shade side), a pale groove line, brown scales at the base
      { const side = m => { const [X, Y, a, t] = rach[m], wd = (2.4 * (1 - .82 * t) + .45) / 2; return [X - Math.sin(a) * wd, Y + Math.cos(a) * wd, X + Math.sin(a) * wd, Y - Math.cos(a) * wd]; };
        fg.beginPath(); for (let m = 0; m < rach.length; m++) { const q = side(m); m ? fg.lineTo(q[0], q[1]) : fg.moveTo(q[0], q[1]); } for (let m = rach.length - 1; m >= 0; m--) { const q = side(m); fg.lineTo(q[2], q[3]); } fg.closePath();
        const r0 = rach[0], r1 = rach[rach.length - 1], gr = fg.createLinearGradient(r0[0], r0[1], r1[0], r1[1]); gr.addColorStop(0, "rgb(104,88,44)"); gr.addColorStop(.35, "rgb(86,100,42)"); gr.addColorStop(1, "rgb(92,118,48)");
        fg.fillStyle = gr; fg.fill(); fg.strokeStyle = "rgba(12,20,4,.4)"; fg.lineWidth = .25; fg.stroke();
        fg.beginPath(); rach.forEach(([X, Y, a, t], m) => { const o = (2.4 * (1 - .82 * t) + .45) * .18; m ? fg.lineTo(X + Math.sin(a) * o, Y - Math.cos(a) * o) : fg.moveTo(X + Math.sin(a) * o, Y - Math.cos(a) * o); });
        fg.strokeStyle = "rgba(196,204,140,.35)"; fg.lineWidth = .35; fg.stroke();
        for (let m = 1; m < rach.length * .25; m++) if (FR() < .45) { const [X, Y, a, t] = rach[m], wd = 2.4 * (1 - .82 * t) + .45; fg.fillStyle = `rgba(${120 + 30 * FR() | 0},78,36,.75)`; fg.beginPath(); fg.ellipse(X + (FR() - .5) * wd, Y + (FR() - .5) * wd, wd * .45, wd * .2, a + .5 + FR(), 0, TAU); fg.fill(); } }
    };
    // where the fronds come from (mm): off the card's edges, into the free ground. Each placement is searched: the
    // frond whose pinnae land least on the text and labels (and most on the card) wins
    const mkB = (mk.bottom - cr.top) / mmC;
    const avoid = [txt, ...labs.map(l => [l[0] / mmC - 6, l[1] / mmC - 6, l[2] / mmC + 6, l[3] / mmC + 6])];
    const place = (seed, gen) => { const PR2 = rng(seed); let best = null, bs = -1e9;
      for (let n = 0; n < 40; n++) { const [x0, y0, a, len, bend, sc] = gen(PR2), g = frondGeo(x0, y0, a, len, bend, sc, seed + n * 17); let sc2 = 0;
        const test = (X, Y) => { for (const b of avoid) if (X > b[0] && X < b[2] && Y > b[1] && Y < b[3]) { sc2 -= 10; return; } if (X > 0 && X < Wm && Y > 0 && Y < Hm) sc2 += .2; };
        g.rach.forEach(q => test(q[0], q[1])); g.pin.forEach(P => { for (const f of [.5, 1.05]) test(P.X + Math.cos(P.pa) * P.plen * f, P.Y + Math.sin(P.pa) * P.plen * f); });
        if (sc2 > bs) { bs = sc2; best = g; } }
      return best; };
    const fr = [];
    if (long) {
      fr.push(place(31, r => [-15 - 10 * r(), Hm * (.75 + .3 * r()), -.3 - .7 * r(), 200 + 70 * r(), (r() - .3) * .9, 1]));          // bottom-left, under the letter
      fr.push(place(47, r => [Wm + 10 + 10 * r(), Hm * (.84 + .2 * r()), Math.PI - .2 + .4 * r(), 150 + 80 * r(), (r() - .5) * .5, .7])); // in from the bottom right, under the text
      fr.push(place(59, r => [txt[0] - 40 + 40 * r(), -15 - 10 * r(), 1.2 + 1.2 * r(), 110 + 50 * r(), (r() - .5) * .8, .7]));          // short, from the top
    } else {
      fr.push(place(31, r => [Wm + 10 + 10 * r(), mkB - 50 + 40 * r(), Math.PI - .6 + .5 * r(), 160 + 60 * r(), (r() - .5) * .6, .8])); // from the right, under the letter
      fr.push(place(47, r => [Wm * (.5 + .5 * r()), -15 - 10 * r(), 1.9 + .9 * r(), 130 + 50 * r(), (r() - .5) * .7, .75]));          // from the top, along the margin
      fr.push(place(59, r => [-15 - 10 * r(), mkB - 30 + 60 * r(), -.5 + .5 * r(), 110 + 40 * r(), (r() - .5) * .6, .7]));             // a short one from the left
    }
    fr.forEach(frond);
    x.restore();
    // the fronds take the same dappled light as the moss, pixel by pixel; leaf texture; lit blades glow (translucent)
    { const fd = fg.getImageData(0, 0, cw, ch), D = fd.data;
      for (let j = 0, p = 0; j < ch; j++) for (let i = 0; i < cw; i++, p++) { const o = 4 * p; if (!D[o + 3]) continue;
        const fx = (i & 3) / 4, fy = (j & 3) / 4, f0 = (j >> 2) * mtw + (i >> 2), fl = (FLS[f0] * (1 - fx) + FLS[f0 + 1] * fx) * (1 - fy) + (FLS[f0 + mtw] * (1 - fx) + FLS[f0 + mtw + 1] * fx) * fy;
        const tx = 1 + .07 * (hs(i, j, 91) - .5) + .08 * vn(i / mm * .9, j / mm * .9, 93), k = (.66 + .62 * fl) * tx;
        D[o] = D[o] * k + 14 * fl; D[o + 1] = D[o + 1] * k + 22 * fl; D[o + 2] = D[o + 2] * k; }
      fg.putImageData(fd, 0, 0); x.drawImage(FC, 0, 0); }

    // ---- dew: a few drops on lit moss tips and on the fern, specular upper left, caustic lower right ----
    { const DR = rng(4409); x.save(); x.scale(s, s);
      const nd = Math.round(W * H / 700);
      for (let n = 0, made = 0; n < nd * 6 && made < nd; n++) { const X = DR() * W, Y = DR() * H, q = quiet(X, Y); if (q > .1 || vn(X / mmC / 25, Y / mmC / 25, 811) < -.1) continue;
        const p = Math.round(Y * s) * cw + Math.round(X * s); if (tipA[p] < 150 && DR() > .1) continue; made++;
        const r = (.5 + 1.1 * DR() ** 2.5) * mmC, fl = fleckPx(X, Y);
        // body: a little darker, a thin dark rim lower right, the bright caustic opposite the highlight
        x.fillStyle = `rgba(10,20,6,${.25})`; x.beginPath(); x.arc(X + r * .25, Y + r * .3, r, 0, TAU); x.fill();
        const gB = x.createRadialGradient(X + r * .3, Y + r * .35, 0, X, Y, r); gB.addColorStop(0, `rgba(210,230,170,${.35 + .4 * fl})`); gB.addColorStop(.6, "rgba(120,150,80,.15)"); gB.addColorStop(1, "rgba(20,30,10,.35)");
        x.fillStyle = gB; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill();
        x.fillStyle = `rgba(255,253,240,${.7 + .3 * fl})`; x.beginPath(); x.arc(X - r * .35, Y - r * .4, Math.max(.4, r * .3), 0, TAU); x.fill();
        if (fl > .3) { const gS = x.createRadialGradient(X - r * .35, Y - r * .4, 0, X - r * .35, Y - r * .4, r * 1.6); gS.addColorStop(0, `rgba(255,250,225,${.35 * fl})`); gS.addColorStop(1, "rgba(255,250,225,0)"); x.fillStyle = gS; x.fillRect(X - r * 2, Y - r * 2, r * 4, r * 4); } }
      x.restore(); }

    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g5", document.currentScript, draw) : draw;   // drawn once near the screen, then cached (GCACHE)
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
