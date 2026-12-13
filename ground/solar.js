/* ---------- GROUND 9: cracked solar panel (Dec 13, preview) ----------
   ?ground=9. The letter lies on a dead polycrystalline solar panel, seen from straight above at the letter's scale
   (sheet = 175 mm, 1 mm = `mm` canvas px; a cell is 156 mm, about the letter's width):
   - cells: blue poly-silicon, each grown as crystal grains (a voronoi of 3-16 mm flakes, every grain its own blue and
     its own glint), three silver busbars down each cell and fine fingers across it every 2 mm; 2.5 mm of white backsheet
     between cells with the tabbing ribbons crossing it; chamfer-free square cells;
   - age: snail trails (dark brown lines along the cells' micro-cracks) in a few cells, EVA browning toward some cells'
     middles, dust settled toward the panel's low (bottom) edge with rain streaks running down it;
   - the aluminium frame along the top edge (anodised, brushed, a lip into the glass);
   - the glass: a soft sky reflection, and one impact: the tempered pane shattered into small dice round it, radial
     cracks running out further, a crushed white spot where it was hit; each die tilted a hair so it catches the light
     on its own.
   Canvas only (no svg, no canvas filter: CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 9) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-9");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const TAU = Math.PI * 2;
  const vor = (x, y, cs, c, o) => {
    const gx = Math.floor(x / cs), gy = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, ax = 0, ay = 0, bx = 0, by = 0, id = 0, ci = 0, cj = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = gx + i, cy = gy + j, px = (cx + .1 + .8 * hs(cx, cy, c)) * cs, py = (cy + .1 + .8 * hs(cx, cy, c + 7)) * cs, d = (px - x) ** 2 + (py - y) ** 2;
      if (d < d1) { d2 = d1; bx = ax; by = ay; d1 = d; ax = px; ay = py; id = hs(cx, cy, c + 3); ci = cx; cj = cy; } else if (d < d2) { d2 = d; bx = px; by = py; } }
    o.e = (d2 - d1) / (2 * (Math.hypot(bx - ax, by - ay) || 1)); o.id = id; o.ci = ci; o.cj = cj;
  };

  const pass = (P) => {
    const { cw, ch, mm, D, quiet, Wm, Hm, CELL, GAP, ox, oy, FR, IMP, IR, trails, brown } = P, g = {}, dg = {};
    for (let j = 0; j < ch; j++) {
      const ym = j / mm;
      for (let i = 0; i < cw; i++) {
        const xm = i / mm, o = (j * cw + i) * 4;
        let r, gg, b;
        // the glass first: sky reflection (pale, cool, brighter upper left), dust toward the low edge
        const refl = .03 + .08 * ss(1.1, 0, (xm / Wm) * .6 + (ym / Hm) * .9) + .03 * fbm(xm / 300, ym / 300, 2, 9);
        const dust = cl(ss(.45, 1, ym / Hm) * .55 + .22 * fbm(xm / 60, ym / 40, 3, 11) + .12 * ss(.3, .9, vn(xm / 3, ym / 40, 13) * .5 + .5) * ss(.3, 1, ym / Hm) - .08);
        if (ym < FR) {
          // the frame: anodised aluminium, brushed along its length, a lip stepping down into the glass
          const t = ym / FR, lip = ss(.86, .97, t), brushed = .9 + .07 * vn(xm / 40, ym * 6, 15) + .04 * (hs(Math.floor(xm * 4), j, 16) - .5);
          let L = (172 + 30 * (1 - t) - 55 * lip) * brushed;
          if (t > .97) L = 60;
          r = L * .97; gg = L * .98; b = L;
        } else {
          const u = xm - ox, v = ym - oy, ci = Math.floor(u / (CELL + GAP)), cj = Math.floor(v / (CELL + GAP)), cu = u - ci * (CELL + GAP), cv = v - cj * (CELL + GAP);
          if (cu > CELL || cv > CELL) {
            // the backsheet between cells: off-white, a little yellowed; the tabbing ribbons cross it along the busbars
            r = 196; gg = 192; b = 178;
            for (const f of [1 / 6, 1 / 2, 5 / 6]) if (Math.abs(cu - CELL * f) < 1.2 && cv <= CELL) { r = 170; gg = 172; b = 176; }
            if (cv > CELL && cu <= CELL) for (const f of [1 / 6, 1 / 2, 5 / 6]) if (Math.abs(cu - CELL * f) < 1.2) { r = 170; gg = 172; b = 176; }
          } else {
            // poly-silicon: crystal grains, every one its own blue and its own glint
            // grains grow upward from the bottom of the ingot: stretched, warped, 4-25 mm, every one its own blue
            const wu = u + 4 * vn(u / 23, v / 23, 71) + 1.5 * vn(u / 6, v / 6, 72), wv = v + 4 * vn(u / 23 + 9, v / 23, 73) + 1.5 * vn(u / 6 + 9, v / 6, 74);
            vor((wu + ci * 31.7) * .72, wv + cj * 17.3, 10, 21, g);
            const gid = g.id, gl = hs(g.ci, g.cj, 23), hue = hs(g.ci, g.cj, 24), e = g.e / .72;
            let L = .8 + .26 * gid + .035 * vn(u / 1.2, v / 1.2, 25);
            r = (18 + 10 * hue) * L; gg = (46 + 16 * (1 - hue)) * L; b = (100 + 14 * hue) * L;
            // twin boundaries: some grains are striped with fine parallel lines at their own angle
            if (hs(g.ci, g.cj, 26) < .4) { const th = hs(g.ci, g.cj, 27) * Math.PI, per = .5 + 1.3 * hs(g.ci, g.cj, 28),
              st = Math.sin(((u * Math.cos(th) + v * Math.sin(th)) / per) * TAU + 8 * vn(u / 9, v / 9, 29));
              const k = ss(.55, 1, st) * (.08 + .1 * hs(g.ci, g.cj, 30)); r *= 1 + k; gg *= 1 + k * 1.2; b *= 1 + k * 1.3; }
            const glint = ss(.88, .99, gl) * ss(.3, 1.5, e) * .4;     // a few grains catch the light
            r += 45 * glint; gg += 70 * glint; b += 110 * glint;
            if (e < .14) { const k = ss(.14, .02, e) * .14; r *= 1 - k; gg *= 1 - k; b *= 1 - k * .8; }   // the grain boundaries, soft
            // EVA browning: some cells go tea-coloured in the middle
            const bw = brown[(ci & 63) * 64 + (cj & 63)];
            if (bw > 0) { const d = Math.hypot(cu - CELL / 2, cv - CELL / 2) / (CELL * .5), k = bw * ss(1, .2, d); r += 40 * k; gg += 18 * k; b -= 30 * k; }
            // fingers: fine silver lines across, every 2 mm
            const fy = (cv % 2.05) - 1.025, fw = Math.abs(fy);
            if (fw < .12 + .5 / mm) { const k = ss(.12 + .5 / mm, .05, fw) * .32; r += (150 - r) * k; gg += (155 - gg) * k; b += (160 - b) * k; }
            // busbars
            for (const f of [1 / 6, 1 / 2, 5 / 6]) { const d = Math.abs(cu - CELL * f);
              if (d < .8) { const k = ss(.8, .55, d), sheen = .85 + .2 * vn(cu, cv / 9, 27); r += (160 * sheen - r) * k; gg += (164 * sheen - gg) * k; b += (170 * sheen - b) * k; } }
            // snail trails: dark brown lines along micro-cracks
            const tr = trails[(ci & 63) * 64 + (cj & 63)];
            if (tr) for (const sgm of tr) { const ax = sgm[0], ay = sgm[1], bx = sgm[2], by = sgm[3], vx = bx - ax, vy = by - ay, t2 = cl(((cu - ax) * vx + (cv - ay) * vy) / (vx * vx + vy * vy)), d = Math.hypot(cu - ax - t2 * vx, cv - ay - t2 * vy);
              if (d < 1.3) { const k = ss(1.3, .25, d) * .85; r += (52 - r) * k; gg += (36 - gg) * k; b += (26 - b) * k; } }
          }
          // the glass over it: sky reflection, then dust
          r += (215 - r) * refl; gg += (226 - gg) * refl; b += (240 - b) * refl;
          // the impact: dice of tempered glass round it, radial cracks further out, a crushed spot at the middle
          const dx = xm - IMP[0], dy = ym - IMP[1], dI = Math.hypot(dx, dy);
          if (dI < IR * 1.9) {
            const a = Math.atan2(dy, dx);
            let crack = 0, tilt = 0;
            if (dI < IR) { vor(xm * 1 + 3 * vn(xm / 9, ym / 9, 31), ym + 3 * vn(xm / 9 + 4, ym / 9, 33), 3.2 + 4 * dI / IR, 41, dg);
              crack = ss(.32, .08, dg.e) * ss(IR, IR * .7, dI); tilt = (dg.id - .5) * ss(IR, IR * .5, dI); }
            // radial cracks: straight-ish, a few run far past the dice
            for (const rc of P.rad) { let da = a - rc.a; da = Math.atan2(Math.sin(da), Math.cos(da)); const w = Math.abs(da) * dI;
              if (dI < rc.L && w < .5 + .4 * vn(dI / 4, rc.a * 9, 35)) crack = Math.max(crack, ss(.9, .15, w) * ss(rc.L, rc.L * .7, dI)); }
            const lit = ss(-.2, .6, -(Math.cos(a) * .6 + Math.sin(a) * .8)) * .6 + .4;
            r += tilt * 70; gg += tilt * 75; b += tilt * 80;
            if (crack > 0) { const c2 = 150 + 105 * lit; r += (c2 - r) * crack * .8; gg += (c2 - gg) * crack * .8; b += (c2 + 5 - b) * crack * .8; }
            if (dI < 7) { const k = ss(7, 2, dI + 1.5 * vn(a * 3, dI, 37)); r += (232 - r) * k; gg += (234 - gg) * k; b += (236 - b) * k; }
          }
        }
        // dust over everything (it settles on the frame lip too)
        const dk = dust * (ym < FR ? .4 : 1) * (1 - .6 * quiet(xm, ym));
        r += (172 - r) * dk * .7; gg += (160 - gg) * dk * .7; b += (140 - b) * dk * .7;
        if (dk > .2 && hs(i, j, 51) < .02 * dk) { r *= .7; gg *= .7; b *= .7; }
        D[o] = r; D[o + 1] = gg; D[o + 2] = b; D[o + 3] = 255;
      }
    }
  };

  const draw = () => {
    const W = card.clientWidth, H = card.clientHeight; if (W < 50 || H < 50) return;
    const s = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * s), ch = Math.round(H * s), long = W >= H;
    const cr = card.getBoundingClientRect(), mk = card.querySelector(".mark").getBoundingClientRect();
    const mmC = Math.max(.7, mk.width * (4 / 5.2) / 175), mm = mmC * s, Wm = W / mmC, Hm = H / mmC;
    let t0 = 1e9, t1 = -1e9, u0 = 1e9, u1 = -1e9; const rg = document.createRange(), tw = document.createTreeWalker(card.querySelector(".mark + div"), NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (!n.textContent.trim()) continue; rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 2) { t0 = Math.min(t0, q.left - cr.left); t1 = Math.max(t1, q.right - cr.left); u0 = Math.min(u0, q.top - cr.top); u1 = Math.max(u1, q.bottom - cr.top); } }
    const T0 = t0 / mmC, T1 = t1 / mmC, U0 = u0 / mmC, U1 = u1 / mmC;
    const quiet = (xm, ym) => { const dx = Math.max(T0 - 8 - xm, 0, xm - T1 - 8), dy = Math.max(U0 - 8 - ym, 0, ym - U1 - 8); return Math.max(0, 1 - Math.hypot(dx, dy) / 30); };
    const LX = (mk.left - cr.left + mk.width / 2) / mmC, LY = (mk.top - cr.top + mk.height / 2) / mmC;
    const R = rng(9091), CELL = 156, GAP = 2.6, FR = 34;
    // cells laid so a cell sits roughly under the letter
    const ox = LX - CELL * .55 - (CELL + GAP) * Math.ceil(LX / (CELL + GAP)), oy = FR + 14 - (CELL + GAP);
    // the impact: off the text and the letter, in a cell's body
    let IMP = [Wm * .85, Hm * .7];
    const IR = long ? 95 : 70, M0 = (mk.left - cr.left) / mmC, M1 = (mk.right - cr.left) / mmC, N0 = (mk.top - cr.top) / mmC, N1 = (mk.bottom - cr.top) / mmC;
    const labs = [...card.querySelectorAll(".num")].map(e => { const q = e.getBoundingClientRect(); return [(q.left - cr.left) / mmC, (q.right - cr.left) / mmC, (q.top - cr.top) / mmC, (q.bottom - cr.top) / mmC]; });
    for (let n = 0; n < 600; n++) { const x = Wm * (.05 + .9 * R()), y = FR + 30 + (Hm - FR - 50) * R(), pad = n < 400 ? 22 : 6;
      if (quiet(x, y) > 0 || (x > T0 - 30 && x < T1 + 30 && y > U0 - 30 && y < U1 + 30) || (x > M0 && x < M1 && y > N0 && y < N1)
        || labs.some(q => x > q[0] - pad && x < q[1] + pad && y > q[2] - pad && y < q[3] + pad)) continue; IMP = [x, y]; break; }
    const rad = []; for (let k = 0; k < 9; k++) rad.push({ a: k / 9 * TAU + (R() - .5) * .5, L: IR * (.8 + 1.1 * R()) });
    // aged cells: snail trails in a few, browning in others
    const trails = new Array(64 * 64).fill(null), brown = new Float32Array(64 * 64);
    for (let ci = 0; ci < 64; ci++) for (let cj = 0; cj < 64; cj++) {
      const hsh = hs(ci, cj, 61);
      if (hsh < .3) { const segs = []; let x = CELL * (.2 + .6 * hs(ci, cj, 62)), y = CELL * (.2 + .6 * hs(ci, cj, 63)), a = hs(ci, cj, 64) * TAU;
        for (let k = 0; k < 14; k++) { const L = 8 + 16 * hs(ci * 7 + k, cj, 65), nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L; segs.push([x, y, nx, ny]);
          if (hs(ci, cj * 5 + k, 66) < .25) { const b2 = a + (hs(k, ci, 67) < .5 ? 1.2 : -1.2); segs.push([nx, ny, nx + Math.cos(b2) * 14, ny + Math.sin(b2) * 14]); }
          x = Math.max(4, Math.min(CELL - 4, nx)); y = Math.max(4, Math.min(CELL - 4, ny)); a += (hs(ci + k, cj, 68) - .5) * 1.4; }
        trails[ci * 64 + cj] = segs; }
      else if (hsh > .78) brown[ci * 64 + cj] = .4 + .6 * hs(ci, cj, 69);
    }
    // the trail lookups index by cell & 63, so cells left of / above the origin wrap: fine, they're random anyway
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch), D = new Float32Array(cw * ch * 4);
    pass({ cw, ch, mm, D, quiet, Wm, Hm, CELL, GAP, ox, oy, FR, IMP, IR, rad, trails, brown });
    for (let k = 0; k < D.length; k++) img.data[k] = D[k];
    x.putImageData(img, 0, 0);
    x.save(); x.scale(s, s);
    // the frame's shadow on the glass, and a glint along its lip
    { const y = FR * mmC; const gS = x.createLinearGradient(0, y, 0, y + 9 * mmC); gS.addColorStop(0, "rgba(0,0,0,.45)"); gS.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gS; x.fillRect(0, y, W, 9 * mmC);
      x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(0, y - 2.6 * mmC, W, .5 * mmC); }
    // a broad soft reflection across the glass (a window, out of focus)
    { const gR = x.createLinearGradient(W * .1, 0, W * .5, H); gR.addColorStop(0, "rgba(255,255,255,0)"); gR.addColorStop(.45, "rgba(220,235,255,.07)"); gR.addColorStop(.55, "rgba(220,235,255,.07)"); gR.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gR; x.fillRect(0, FR * mmC, W, H); }
    x.restore();
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g9", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
