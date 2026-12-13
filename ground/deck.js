/* ---------- GROUND 11: rusted ship deck (Dec 13, preview) ----------
   ?ground=11. The letter lies on the steel deck of a ship left at anchor for decades, seen from straight above at the
   letter's scale (sheet = 175 mm). A height field lit from the upper left, like the other grounds:
   - steel plates: a riveted lap joint across the card (the upper plate's edge stands proud, a row of domed rivet heads
     along it, each with a rust ring and a streak where rain ran off it) and a welded butt seam the other way (a rippled
     bead, ground flat in places, its heat tint);
   - paint in layers: faded green deck paint over red-oxide primer over steel; it fails in flakes (curled lips that cast a
     shadow), in blisters, and in rust blooms where water stood: primer showing as a ring round each, then scaly rust,
     orange to black, pitted;
   - rust runs streaked toward the drain (down the card), salt crust in the low spots, grime.
   Rust runs under the text too (owner: white over orange reads).
   Canvas only (no svg, no canvas filter: CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 11) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-11");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const TAU = Math.PI * 2;

  // height (mm) and albedo, one pixel at a time
  const field = (P) => {
    const { cw, ch, mm, HT, AL, quiet, LAPY, SEAMX, rivets, blooms } = P;
    for (let j = 0; j < ch; j++) {
      const ym = j / mm;
      for (let i = 0; i < cw; i++) {
        const xm = i / mm, o = j * cw + i, q = quiet(xm, ym);
        // the plate: the upper plate (above the lap line) lies 3 mm higher (owner: a thin plate, a skinny shadow); its edge is a little wavy, mill-scale rough
        const lapE = LAPY + 1.2 * vn(xm / 90, 1, 3), up = ym < lapE;
        let h = up ? 3 : 0;
        if (up) h -= .7 * ss(lapE - 1.1, lapE, ym);   // the edge's rounded corner
        else h -= .4 * ss(1.8, 0, ym - lapE) * (.7 + .3 * vn(xm / 6, 2, 4));   // the lower plate wasted into a groove where water sits at the lap
        // the butt weld: a 10 mm bead across the plate, convex, rippled in tight chevrons (each a puddle of the arc as
        // it moved on), undercut toes at its edges, ground flat in stretches (grinder marks across it), spatter beside it
        const sx = SEAMX + 1.5 * vn(ym / 80, 2, 5) + .4 * vn(ym / 9, 2, 6), dw = Math.abs(xm - sx);
        let weld = 0, wgr = 0, toe = 0, spat = 0;
        if (dw < 8.5) {
          const bw = 6.6 + .4 * vn(ym / 12, 3, 8), rip = .5 + .5 * Math.sin((ym + dw * dw * .18) / 3.8 * TAU + .5 * vn(ym / 6, 4, 9));
          wgr = 0;
          if (dw < bw) { const prof = Math.sqrt(1 - (dw / bw) ** 2); weld = prof * 3.2 + .6 * rip * prof * (1 - wgr) + wgr * .1 * vn(xm / .2, ym / 2.5, 10); }
          toe = ss(1.2, 0, Math.abs(dw - bw)) * (1 - .6 * wgr); h += weld - .45 * toe;
        }
        if (dw < 22 && dw > 5) { const gi = Math.floor(xm / 3.5), gj = Math.floor(ym / 3.5);
          if (hs(gi, gj, 91) < .2 * ss(22, 6, dw)) { const px = (gi + .5) * 3.5 + (hs(gi, gj, 92) - .5) * 2, py = (gj + .5) * 3.5 + (hs(gi, gj, 93) - .5) * 2, pr = .35 + .6 * hs(gi, gj, 94), d = Math.hypot(xm - px, ym - py);
            if (d < pr) { spat = Math.sqrt(1 - (d / pr) ** 2); h += spat * pr * .8; } } }
        // rust: blooms where water stood, plus a background of pinholes
        let rust = 0;
        for (const b of blooms) { const d = Math.hypot(xm - b[0], (ym - b[1]) * 1.15); if (d < b[2] * 1.8) rust = Math.max(rust, 1 - d / b[2] + .45 * fbm(xm / 9 + b[3], ym / 9, 4, 11) + .2 * fbm(xm / 2.5, ym / 2.5, 3, 12)); }
        rust = Math.max(rust, ss(.55, .9, fbm(xm / 40, ym / 40, 5, 13)) * 1.1);
        rust += (.55 * ss(0, 1.6, weld) + .4 * toe) * (vn(ym / 14, 4, 15) * .5 + .6) * (1 - .5 * wgr);       // the weld and its toes rust first
        if (Math.abs(ym - lapE) < 3) rust += .45 * (1 - Math.abs(ym - lapE) / 3) * (vn(xm / 20, 5, 17) * .5 + .5);   // and the lap's crevice
                // rivet heads: low worn domes; the paint goes first on their crowns and round their skirts. Not all alike:
        // some clogged under years of paint, some sheared off flat, a few gone, leaving the hole
        let rv = 0, rvh = 0, hole = 0, shear = 0;
        for (const r of rivets) { const d = Math.hypot(xm - r[0], ym - r[1]); if (d < 13) { const dd = d * (1 + .06 * vn(Math.atan2(ym - r[1], xm - r[0]) * 2, r[0], 9)), kind = r[3];
          if (kind === 3) {   // gone: a rusted hole through the upper plate, its rim pitted
            if (dd < 4.2) { hole = ss(4.2, 3.4, dd); h -= 8 * hole; rv = 1; }
            rust = Math.max(rust, .95 * ss(7.5, 3.8, dd) + .25 * fbm(xm / 1.2, ym / 1.2, 2, 8));
          } else if (dd < (kind === 1 ? 8.2 : 6.8)) {
            rv = 1;
            if (kind === 1) { rvh = 2.4 * Math.pow(1 - (dd / 8.2) ** 2, .8); rust = Math.max(rust, .15 * fbm(xm / 2, ym / 2, 2, 8)); }   // clogged: a soft paint lump
            else if (kind === 2) { rvh = Math.min(1.1, 2.2 * Math.sqrt(1 - (dd / 6.8) ** 2)); shear = ss(5.4, 4.6, dd); rust = Math.max(rust, shear ? .4 + .5 * ss(4.5, 2, Math.hypot(xm - r[0] - 1.2, ym - r[1] - .8)) + .3 * fbm(xm / .9, ym / .9, 2, 8) : .8); }   // sheared: a flat cut face
            else { rvh = 2.4 * Math.sqrt(1 - (dd / 6.8) ** 2); rust = Math.max(rust, (r[2] ? .95 : .4 + .3 * ss(3, 0, d)) + .25 * fbm(xm / 1.5, ym / 1.5, 2, 8)); }
          } else rust = Math.max(rust, (kind === 1 ? .25 : r[2] ? .8 : .55) * ss(11, 7, dd) + .2 * fbm(xm / 2, ym / 2, 2, 8)); } }
        // pinpoint rust all over: the paint's pores
        rust = Math.max(rust, ss(.4, .62, fbm(xm / 2.2 + 3, ym / 2.2, 3, 27) + .35 * fbm(xm / 14, ym / 14, 2, 26)) * ss(-.2, .4, fbm(xm / 50, ym / 50, 2, 28)) * .95);
        // scuffs: a walkway of fine scratches through the top coat
        const sa = .3 + .4 * vn(xm / 200, ym / 200, 29), ca = Math.cos(sa), sn = Math.sin(sa), scf = Math.abs(vn((xm * ca + ym * sn) / .35, (ym * ca - xm * sn) / 18, 30));
        const scuff = scf < .03 ? ss(.03, 0, scf) * ss(.1, .6, fbm(xm / 90, ym / 90, 2, 31)) : 0;
        // repair patches brushed on later: a fresher, darker green in rough rectangles, rust held back under them
        let rep = 0;
        for (const pt of P.patches) { const dx = xm - pt[0], dy = ym - pt[1], u = dx * Math.cos(pt[4]) + dy * Math.sin(pt[4]), v2 = -dx * Math.sin(pt[4]) + dy * Math.cos(pt[4]);
          const e = Math.min(pt[2] - Math.abs(u), pt[3] - Math.abs(v2)) + 6 * fbm(xm / 9, ym / 9, 3, 32 + pt[5]) + 1.5 * vn(xm / 1.2, ym / 1.2, 40); if (e > 0) rep = Math.max(rep, ss(0, .8, e) * .8); }
        if (rep) rust *= 1 - .7 * rep;
        // paint layers: top coat (0.35 mm) lost where rust > .45, primer (0.2 mm) lost where > .7; flake edges ragged
        const rag = .08 * fbm(xm / 1.6, ym / 1.6, 5, 19) + .025 * vn(xm / .35, ym / .35, 20);
        const top = ss(.47, .43, rust + rag), pri = ss(.72, .68, rust + rag * 1.3);
        // the flake's edge lifts and curls off the rust: a raised lip that catches the light and shadows the rust beside it
        const lip = top * ss(.3, .44, rust + rag) * (.6 + .4 * (vn(xm / 4, ym / 4, 53) * .5 + .5));
        const sc = fbm(xm / 2.2, ym / 2.2, 6, 21) + .35 * ss(.15, .3, Math.abs(vn(xm / 3.5, ym / 3.5, 22))) - .2;   // rust scale: lumpy, flaking in plates with lifted edges
        h += .35 * top + .75 * lip + .2 * pri + (1 - pri) * (.25 * sc - .15 + .3 * ss(.75, 1.4, rust) * (fbm(xm / 5, ym / 5, 3, 23)));
        if (rv) h = Math.max(h, 3 + rvh + .3 * pri);   // on the upper plate (3 mm)
        h += .12 * rep;
        // non-slip grit in the deck paint, and old paint crazed into fine cracks where it's thickest
        const craze = 0 * top * ss(.06, .015, Math.abs(vn(xm / 2.8 + .3 * vn(xm / 9, ym / 9, 46), ym / 2.8, 45))) * ss(-.1, .5, fbm(xm / 70, ym / 70, 2, 47));
        h += top * (.03 * vn(xm / .5, ym / .5, 42) + .03 * vn(xm / .25, ym / .25, 43)) - .12 * craze;
        // blisters in the paint near the rust
        if (top > .5) { const bl = vn(xm / 2.5, ym / 2.5, 25); if (bl > .55 && rust > .25) h += .3 * ss(.55, .8, bl); }
        // dirt: packed into the step below the lap, round the rivet skirts, in the low spots
        const dirt = (!up ? .25 * ss(4, 0, ym - lapE) * (.6 + .4 * fbm(xm / 6, ym / 3, 3, 49)) : 0) + .08 * ss(.15, .6, fbm(xm / 30, ym / 30, 3, 50)) * (1 - top * .3);
        // iron stain: the paint round failing spots goes tea-brown before it lifts
        const stain = 0;
        // dried puddle rings: pale salt tide marks
        const tide = 0;
        // albedo
        let r, g, b;
        const grime = .95 + .05 * fbm(xm / 25, ym / 25, 3, 31), chalk = 0;   // no cloudy haze: the paint is even, the rust round it does the talking (owner, fig 1)
        if (top > 0) {
          // faded green deck paint, chalky where the sun bleached it, scuffed darker along the walkway
          const fade = .25 + .1 * ss(-.4, .5, fbm(xm / 140, ym / 110, 3, 34)), wf = .97 + .015 * vn(xm / 4, ym / 4, 35) + .035 * vn(xm / .8, ym / .8, 36);
          let pr0 = 60 + 22 * fade, pg0 = 76 + 20 * fade, pb0 = 66 + 16 * fade;
          if (rep) { pr0 += (58 - pr0) * rep; pg0 += (74 - pg0) * rep; pb0 += (62 - pb0) * rep; const br = .94 + .08 * vn(xm / .5, ym / 30, 38); pr0 *= rep ? br : 1; pg0 *= rep ? br : 1; pb0 *= rep ? br : 1; }
          const ch2 = chalk * (1 + 2 * fade) * (1 - rep);
          r = pr0 * wf * grime + 120 * ch2; g = pg0 * wf * grime + 115 * ch2; b = pb0 * wf * grime + 100 * ch2;
          if (lip > .25) { const k = ss(.25, .8, lip) * .35; r += (150 - r) * k; g += (150 - g) * k; b += (132 - b) * k; }
          if (stain > 0) { const k = stain * .55; r += (88 - r) * k; g += (60 - g) * k; b += (40 - b) * k; }
          if (tide > 0) { r += (150 - r) * tide * .35; g += (152 - g) * tide * .35; b += (140 - b) * tide * .35; }
          if (craze > 0) { const k = craze * .45; r *= 1 - k; g *= 1 - k; b *= 1 - k * .9; }
          if (scuff) { r += (110 - r) * scuff * .5; g += (70 - g) * scuff * .5; b += (55 - b) * scuff * .5; }
          // primer under it
          if (top < 1) { const pr = [128, 54, 34]; r = r * top + pr[0] * (1 - top); g = g * top + pr[1] * (1 - top); b = b * top + pr[2] * (1 - top); }
        } else if (pri > 0) { const v = .9 + .15 * vn(xm / 3, ym / 3, 37); r = 128 * v * pri; g = 54 * v * pri; b = 34 * v * pri; }
        else { r = g = b = 0; }
        if (pri < 1) {
          // rust: orange where it's fresh and dry, brown-black where it's thick and wet, pitted
          const age = ss(.7, 1.5, rust + .3 * sc), hu = vn(xm / 7, ym / 7, 39) * .5 + .5;
          let rr = 168 - 62 * age + 18 * hu, gr = 74 - 36 * age + 12 * hu, br = 30 - 16 * age;
          // crust: dark red-brown scale with orange grains standing out of it
          const grn = vn(xm / .3, ym / .3, 54) * .6 + vn(xm / .8, ym / .8, 55) * .4;
          if (grn > .35) { const k = ss(.35, .7, grn); rr += (182 - rr) * k * .6; gr += (96 - gr) * k * .6; br += (42 - br) * k * .6; }
          else if (grn < -.3) { const k = ss(-.3, -.7, grn); rr *= 1 - .45 * k; gr *= 1 - .5 * k; br *= 1 - .5 * k; }
          if ((hs(i >> 1, j >> 1, 41) > .97 || vn(xm / .45, ym / .45, 48) > .72) && age > .3) { rr *= .45; gr *= .45; br *= .45; }   // pits
          r += rr * (1 - pri); g += gr * (1 - pri); b += br * (1 - pri);
        }
        if (rv && pri > .5) { r *= .9; g *= .9; b *= .9; }
        // the weld: bare where the paint's gone, ground bright in stretches with scratches across it; heat tint either side
        if (dw < 18) {
          const bare = (1 - Math.min(1, top)) * .85 + .15, ht = .5 + .5 * fbm(xm / 7, ym / 22, 3, 60);
          if (dw > 4) { const t = (dw - 4) / 14, k = bare * ht * (1 - t) * .7, c = t < .35 ? [168, 132, 72] : t < .65 ? [118, 72, 58] : [70, 80, 104]; r += (c[0] - r) * k; g += (c[1] - g) * k; b += (c[2] - b) * k; }
          if (weld > .05) { const sc2 = .82 + .22 * vn(xm / 2.5, ym / .12, 61) + .1 * vn(xm / .6, ym / .05, 62), k = ss(.05, .6, weld) * (.35 + .65 * wgr) * (1 - .6 * rust);
            const c = wgr > .3 ? [128 * sc2, 126 * sc2, 120 * sc2] : [64, 62, 60]; r += (c[0] - r) * k; g += (c[1] - g) * k; b += (c[2] - b) * k; }
          if (spat > 0) { r *= .7; g *= .7; b *= .72; }
        }
        // the lap edge, made to read (owner): a lit lip along the upper plate's rounded edge, a dark contact shadow under it
        { const e = ym - lapE;
          if (e < -.1 && e > -2.4) { const k = ss(-2.4, -1, e) * ss(-.1, -.8, e) * (.17 + .08 * vn(xm / 5, 3, 70)) * (rv ? 0 : 1); r += (205 - r) * k; g += (205 - g) * k; b += (185 - b) * k; }
          if (e >= 0 && e < 3.5) { const k = (.32 * ss(3.5, 0, e) ** 1.6) * (.85 + .15 * vn(xm / 8, 5, 71)); r *= 1 - k; g *= 1 - k; b *= 1 - k; } }
        if (dirt > 0) { const k = cl(dirt) * .5; r += (34 - r) * k; g += (30 - g) * k; b += (24 - b) * k; }
        HT[o] = h; AL[o * 3] = r; AL[o * 3 + 1] = g; AL[o * 3 + 2] = b;
      }
    }
  };

  // light: normals from the height, a short shadow march toward the light, occlusion from the local average
  const shade = (P) => {
    const { cw, ch, mm, HT, AL, D } = P, lx = -.55, ly = -.62, lz = .56, step = Math.max(1, Math.round(mm * .5));
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const o = j * cw + i, h = HT[o];
      const hx = (HT[o + (i < cw - 1 ? 1 : 0)] - HT[o - (i > 0 ? 1 : 0)]) * mm * .5, hy = (HT[o + (j < ch - 1 ? cw : 0)] - HT[o - (j > 0 ? cw : 0)]) * mm * .5;
      const nl = Math.hypot(hx, hy, 1), dif = Math.max(0, (-hx * lx - hy * ly + lz) / nl);
      let sh = 1;
      for (let k = 1; k <= 28; k++) { const si = i + Math.round(lx / Math.hypot(lx, ly) * k * step), sj = j + Math.round(ly / Math.hypot(lx, ly) * k * step);
        if (si < 0 || sj < 0 || si >= cw || sj >= ch) break; const rise = HT[sj * cw + si] - h - k * step / mm * .62; if (rise > 0) { sh = Math.min(sh, 1 - cl(rise / (.5 + k * .06)) * .9); } }   // longer, darker cast shadows with a softening edge (owner)
      const L = .34 + .9 * dif * sh;
      // a dull sheen on paint faces turned to the light
      const spec = Math.pow(Math.max(0, (-hx * lx - hy * ly + lz) / nl), 24) * 40 * sh;
      D[o * 4] = AL[o * 3] * L + spec; D[o * 4 + 1] = AL[o * 3 + 1] * L + spec; D[o * 4 + 2] = AL[o * 3 + 2] * L + spec * .9; D[o * 4 + 3] = 255;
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
    const M0 = (mk.left - cr.left) / mmC, M1 = (mk.right - cr.left) / mmC, N0 = (mk.top - cr.top) / mmC, N1 = (mk.bottom - cr.top) / mmC;
    const R = rng(11011);
    // the lap joint across, above the text on desktop (between letter and text on phones); the weld seam the other way
    const LAPY = long ? Math.max(30, U0 - 22) : (N1 + U0) / 2, SEAMX0 = long ? (M1 + T0) / 2 + 8 : Wm * .86;
    const rivets = []; for (let x = 10 + 12 * R(); x < Wm; x += 30 + 4 * (R() - .5)) { const k = R(), prev = rivets.length ? rivets[rivets.length - 1][3] : 0;
      rivets.push([x, LAPY - 14 + 1.2 * (R() - .5), R() < .3 ? 1 : 0, k < .1 && prev !== 3 ? 3 : k < .22 ? 2 : k < .42 ? 1 : 0]); }
    // the weld takes the place of the rivet just left of it (owner): that rivet goes, the seam runs through its spot
    let wi = -1; rivets.forEach((r, k) => { if (r[0] < SEAMX0 && (wi < 0 || r[0] > rivets[wi][0])) wi = k; });
    const SEAMX = wi >= 0 ? rivets[wi][0] : SEAMX0; if (wi >= 0) rivets.splice(wi, 1);
    // the first rivets on the left sit wholly in rust (owner: half-rusted ones got lost in the detail)
    for (let k = 0; k < Math.min(3, rivets.length); k++) if (rivets[k][3] !== 3) { rivets[k][2] = 1; rivets[k][3] = 0; }
    const blooms = [];
    for (let n = 0; n < 400 && blooms.length < (long ? 17 : 12); n++) { const x = Wm * R(), y = Hm * R(); blooms.push([x, y, (18 + 48 * R() ** 1.2) * (x > Wm * .5 ? 1.45 : 1), R() * 50]); }
    // owner: the top-left corner rusted right through, and more rust through the middle
    blooms.push([-10, -10, Math.min(Wm, Hm) * (long ? 1.6 : 1.05), 7], [Wm * .5, Hm * .5, Math.min(Wm, Hm) * .34, 13], [Wm * .4, Hm * .32, Math.min(Wm, Hm) * .22, 21], [Wm * .6, Hm * .7, Math.min(Wm, Hm) * .24, 29]);
    const patches = []; for (let k = 0; k < (long ? 3 : 2); k++) patches.push([Wm * R(), Hm * R(), 25 + 50 * R(), 18 + 35 * R(), (R() - .5) * .3, k * 3]);
    const HT = new Float32Array(cw * ch), AL = new Float32Array(cw * ch * 3), D = new Float32Array(cw * ch * 4);
    field({ cw, ch, mm, HT, AL, quiet, LAPY, SEAMX, rivets, blooms, patches: [] })   // patches off: dark boxes (owner);
    shade({ cw, ch, mm, HT, AL, D });
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch); for (let k = 0; k < D.length; k++) img.data[k] = D[k];
    x.putImageData(img, 0, 0);
    x.save(); x.scale(s * mmC, s * mmC);
    // rust runs: rain off each rivet and each bloom, down the card toward the scupper, thin and wavering
    // rust stains: on a flat deck water doesn't drip, it spreads and runs off slowly toward the scupper, so the rust it
    // carries leaves broad, soft, fan-shaped stains that fade out, with a darker tide edge where each puddle dried
    const run = (sx, sy, len, w, a) => { const dir = Math.PI / 2 + (R() - .5) * .5, wd = w * 3.2, N = Math.ceil(len / 1.2);
      for (let k = 0; k < N; k++) { const t = k / N, px = sx + Math.cos(dir) * len * t + 3 * vn(t * 3, sx, 81), py = sy + Math.sin(dir) * len * t;
        const ww = wd * (.5 + 1.2 * Math.sin(Math.PI * Math.min(1, t * 1.3))) * (.8 + .3 * R()), al = a * .1 * (1 - t) ** 1.6 * (.4 + .6 * (vn(sx + t * 6, sy, 82) * .5 + .5));
        x.beginPath(); x.ellipse(px, py, ww, ww * .7, dir, 0, TAU); x.fillStyle = `rgba(${88 + 25 * R() | 0},${52 + 10 * R() | 0},30,${al})`; x.fill(); }
      // the dried edge
      const ex = sx + Math.cos(dir) * len * .8, ey = sy + Math.sin(dir) * len * .8; x.beginPath(); x.ellipse(ex, ey, wd * 1.4, wd, dir, -1.2, 1.2);
      x.lineWidth = .5; x.strokeStyle = `rgba(90,40,18,${a * .5})`; x.stroke(); };
    for (const r of rivets) if (R() < .2) { const n = 1 + (R() * 2 | 0); for (let k = 0; k < n; k++) { R(); R(); R(); R(); } }   // rivet weeps: off (read as stains), draws kept
    for (const b of blooms) for (let k = 0; k < 0; k++) { const sx = b[0] + (R() - .5) * b[2], sy = b[1] + b[2] * .5; if (quiet(sx, sy + 20) > .2) continue; run(sx, sy, 20 + 70 * R(), 1.5 + 3 * R(), .12 + .1 * R()); }
    x.restore();
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .93)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g11", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
