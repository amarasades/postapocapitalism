/* ---------- GROUND 13: spacecraft hull panel (Dec 13, preview; pairs with ?sky=orbit) ----------
   ?ground=13. The letter lies on the outside of a dead spacecraft, seen from straight above at the letter's scale
   (sheet = 175 mm), in raw sunlight: no air, so the shadows are near black, the only fill is the Earth's blue glow.
   - a white thermal-painted structural rail along one edge: hex cap screws in countersinks with red torque stripes,
     stencils, a micrometeoroid crater with its spall ring;
   - the rest is an MLI blanket (charcoal beta cloth), quilted: stitch lines, tack buttons, puffed squares, fabric folds;
   - a rip in the blanket beside the letter: frayed fibres at its lip, the crinkled gold Kapton layer under it, then the
     aluminised layers on their netting, and at the bottom the aluminium honeycomb of the structure;
   - a yellow EVA handrail on standoffs between the letter and the text, with its long hard shadow;
   - micrometeoroid pinholes through the blanket, each with a fringe of broken fibres.
   Canvas only (no svg, no canvas filter: CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 13) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-13");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const TAU = Math.PI * 2;
  // light toward the sun (upper left), the Earth's glow from the lower right
  const LX = -.55, LY = -.62, LZ = .56, FX = .35, FY = .55, FZ = .76;

  // crinkled foil: folded noise (abs = a sharp crease), warped so it doesn't line up
  const crinkle = (x, y, sc, c) => { const wx = x + 2.2 * sc * vn(x / (9 * sc), y / (9 * sc), c), wy = y + 2.2 * sc * vn(x / (9 * sc), y / (9 * sc), c + 1);
    return -(Math.abs(vn(wx / (5.5 * sc), wy / (4.2 * sc), c + 2)) * 1 + Math.abs(vn(wx / (2.6 * sc), wy / (3.1 * sc), c + 3)) * .35); };

  const field = (P) => {
    const { cw, ch, mm, HT, AL, MT, SH, quiet, STH, rail, tear, hits, crater, bolts, ST, long } = P;
    const Q = 96, QY0 = STH + 12;
    for (let j = 0; j < ch; j++) {
      const ym = j / mm;
      for (let i = 0; i < cw; i++) {
        const xm = i / mm, o = j * cw + i, q = quiet(xm, ym);
        let h = 0, r = 0, g = 0, b = 0, mt = 0;
        if (ym < STH) {
          // the structural rail: white thermal paint, a little yellowed and eroded, over aluminium
          const n1 = fbm(xm / 30, ym / 30, 3, 5), gr = vn(xm / .7, ym / .7, 6) * .5 + vn(xm / .25, ym / .25, 7) * .5;
          r = 208 + 8 * n1 + 6 * gr; g = 205 + 7 * n1 + 6 * gr; b = 192 + 5 * n1 + 5 * gr; h = 0;
          // edge wear: chips to bare aluminium along the rail's outer edge and the seam
          const ew = Math.min(ym, STH - ym);
          if (ew < 2.5 && fbm(xm / 4, ym / 4, 3, 8) > .32 + ew * .12) { r = 176; g = 180; b = 186; h = -.12; }
          // stencils
          const sv = ST ? ST[o] / 255 : 0;
          if (sv > .1) { const wear = ss(.05, .35, fbm(xm / 2.2, ym / 2.2, 3, 9) + .2); const k = sv * (1 - .75 * (1 - wear)); r += (26 - r) * k; g += (26 - g) * k; b += (28 - b) * k; }
          // hex cap screws in countersinks, torque stripes
          for (const B of bolts) { const dx = xm - B[0], dy = ym - B[1], d = Math.hypot(dx, dy); if (d > 12) continue;
            if (d < 6.2) { h = d < 4.6 ? .5 * Math.sqrt(1 - (d / 4.6) ** 2) : -.6 * ss(6.2, 4.8, d); r = 168; g = 168; b = 172; mt = 4;
              // the hex socket
              const a = Math.atan2(dy, dx) - B[2], hx = Math.cos(Math.PI / 6) / Math.cos(((a % (TAU / 6)) + TAU / 6) % (TAU / 6) - Math.PI / 6) * 1.7;
              if (d < hx) { h = -1.2; r = 40; g = 40; b = 42; mt = 0; } }
            // the stripe: lacquer across the head onto the paint
            const ca = Math.cos(B[3]), sa = Math.sin(B[3]), u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
            if (u > -2 && u < 10.5 && Math.abs(v) < 1.15 + .25 * vn(u * 2, B[0], 10)) { const k = ss(10.5, 8.5, u); r += (178 - r) * k; g += (48 - g) * k; b += (30 - b) * k; h += .25 * k; mt = 3; } }
          // the crater: a bowl with a raised lip, the paint spalled off round it, radial cracks
          { const dx = xm - crater[0], dy = ym - crater[1], d = Math.hypot(dx, dy), R0 = crater[2];
            if (d < R0 * 4.5) { const a = Math.atan2(dy, dx), rr = R0 * (1 + .25 * vn(Math.cos(a) * 3, Math.sin(a) * 3, 11));
              const sp = R0 * (2.6 + .9 * vn(Math.cos(a) * 4, Math.sin(a) * 4, 12));
              if (d < sp) { r = 168 - 20 * (d / sp); g = 172 - 20 * (d / sp); b = 178 - 18 * (d / sp); mt = 4; h = -.2; }
              if (d < rr * 1.35) { h = d < rr ? -1.6 * (1 - (d / rr) ** 2) + .1 : .5 * Math.sin(Math.PI * (d - rr) / (.35 * rr)); r = 120 + 50 * (d / rr); g = r; b = r + 6; }
              const ab = Math.floor((a + Math.PI) / TAU * 7), ac = (ab + .5 + .3 * (hs(ab, 0, 13) - .5)) / 7 * TAU - Math.PI, len = R0 * (3 + 3 * hs(ab, 1, 14));
              if (d > rr && d < len && Math.abs(Math.sin(a - ac)) * d < .18 + .05 * vn(d * 3, ab, 15)) { r *= .35; g *= .35; b *= .35; } } }
        } else {
          // the blanket: quilted beta cloth, charcoal, puffed between stitch lines, folded
          const yb = ym - QY0;
          if (yb < 0) {
            // the hem tape where the blanket laps over the rail, with its stitch line
            const tp = ss(0, 1.2, ym - STH); h = 2.2 * tp + .3; r = 92; g = 92; b = 96;
            if (Math.abs(ym - (STH + 6)) < .45 && ((xm + 30) % 4.6) < 3) { r = 150; g = 150; b = 150; h += .25; }
          } else {
            const ox = xm + 4 * vn(ym / 60, 1, 20), oy = yb + 4 * vn(xm / 60, 2, 21);
            const lx = ((ox % Q) + Q) % Q, ly = ((oy % Q) + Q) % Q, d1 = Math.min(lx, Q - lx), d2 = Math.min(ly, Q - ly);
            const puff = Math.sqrt(ss(0, 22, d1)) * Math.sqrt(ss(0, 22, d2));
            const fold = (1 - q * .6) * (.6 * ss(.09, 0, Math.abs(vn(xm / 140 + ym / 260, ym / 60, 22))) - .35 * ss(.06, 0, Math.abs(vn(xm / 90 + 7, ym / 210 - xm / 300, 23))));
            h = 2.6 + 1.5 * puff + .35 * fbm(xm / 16, ym / 16, 3, 24) + fold;
            const n1 = fbm(xm / 45, ym / 45, 3, 25), gr = vn(xm / .8, ym / .8, 26);
            r = 78 + 10 * n1 + 5 * gr; g = 79 + 10 * n1 + 5 * gr; b = 84 + 10 * n1 + 5 * gr;
            // the cloth's weave, only where a pixel can show it
            if (mm > 2.6) { const wv = Math.sin(xm / .55 * Math.PI) * Math.sin(ym / .55 * Math.PI); r += 5 * wv; g += 5 * wv; b += 5 * wv; }
            // stitches along the quilting lines
            const tx = ((ym + 1.3) % 5.2 + 5.2) % 5.2, ty = ((xm + .7) % 5.2 + 5.2) % 5.2;
            if ((d1 < .38 && tx < 3.4) || (d2 < .38 && ty < 3.4)) { r = 150; g = 150; b = 148; h += .2; }
            // tack buttons where the lines cross
            const bd = Math.hypot(d1, d2);
            if (bd < 5.2) { const k = Math.sqrt(1 - (bd / 5.2) ** 2); h = 2.6 + 1.3 * k; r = 158; g = 156; b = 150; if (bd < 1.1) { h -= .6; r = 70; g = 70; b = 72; } }
          }
          // micrometeoroid pinholes: a hole through to the gold, a fringe of broken fibres round it
          for (const H of hits) { const dx = xm - H[0], dy = ym - H[1], d = Math.hypot(dx, dy); if (d > H[2] * 3.2) continue;
            const a = Math.atan2(dy, dx), rr = H[2] * (1 + .3 * vn(Math.cos(a) * 2.5, Math.sin(a) * 2.5, H[3]));
            if (d < rr) { h -= 2; const gl = .5 + .5 * vn(xm / .6, ym / .6, 27); r = 120 * gl + 30; g = 88 * gl + 18; b = 30 * gl + 8; mt = 1; }
            else { const f = hs(Math.floor((a + Math.PI) * 18), H[3], 28), k = ss(H[2] * 3.2, rr, d) * (f > .45 ? 1 : .35); r += (176 - r) * k * .7; g += (172 - g) * k * .7; b += (160 - b) * k * .7; h += .35 * k; } }
        }
        // the rip: a gash torn along one direction (debris), each layer under it torn shorter and a little off line,
        // so the gold shows in a band round the silver, which shows round a glimpse of the honeycomb
        { const gl = tear.layers; let lay = -1, e0 = 0, uu = 0, side = 0;
          for (let k = gl.length - 1; k >= 0; k--) { const G = gl[k], dx = xm - G.x, dy = ym - G.y, u = dx * G.c + dy * G.s, v = -dx * G.s + dy * G.c;
            if (Math.abs(u) > G.L * 1.05) continue; const sd = v > 0 ? 1 : 0;
            const hw = G.W * Math.pow(Math.max(0, 1 - (u / G.L) ** 2), .55) * (1 + .32 * vn(u / (G.L * .22), sd, G.c0) + .12 * vn(u / 3.5, sd, G.c0 + 1) + .06 * Math.abs(vn(u / .9, sd, G.c0 + 2)));
            if (Math.abs(v) < hw) { lay = k; e0 = hw - Math.abs(v); uu = u; side = sd; break; }
            if (k === 0) { const e = Math.abs(v) - hw; if (e < 5 && Math.abs(u) < G.L) { h += .7 * ss(4, 0, e) * Math.pow(1 - (u / G.L) ** 2, .5); if (e < 1) { r += (140 - r) * .45; g += (138 - g) * .45; b += (130 - b) * .45; } } } }
          if (lay >= 0) {
            if (lay === 3) {
              const hx = xm / 3.2, hy = ym / 3.2 / .866, row = Math.floor(hy), col = Math.floor(hx - (row & 1) * .5);
              let best = 9; for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) { const rr2 = row + yy, cc = col + xx, px = (cc + .5 + (rr2 & 1) * .5) * 3.2, py = (rr2 + .5) * 3.2 * .866; best = Math.min(best, Math.hypot(xm - px, ym - py)); }
              const wall = ss(1.4, 1.6, best); h = -1.2 + 1.2 * wall; r = 40 + 130 * wall; g = 42 + 130 * wall; b = 46 + 132 * wall;
            } else if (lay === 2) { const cr = crinkle(xm, ym, .9, 40); h = .5 + .8 * cr; r = 178; g = 180; b = 186; mt = 2; }
            else if (lay === 1) { const cr = crinkle(xm, ym, 1.0, 60); h = 1.4 + .9 * cr; r = 244; g = 168; b = 62; mt = 1; }
            else { const cr = crinkle(xm, ym, 1.3, 50); h = 1.9 + .9 * cr; r = 244; g = 168; b = 62; mt = 1; }
            // each torn lip: a thin lighter edge on the layer above, its fibres reaching over (only the blanket has fibres)
            { const fi = uu / .7, hf = hs(Math.floor(fi), side + lay * 2, 70), fl = (hf < .45 ? 0 : .6 + 3 * (hf - .45)) * (lay === 0 ? 1 : .4), fc = Math.abs(fi - Math.floor(fi) - .5 + .25 * (e0 / (fl + .01)) * (hs(Math.floor(fi), 3, 71) - .5));
              if (fl > 0 && e0 < fl && fc < .07 + .06 * (1 - e0 / fl)) { h = Math.max(h, (lay === 0 ? 2.6 : 1.8) - .4 * e0 / fl); if (lay === 0) { r = 160; g = 158; b = 150; mt = 0; } else { r = 236; g = 186; b = 90; mt = 1; } } }
          } }
        // the handrail: yellow, rounded, on two standoffs; drawn on top of everything it stands over
        { const { ax, ay, bx, by, w, H } = rail, vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy;
          const t = cl(((xm - ax) * vx + (ym - ay) * vy) / L2), px = ax + vx * t, py = ay + vy * t, d = Math.hypot(xm - px, ym - py);
          // standoffs: short dark posts under each end
          const de = Math.min(Math.hypot(xm - ax, ym - ay), Math.hypot(xm - bx, ym - by));
          if (de < w * .45) { h = Math.max(h, H - 2); r = 120; g = 122; b = 126; mt = 4; }
          if (d < w / 2 && t > 0 && t < 1) { const k = d / (w / 2); h = H + w * .3 * Math.sqrt(1 - k * k); r = 208; g = 160; b = 34; mt = 3;
            const sc = vn(xm / 5, ym / 9, 80) + .3 * vn(xm / 1.5, ym / 1.5, 81); if (sc > .78) { r = 172; g = 170; b = 160; } }   // paint worn off to metal here and there
          else {
            // its shadow: where the line to the sun passes under the rail
            const sx = xm + H * LX / LZ, sy = ym + H * LY / LZ, t2 = cl(((sx - ax) * vx + (sy - ay) * vy) / L2), qx = ax + vx * t2, qy = ay + vy * t2, d2 = Math.hypot(sx - qx, sy - qy);
            const end = Math.min(Math.hypot(sx - ax, sy - ay), Math.hypot(sx - bx, sy - by));
            let so = ss(w / 2 + 1.5, w / 2 - 1.5, d2);
            for (let f = .25; f < 1; f += .25) { const fx = xm + H * f * LX / LZ, fy = ym + H * f * LY / LZ; so = Math.max(so, ss(w * .45 + 1, w * .45 - 1, Math.min(Math.hypot(fx - ax, fy - ay), Math.hypot(fx - bx, fy - by)))); }
            SH[o] = so;
          } }
        HT[o] = h; MT[o] = mt; AL[o * 3] = r; AL[o * 3 + 1] = g; AL[o * 3 + 2] = b;
      }
    }
  };

  // light: hard sun, almost no ambient (space), Earth glow fill; metals reflect sun and Earth by their facets
  const shade = (P) => {
    const { cw, ch, mm, HT, AL, MT, SH, D } = P, step = Math.max(1, Math.round(mm * .5)), ll = Math.hypot(LX, LY);
    const hx_ = -.31, hy_ = -.35, hz_ = .88;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const o = j * cw + i, h = HT[o], m = MT[o];
      const gx = (HT[o + (i < cw - 1 ? 1 : 0)] - HT[o - (i > 0 ? 1 : 0)]) * mm * .5, gy = (HT[o + (j < ch - 1 ? cw : 0)] - HT[o - (j > 0 ? cw : 0)]) * mm * .5;
      const nl = Math.hypot(gx, gy, 1), nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
      const dif = Math.max(0, nx * LX + ny * LY + nz * LZ), fil = Math.max(0, nx * FX + ny * FY + nz * FZ);
      let sh = 1 - SH[o] * .94;
      for (let k = 1; k <= 28 && sh > .05; k++) { const si = i + Math.round(LX / ll * k * step), sj = j + Math.round(LY / ll * k * step);
        if (si < 0 || sj < 0 || si >= cw || sj >= ch) break; const rise = HT[sj * cw + si] - h - k * step / mm * LZ / ll; if (rise > 0) sh = Math.min(sh, 1 - cl(rise / (.3 + k * .04)) * .95); }
      const ar = AL[o * 3], ag = AL[o * 3 + 1], ab = AL[o * 3 + 2];
      let R, G, B;
      if (m === 1 || m === 2 || m === 4) {
        // metal: tinted reflection. a broad sun lobe and a tight one, the Earth's blue in facets that face down the card
        const nh = Math.max(0, nx * hx_ + ny * hy_ + nz * hz_), rz = 2 * nz * nz - 1, ry = 2 * nz * ny;
        const sun = (m === 4 ? Math.pow(nh, 30) * 1.3 + Math.pow(nh, 90) * 2.2 : Math.pow(nh, 5) * .35 + Math.pow(nh, 28) * 1.6 + Math.pow(nh, 160) * 3) * sh, earth = ss(.05, .5, ry) * (m === 4 ? .25 : .55), base = m === 4 ? .22 + .75 * dif * sh : .05 + .08 * dif * sh;
        R = ar * (base + sun) + earth * 60 * ar / 255; G = ag * (base + sun) + earth * 110 * ag / 255; B = ab * (base + sun) + earth * 170 * ab / 255;
      } else {
        const L = .07 + 1.18 * dif * sh, spec = m === 3 ? Math.pow(Math.max(0, nx * hx_ + ny * hy_ + nz * hz_), 14) * 70 * sh : 0;
        R = ar * L + ar * fil * .06 + spec; G = ag * L + ag * fil * .08 + spec; B = ab * L + ab * fil * .13 + spec;
      }
      D[o * 4] = R; D[o * 4 + 1] = G; D[o * 4 + 2] = B; D[o * 4 + 3] = 255;
    }
  };

  const draw = () => {
    const W = card.clientWidth, H = card.clientHeight; if (W < 50 || H < 50) return;
    const s = Math.min(devicePixelRatio || 1, 3), cw = Math.round(W * s), ch = Math.round(H * s), long = W >= H;
    const cr = card.getBoundingClientRect(), mk = card.querySelector(".mark").getBoundingClientRect();
    const mmC = Math.max(.7, mk.width * (4 / 5.2) / 175), mm = mmC * s, Wm = W / mmC, Hm = H / mmC;
    let t0 = 1e9, t1 = -1e9, u0 = 1e9, u1 = -1e9; const rg = document.createRange(), tw = document.createTreeWalker(card.querySelector(".mark + div"), NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (!n.textContent.trim()) continue; rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 2) { t0 = Math.min(t0, q.left - cr.left); t1 = Math.max(t1, q.right - cr.left); u0 = Math.min(u0, q.top - cr.top); u1 = Math.max(u1, q.bottom - cr.top); } }
    const T0 = t0 / mmC, T1 = t1 / mmC, U0 = u0 / mmC, U1 = u1 / mmC;
    const quiet = (xm, ym) => { const dx = Math.max(T0 - 8 - xm, 0, xm - T1 - 8), dy = Math.max(U0 - 8 - ym, 0, ym - U1 - 8); return Math.max(0, 1 - Math.hypot(dx, dy) / 30); };
    const M0 = (mk.left - cr.left) / mmC, M1 = (mk.right - cr.left) / mmC, N0 = (mk.top - cr.top) / mmC, N1 = (mk.bottom - cr.top) / mmC, MW = M1 - M0, MH = N1 - N0;
    const R = rng(13013);
    const STH = long ? 34 : 26;
    // the handrail between the letter and the text (desktop: upright; phones: across)
    // the handrail: desktop across under the text, phones upright in the margin left of the letter
    const ry = Math.min(Hm - 42, U1 + 24);
    const rail = long ? { ax: T0 + 20, ay: ry, bx: Math.min(Wm - 40, T0 + 330), by: ry, w: 22, H: 18 }
      : { ax: 14, ay: N0 + 20, bx: 14, by: N1 - 10, w: 15, H: 14 };
    // the rip, under the letter's lower-left corner, running out from under it
    const T = long ? { x: M0 + MW * .1, y: N1 - MH * .1, a: -.42, L: MW * .36, W: MW * .085 } : { x: M1 - MW * .02, y: N0 + MH * .28, a: -1.15, L: MW * .3, W: MW * .075 };
    const tear = { x: T.x, y: T.y, R: T.L, sx: 1, sy: 1, layers: [[0, 0, 1, 1, 0], [.12, .18, .72, .62, .06], [-.05, .3, .46, .36, -.05], [.06, .38, .2, .2, .1]].map(([du, dv, kl, kw, da], i) => {
      const a = T.a + da, c = Math.cos(T.a), s = Math.sin(T.a); return { x: T.x + c * du * T.L - s * dv * T.W, y: T.y + s * du * T.L + c * dv * T.W, c: Math.cos(a), s: Math.sin(a), L: T.L * kl, W: T.W * kw, c0: 30 + i * 5 }; }) };
    const hits = []; for (let n = 0; n < 200 && hits.length < (long ? 9 : 6); n++) { const x = Wm * R(), y = STH + 16 + (Hm - STH - 16) * R(); if (quiet(x, y) > .3) continue;
      if (Math.hypot(x - tear.x, y - tear.y) < tear.R * 1.3) continue; hits.push([x, y, .5 + 1.3 * R() ** 2, 100 + n]); }
    const bolts = []; for (let x = 18 + 10 * R(); x < Wm - 8; x += (long ? 96 : 70) + 10 * R()) bolts.push([x, STH / 2 + (R() - .5) * .6, R() * TAU, -.6 + 1.2 * R() + (R() < .5 ? Math.PI : 0)]);
    let crater = [Wm * (long ? .93 : .88), STH * .62, 1.6]; for (const b of bolts) if (Math.abs(b[0] - crater[0]) < 14) crater[0] += 20;
    // stencils on the rail, in the page's HUD face
    let ST = null;
    { const sc = document.createElement("canvas"); sc.width = cw; sc.height = ch; const x = sc.getContext("2d"); x.scale(mm, mm); x.fillStyle = "#000";
      const font = sz => `600 ${sz}px "Chakra Petch", "Inter Tight", sans-serif`, gaps = bolts.map(b => b[0]).sort((a, b) => a - b);
      const used = new Set(), slot = (want, wid) => { for (let k = 0; k < gaps.length - 1; k++) { const a = gaps[k] + 8, b = gaps[k + 1] - 8; if (!used.has(k) && b - a >= wid && gaps[k + 1] >= want) { used.add(k); return a + (b - a - wid) / 2; } } return null; };
      x.font = font(6.5); x.textBaseline = "middle";
      const t1 = "PNL 07 · 2133-A", w1 = x.measureText(t1).width, x1 = slot(long ? Wm * .1 : 10, w1);
      if (x1 != null) x.fillText(t1, x1, STH / 2 + .4);
      const t2 = "NO STEP", w2 = x.measureText(t2).width + 6, x2 = slot((x1 || 0) + w1 + 40, w2);
      if (x2 != null) { x.fillText(t2, x2 + 3, STH / 2 + .4); x.lineWidth = .9; x.strokeRect(x2, STH / 2 - 5.6, w2, 11.2); }
      if (long) { const t3 = "EVA HANDHOLD 14", w3 = x.measureText(t3).width, x3 = slot(Wm * .55, w3); if (x3 != null) x.fillText(t3, x3, STH / 2 + .4); }
      const id = x.getImageData(0, 0, cw, ch).data; ST = new Uint8Array(cw * ch); for (let k = 0; k < cw * ch; k++) ST[k] = id[k * 4 + 3]; }
    const HT = new Float32Array(cw * ch), AL = new Float32Array(cw * ch * 3), MT = new Uint8Array(cw * ch), SH = new Float32Array(cw * ch), D = new Float32Array(cw * ch * 4);
    field({ cw, ch, mm, HT, AL, MT, SH, quiet, STH, rail, tear, hits, crater, bolts, ST, long });
    shade({ cw, ch, mm, HT, AL, MT, SH, D });
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch); for (let k = 0; k < D.length; k++) img.data[k] = D[k];
    x.putImageData(img, 0, 0);
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .93)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g13", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
