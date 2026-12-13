/* ---------- GROUND 8: wildfire ash (Dec 13, preview) ----------
   ?ground=8. The letter landed on the floor of a house the fire went through: oak boards burned to charcoal, seen from
   straight above at the letter's scale (sheet = 175 mm, 1 mm = `mm` canvas px). Built as a height field lit from the
   upper left, like GROUND 4 and the moss:
   - boards: planks across the card with dark gaps between them, each burned to "alligator" char: rows of blocks along the
     grain, split by cross checks, every block a soft pillow, the checks deep; char has a silvery sheen on the faces that
     catch the light and fine grain streaks;
   - ash: drifted in on the wind from the upper right, it fills the checks first, then dusts the blocks, piles in the
     plank gaps and in the lee of raised blocks; pale grey with charcoal specks and white flecks;
   - embers: a few patches far from the text where the checks still glow deep inside (red at the bottom, orange at the lip),
     warming the block edges beside them, with a soft bloom over them;
   - nails: rusted heads in rows where the joists run;
   - 2D on top: ash ghosts of leaves (the shape kept in white ash, cracked), two scraps of burned paper with a live edge.
   Behind the text the ash is thin and nothing glows, so the white ink reads on the char.
   Canvas only (no svg, no canvas filter: CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 8) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-8");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const TAU = Math.PI * 2;

  // voronoi in a stretched metric (along the grain the blocks are longer): distance to the nearest border, cell id
  const vor = (x, y, cs, c, sx, o) => {
    const X = x / sx, gx = Math.floor(X / cs), gy = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, ax = 0, ay = 0, bx = 0, by = 0, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = gx + i, cy = gy + j, px = (cx + .08 + .84 * hs(cx, cy, c)) * cs, py = (cy + .08 + .84 * hs(cx, cy, c + 7)) * cs, d = (px - X) ** 2 + (py - y) ** 2;
      if (d < d1) { d2 = d1; bx = ax; by = ay; d1 = d; ax = px; ay = py; id = hs(cx, cy, c + 3); } else if (d < d2) { d2 = d; bx = px; by = py; } }
    const dx = (bx - ax) * sx, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    // the border distance in mm (the stretch undone along the border's normal), the cell's centre and id
    o.e = ((d2 - d1) / (2 * Math.hypot(bx - ax, by - ay))) * Math.hypot(dx / L * sx, dy / L); o.id = id; o.cx = ax * sx; o.cy = ay; o.nb = hs(Math.round(ax + bx), Math.round(ay + by), c + 11);
  };

  // the height and materials, one pixel at a time (its own function: the hot loop stays small for the JIT)
  const field = (P) => {
    const { cw, ch, mm, Hh, AS, GL, KD, CR, quiet, near, PB, Wm, Hm } = P, v = {}, f = {};
    for (let j = 0; j < ch; j++) {
      const ym = j / mm;
      for (let i = 0; i < cw; i++) {
        const xm = i / mm, o = j * cw + i, q = quiet(xm, ym);
        // the board this pixel is on: wide planks across, the seam burned back unevenly
        const yw = ym + 2.2 * vn(xm / 55, ym / 55, 3);
        const pk = Math.floor((yw - PB.oy) / PB.w), vv = yw - PB.oy - pk * PB.w, hp = hs(pk, 0, 11);
        const gapHalf = 2 + 2.4 * cl(vn(xm / 60, pk * 3.1, 7) * .5 + .5) + 1.5 * hp, dEdge = Math.min(vv, PB.w - vv);
        let h, kind = 0, room = 0, craze = 0;
        if (dEdge < gapHalf) { h = -10 + 4 * (dEdge / gapHalf) ** 2; kind = 2; room = 1 - dEdge / gapHalf; }
        else {
          // alligator char: irregular blocks ~2x longer along the grain, the checks between them 1.5-4 mm wide and deep
          const u = xm + hp * 700 + 3 * vn(xm / 26, ym / 26, 21), w2 = ym + 2.5 * vn(xm / 30 + 5, ym / 30, 23);
          const burn = cl(fbm(xm / 170 + 9, ym / 120, 2, 29) * 1.4 + .55);   // how deep the fire got here: wider, deeper checks
          vor(u, w2, 19 + 4 * hp, 101 + pk * 17, 2.1, v);
          let hw = (.45 + .95 * burn) * (.55 + .9 * v.nb) + .35 * cl(vn(u / 11, w2 / 11, 25) * .5 + .5) * burn, ee = v.e, bid = v.id;
          // where it burned deepest the big blocks split again: a second, finer set of checks (fixed sizes: a cell size
          // that varies across the card shuffles the cells into contour lines)
          vor(u + 31, w2 + 17, 8.5, 151 + pk * 13, 1.7, f);
          const hw2 = (.2 + .7 * f.nb) * ss(.35, .85, burn);
          if (hw2 > .05 && f.e - hw2 < ee - hw) { ee = f.e; hw = hw2; bid = (bid + f.id) * .5; }
          const e = ee - hw;
          if (e < 0) { const t = cl(ee / hw); h = -(1.5 + 5.5 * burn * Math.min(1, hw / .9)) * (1 - t * t) - .3; kind = 1; room = 1 - t; }
          else {
            // the block: a glossy pillow (round shoulders), each tipped its own way, the crown lumpy
            const pil = 1 - (1 - ss(0, 1.2 + 1.8 * burn, e)) ** 1.5;
            h = (.8 + 1.3 * burn) * pil + .55 * (bid - .5) + .3 * fbm(u / 9, w2 / 9, 2, 27) * pil;
            h += .1 * vn(u / 5, w2 / .8, 45) * pil;                              // the grain still shows in the char
          }
        }
        // ash: drifted in from the upper right in soft heaps; fills the checks and the seam first, crusts the crowns,
        // thin behind the text and on the letter's spot
        const drift = .62 * fbm(xm / 210 + 4, ym / 150, 3, 61) + .3 * fbm(xm / 55, ym / 45, 3, 63) + .28 * (xm / Wm - ym / Hm) + .12;
        const A = cl((drift + .2) * 1.55) * (1 - .85 * q);
        const lev = -6.5 + 13.5 * A + 1.4 * fbm(xm / 14, ym / 14, 3, 67) + .3 * vn(xm / 2.5, ym / 2.5, 68) - (kind === 2 ? 5 : kind === 1 ? 1.5 : 0);
        let ash = 0;
        if (lev > h) { ash = lev - h; h = lev - .15 * ash; }
        Hh[o] = h; AS[o] = ash; KD[o] = kind; CR[o] = craze;
        // embers: deep in the checks of a few patches, glowing up through thin ash; never behind the text or the letter
        if (room > 0) { const z = near(xm, ym); if (z > 0) GL[o] = z * room * ss(3, .3, ash) * (1 - q); }
      }
    }
  };

  // light: normals from the height, a short march toward the light for shadows
  const shade = (P) => {
    const { cw, ch, mm, Hh, AS, GL, KD, CR, D } = P, Lx = -.56, Ly = -.68, Lz = .47, st = Math.max(1, mm * .7);
    const Hx = Lx, Hy = Ly, Hz = Lz + 1, Hl = Math.hypot(Hx, Hy, Hz);
    for (let j = 1; j < ch - 1; j++) for (let i = 1; i < cw - 1; i++) {
      const o = j * cw + i, h = Hh[o], ash = AS[o], kind = KD[o];
      const dx = (Hh[o + 1] - Hh[o - 1]) * mm / 2, dy = (Hh[o + cw] - Hh[o - cw]) * mm / 2;
      const nl = 1 / Math.hypot(dx, dy, 1), nx = -dx * nl, ny = -dy * nl, nz = nl;
      const lam = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
      let sh = 1;
      for (let k = 1; k <= 10; k++) { const ii = i + Math.round(Lx * st * k), jj = j + Math.round(Ly * st * k);
        if (ii < 0 || jj < 0 || ii >= cw || jj >= ch) break; const rise = Hh[jj * cw + ii] - h - k * st / mm * .75; if (rise > 0) sh = Math.max(.2, sh - rise * .45); }
      const xm = i / mm, ym = j / mm, sp = hs(i, j, 71), sp2 = hs(i, j, 72);
      // char: blue-black, a silvery sheen (wide and soft, then a tight glint) where the crown looks back at the light
      const nh = Math.max(0, (nx * Hx + ny * Hy + nz * Hz) / Hl), spec = .35 * nh ** 9 + nh ** 60;
      const tone = .82 + .36 * hs(Math.floor(xm / 11), Math.floor(ym / 7), 73);
      let r = 17 * tone, g = 17 * tone, b = 19 * tone;
      const lit = .5 + 1.05 * lam * sh * (kind ? .35 : 1);
      r *= lit; g *= lit; b *= lit;
      const sv = spec * sh * (kind ? .15 : 1) * (.55 + .9 * ss(.35, .85, vn(xm / 5, ym / 2, 75) * .5 + .5)) * (1 - .8 * CR[o]);
      r += 135 * sv; g += 140 * sv; b += 152 * sv;
      if (kind) { const deep = cl(-h / 6.5); r *= 1 - .75 * deep; g *= 1 - .75 * deep; b *= 1 - .75 * deep; }
      // ash: soft powder, pale grey to near white where thick, flecks of charcoal, no sheen; a thin skin lets the char through
      if (ash > 0) {
        const cov = ss(0, 3.6, ash) * (ash < 1.2 ? cl(.55 + .9 * vn(xm / .9, ym / .9, 79)) : 1), thick = ss(.5, 3.5, ash), at = .9 + .1 * vn(xm / 16, ym / 16, 77) + .05 * vn(xm / 1.6, ym / 1.6, 78);
        let ar = (150 + 52 * thick) * at, ag = (147 + 51 * thick) * at, ab = (143 + 50 * thick) * at;
        const ck = hs(Math.floor(xm / .45), Math.floor(ym / .45), 81);
        if (ck < .006 + .02 * (1 - thick)) { ar *= .3; ag *= .3; ab *= .32; }
        else if (sp > .992) { ar = 236; ag = 233; ab = 228; }
        else { const f = .94 + .12 * sp2; ar *= f; ag *= f; ab *= f; }
        const occ = .45 + .55 * ss(-5, 1.2, h);   // ash down in a check sits in shadow, it doesn't read as grout
        const al = (.58 + .55 * lam * (.4 + .6 * sh)) * occ;
        r = r + (ar * al - r) * cov; g = g + (ag * al - g) * cov; b = b + (ab * al - b) * cov;
      }
      // ember light: red deep in the check, orange then yellow toward the hottest; it lights the ash skin over it too
      const G = GL[o];
      if (G > 0) { const hot = G * G; r += 320 * G; g += 55 * G + 120 * hot; b += 10 * G + 45 * hot * hot; }
      D[o * 4] = r; D[o * 4 + 1] = g; D[o * 4 + 2] = b; D[o * 4 + 3] = 255;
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
    // the ember patches: away from the text and the letter, two or three of them, each a soft blob
    const R = rng(8081), E = [];
    for (let n = 0; n < 400 && E.length < (long ? 3 : 2); n++) {
      const x = R() * Wm, y = R() * Hm, r = 22 + 26 * R();
      if (Math.hypot(x - LX, y - LY) < 110 + r || quiet(x, y) > 0 || (x > T0 - 40 - r && x < T1 + 20 + r && y > U0 - 30 - r && y < U1 + 30 + r)) continue;
      if (E.some(e => Math.hypot(e.x - x, e.y - y) < e.r + r + 60)) continue;
      E.push({ x, y, r, k: .85 + .15 * R() }); }
    const near = (xm, ym) => { let z = 0; for (const e of E) { const d = Math.hypot(xm - e.x, ym - e.y) / e.r; if (d < 1.6) z = Math.max(z, e.k * ss(1.5, .2, d + .45 * vn(xm / 7, ym / 7, 91))); } return z; };
    const PB = { w: 165 + 40 * R(), oy: -R() * 120 };
    const N = cw * ch, Hh = new Float32Array(N), AS = new Float32Array(N), GL = new Float32Array(N), KD = new Uint8Array(N), CR = new Float32Array(N);
    field({ cw, ch, mm, Hh, AS, GL, KD, CR, quiet, near, PB, Wm, Hm });
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch), D = new Float32Array(N * 4);
    shade({ cw, ch, mm, Hh, AS, GL, KD, CR, D, quiet });
    for (let k = 0; k < N * 4; k++) img.data[k] = D[k];
    // the edges of the buffer (the shade pass skips the outer pixel)
    for (let i = 0; i < cw; i++) for (const j of [0, ch - 1]) { const o = (j * cw + i) * 4, p = ((j ? ch - 2 : 1) * cw + Math.min(cw - 2, Math.max(1, i))) * 4; for (let c = 0; c < 4; c++) img.data[o + c] = img.data[p + c]; }
    for (let j = 0; j < ch; j++) for (const i of [0, cw - 1]) { const o = (j * cw + i) * 4, p = (j * cw + (i ? cw - 2 : 1)) * 4; for (let c = 0; c < 4; c++) img.data[o + c] = img.data[p + c]; }
    x.putImageData(img, 0, 0);
    x.save(); x.scale(s, s);
    // ember bloom: warm light over the glowing patches (additive)
    x.globalCompositeOperation = "lighter";
    for (const e of E) { const X = e.x * mmC, Y = e.y * mmC, r = e.r * mmC * 1.5, gr = x.createRadialGradient(X, Y, 0, X, Y, r);
      gr.addColorStop(0, `rgba(255,90,20,${.22 * e.k})`); gr.addColorStop(.5, `rgba(200,50,10,${.08 * e.k})`); gr.addColorStop(1, "rgba(120,20,0,0)"); x.fillStyle = gr; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
    x.globalCompositeOperation = "source-over";
    // nails: rusted heads in rows where the joists run (every ~400 mm), two per board
    { const NR = rng(8111), j0 = 60 + NR() * 300;
      for (let jx = j0; jx < Wm + 20; jx += 400) for (let pk = Math.floor(-PB.oy / PB.w) - 1; pk * PB.w + PB.oy < Hm + 10; pk++) {
        for (const f of [.22, .78]) { const X = (jx + 6 * (NR() - .5)) * mmC, Y = (PB.oy + (pk + f) * PB.w + 3 * (NR() - .5)) * mmC, r = (2.3 + .4 * NR()) * mmC;
          if (quiet(X / mmC, Y / mmC) > .2 || NR() < .2) continue;
          x.fillStyle = "rgba(0,0,0,.5)"; x.beginPath(); x.arc(X + r * .35, Y + r * .4, r * 1.1, 0, TAU); x.fill();
          const gn = x.createRadialGradient(X - r * .35, Y - r * .4, 0, X, Y, r); gn.addColorStop(0, "#9a5a32"); gn.addColorStop(.5, "#5c3018"); gn.addColorStop(1, "#24140c");
          x.fillStyle = gn; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill();
          for (let k = 0; k < 7; k++) { x.fillStyle = `rgba(${NR() < .5 ? "190,110,60" : "40,20,10"},${.3 + .3 * NR()})`; x.beginPath(); x.arc(X + (NR() - .5) * r * 1.4, Y + (NR() - .5) * r * 1.4, r * (.12 + .18 * NR()), 0, TAU); x.fill(); }
          x.strokeStyle = "rgba(170,165,160,.35)"; x.lineWidth = .7 * mmC; x.beginPath(); x.arc(X, Y, r * 1.15, 0, TAU); x.stroke(); } } }
    x.restore();
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g8", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
