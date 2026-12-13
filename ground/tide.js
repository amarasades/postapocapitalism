/* ---------- GROUND 12: tide line (Dec 13, preview) ----------
   ?ground=12. The letter washed up on a beach, seen from straight above at the letter's scale (sheet = 175 mm):
   - sand: dry and pale above the tide line, pocked by the wind; wet and dark below it, ripple marks the last tide
     left, a glassy sheen where water still stands in the troughs, the foam edge of the last wave;
   - the wrack line: what the sea left where it turned: dried weed (strands and bladderwrack), shell pieces, sea glass
     worn frosty, a frayed end of blue polypropylene rope, a bleached bottle cap, splinters of driftwood;
   - a gull walked across the wet sand.
   On phones the sea is at the top (the wrack runs between the letter and the text), on wider screens at the bottom.
   Dark ink (the sand is light). Canvas only (no svg, no canvas filter: CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 12) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-12");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const TAU = Math.PI * 2;

  // sand: height (mm) and wetness, then lit
  const field = (P) => {
    const { cw, ch, mm, HT, WT, tideY, sea, foamY, quiet } = P;
    for (let j = 0; j < ch; j++) {
      const ym = j / mm;
      for (let i = 0; i < cw; i++) {
        const xm = i / mm, o = j * cw + i, ty = tideY(xm), sd = (ym - ty) * sea;   // > 0: seaward of the wrack
        const wet = ss(-4, 10, sd + 4 * fbm(xm / 20, ym / 20, 3, 3));
        // ripple marks on the wet side: crests along the shore, wavering, ~45 mm apart, asymmetric (steep landward face)
        const ph = (sd + 6 * fbm(xm / 70, ym / 70, 3, 5) + 2 * vn(xm / 15, ym / 15, 6)) / 44 + xm * .002;
        const fr = ph - Math.floor(ph), rip = (fr < .7 ? ss(0, .7, fr) : ss(1, .7, fr)) * 1.6 * ss(0, 30, sd) * (1 - .7 * quiet(xm, ym));
        // dry side: wind pocks and a faint drift
        const wr = (xm * .8 + ym * .6) / 9 + 2 * fbm(xm / 50, ym / 50, 2, 8), wfr = wr - Math.floor(wr);
        const dry = (1 - wet) * (.12 * fbm(xm / 6, ym / 6, 3, 9) + .35 * fbm(xm / 40, ym / 25, 2, 10) + .1 * (wfr < .75 ? wfr / .75 : (1 - wfr) / .25) * ss(-.2, .4, fbm(xm / 90, ym / 90, 2, 7)));
        // grains: the fine roughness every sand has
        const gr = .03 * (hs(i, j, 11) - .5) + .03 * vn(xm / .6, ym / .6, 12);
        HT[o] = rip + dry + gr;
        // water still standing in the troughs; the foam line of the last wave
        const pool = wet * ss(.35, .1, fr) * ss(20, 60, sd) * ss(.1, .5, fbm(xm / 50, ym / 50, 2, 13) + .3);
        WT[o] = wet + pool * 2;
      }
    }
  };
  const shade = (P) => {
    const { cw, ch, mm, HT, WT, D, quiet } = P, lx = -.6, ly = -.6, lz = .53;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const o = j * cw + i, xm = i / mm, ym = j / mm;
      const hx = (HT[o + (i < cw - 1 ? 1 : 0)] - HT[o - (i > 0 ? 1 : 0)]) * mm * .5, hy = (HT[o + (j < ch - 1 ? cw : 0)] - HT[o - (j > 0 ? cw : 0)]) * mm * .5;
      const nl = Math.hypot(hx * 2, hy * 2, 1), dif = Math.max(0, (-hx * 2 * lx - hy * 2 * ly + lz) / nl);
      const w = Math.min(WT[o], 1), pool = Math.max(0, WT[o] - 1) / 2;
      // dry sand: warm pale; wet: darker and cooler; a fleck of shell or dark mineral here and there
      const tint = .96 + .08 * fbm(xm / 80, ym / 80, 2, 21), f = hs(i, j, 22);
      let r = (206 - 80 * w) * tint, g = (188 - 76 * w) * tint, b = (154 - 62 * w) * tint;
      if (f > .9) { const k0 = hs(i, j, 24); r *= .9 + .2 * k0; g *= .9 + .2 * k0; b *= .88 + .24 * k0; }
      if (f > .985) { const k = hs(i, j, 23); if (k < .5) { r *= .55; g *= .55; b *= .6; } else { r += 35; g += 32; b += 30; } }
      let L = .5 + .62 * dif;
      // wet sand shines: a broad sheen from the sky, strongest where water stands
      const spec = Math.pow(Math.max(0, (-hx * 2 * lx - hy * 2 * ly + lz) / nl), 6) * (30 * w + 60 * pool);
      r = r * L + spec; g = g * L + spec * 1.02; b = b * L + spec * 1.06;
      if (pool > 0) { r += (150 - r) * pool * .35; g += (158 - g) * pool * .35; b += (160 - b) * pool * .35; }
      // keep the text's ground calm and a touch lighter
      const q = quiet(xm, ym); r += (214 - r) * q * .08; g += (198 - g) * q * .08; b += (166 - b) * q * .08;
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
    const M0 = (mk.left - cr.left) / mmC, M1 = (mk.right - cr.left) / mmC, N0 = (mk.top - cr.top) / mmC, N1 = (mk.bottom - cr.top) / mmC;
    const R = rng(12121);
    // the wrack line: below the text on wide screens (sea below), between letter and text on phones (sea above)
    const sea = long ? 1 : -1, base = long ? Hm * .5 : (N1 + U0) / 2 - 4, slope = long ? Hm * .55 / (Wm * .48) : 0;
    const tideY = xm => base + slope * xm + 7 * fbm(xm / 120, 1, 3, 31) + 3 * vn(xm / 25, 2, 32);
    const XMAX = long ? (Hm - base) / slope : Wm;
    const foamY = xm => tideY(xm) + sea * (30 + 8 * vn(xm / 60, 3, 33));
    const HT = new Float32Array(cw * ch), WT = new Float32Array(cw * ch), D = new Float32Array(cw * ch * 4);
    field({ cw, ch, mm, HT, WT, tideY, sea, foamY, quiet });
    shade({ cw, ch, mm, HT, WT, D, quiet });
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch); for (let k = 0; k < D.length; k++) img.data[k] = D[k];
    x.putImageData(img, 0, 0);
    x.save(); x.scale(s * mmC, s * mmC); x.lineCap = "round"; x.lineJoin = "round";
    const SH = [1.2, 1.4];   // shadow offset (light from the upper left)
    const shadowed = (fn, a = .28) => { x.save(); x.translate(SH[0], SH[1]); x.globalAlpha = a; fn("rgba(40,28,14,1)"); x.restore(); fn(null); };

    // the foam edge of the last wave: a lacy line of tiny bubbles with a wet darker band behind it
    for (let xm = 0; xm < Wm; xm += .6) {
      const fy = foamY(xm), lace = vn(xm / 6, 4, 41) * .5 + .5;
      x.fillStyle = "rgba(90,74,54,.05)"; x.fillRect(xm, fy - (sea > 0 ? 0 : 6), .6, 6);
      for (let k = 0; k < 3 * lace; k++) { const by = fy + sea * (R() * 3 + (R() < .3 ? R() * 6 : 0)), br = .25 + .6 * R();
        x.beginPath(); x.arc(xm + R() * .6, by, br, 0, TAU); x.fillStyle = `rgba(250,248,242,${.35 + .4 * R()})`; x.fill();
        x.lineWidth = .1; x.strokeStyle = "rgba(120,110,95,.25)"; x.stroke(); }
    }

    // gull tracks across the wet sand: three toes forward, webbed, a pace ~55 mm, a slight zigzag
    { let px = Wm * (long ? .02 : .1), py = tideY(px) + sea * 70, a = long ? Math.atan(slope) - .1 : .1;
      for (let k = 0; k < 30 && px < Wm && py < Hm + 20; k++) {
        const side = k % 2 ? 1 : -1, fx = px + Math.sin(a) * 6 * side, fy = py + Math.cos(a) * 6 * side * -1;
        if (quiet(fx, fy) < .1 && !(fx > M0 && fx < M1 && fy > N0 && fy < N1)) {
          x.save(); x.translate(fx, fy); x.rotate(a + side * .12);
          // the print: a pressed web between three toes, each toe a dented line with a claw mark
          x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(10, -9, 22, -11); x.quadraticCurveTo(20, 0, 24, 0); x.quadraticCurveTo(20, 1, 22, 11); x.quadraticCurveTo(10, 9, 0, 0);
          x.fillStyle = "rgba(70,55,38,.12)"; x.fill();
          for (const t of [[22, -11], [24, 0], [22, 11]]) { x.beginPath(); x.moveTo(0, 0); x.lineTo(t[0], t[1]); x.lineWidth = 1.8; x.strokeStyle = "rgba(60,46,30,.2)"; x.stroke();
            x.beginPath(); x.moveTo(.6, .6); x.lineTo(t[0] + .6, t[1] + .6); x.lineWidth = .6; x.strokeStyle = "rgba(255,245,225,.25)"; x.stroke(); }
          x.beginPath(); x.ellipse(0, 0, 2.5, 2, 0, 0, TAU); x.fillStyle = "rgba(60,46,30,.28)"; x.fill();
          x.restore(); }
        px += Math.cos(a) * 55; py += Math.sin(a) * 55; a += (R() - .5) * .15;
      } }

    // ---- the wrack: built along the tide line, kept off the text and the letter ----
    const ok = (px, py, pad) => py > 0 && py < Hm && quiet(px, py) < (long ? .02 : .45);
    // weed: dried strands (dark olive-brown, crisp, curling), laid along the line
    for (let k = 0; k < XMAX / 4; k++) {
      const px = XMAX * R(), py = tideY(px) + (R() - .5) * 14; if (!ok(px, py, 4)) continue;
      const len = 10 + 40 * R(), a0 = (R() - .5) * .8 + (R() < .5 ? 0 : Math.PI), wd = .5 + 1.4 * R(), dry = R();
      const col = `rgb(${50 + 45 * dry | 0},${42 + 30 * dry | 0},${24 + 14 * dry | 0})`;
      const pts = []; let qx = px, qy = py, a = a0; for (let d = 0; d < len; d += 1.5) { pts.push([qx, qy]); a += (R() - .5) * .5; qx += Math.cos(a) * 1.5; qy += Math.sin(a) * 1.5; }
      shadowed(c => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.lineWidth = wd; x.strokeStyle = c || col; x.stroke();
        if (!c) { x.lineWidth = wd * .3; x.strokeStyle = "rgba(200,180,120,.25)"; x.save(); x.translate(-.2, -.2); x.stroke(); x.restore(); } }, .22);
    }
    // bladderwrack: a forked frond with paired air bladders, dried dark
    const wrack = (px, py, sc, rot) => { x.save(); x.translate(px, py); x.rotate(rot); x.scale(sc, sc);
      const br = (L, d) => { if (d > 3) return; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .5, 1.5, L, 0); x.lineWidth = 4.2 - d * .7; x.stroke();
        // the bladders
        if (d > 0) for (const sd of [-1, 1]) { x.beginPath(); x.ellipse(L * .55, sd * 2.4, 2.6, 1.8, 0, 0, TAU); x.fill(); }
        x.save(); x.translate(L, 0); for (const sd of [-1, 1]) { x.save(); x.rotate(sd * .45); br(L * .72, d + 1); x.restore(); } x.restore(); };
      x.fillStyle = x.strokeStyle; br(22, 0); x.restore(); };
    for (let k = 0, n = 0; k < 40 && n < (long ? 4 : 2); k++) { const px = XMAX * R(), py = tideY(px) + (R() - .5) * 8; if (!ok(px, py, 30)) continue; n++;
      const sc = .7 + .5 * R(), rot = R() * TAU;
      x.save(); x.translate(SH[0], SH[1]); x.strokeStyle = "rgba(40,28,14,.25)"; wrack(px, py, sc, rot); x.restore();
      x.strokeStyle = `rgb(${46 + 20 * R() | 0},${38 + 10 * R() | 0},${20})`; wrack(px, py, sc, rot);
      x.save(); x.translate(-.35, -.35); x.globalAlpha = .25; x.strokeStyle = "rgb(170,150,90)"; wrack(px, py, sc * .98, rot); x.restore(); }
    // shell pieces: broken cockle and mussel, ridged, pale or blue-black
    for (let k = 0, n = 0; k < 300 && n < XMAX / 9; k++) {
      const px = XMAX * R(), py = tideY(px) + (R() - .5) * 22; if (!ok(px, py, 3)) continue; n++;
      const r0 = 1.5 + 5 * R() ** 2, mus = R() < .3, rot = R() * TAU, pts = [];
      const N = 7 + (R() * 5 | 0); for (let q = 0; q < N; q++) { const t = q / N * TAU * (mus ? .55 : .7) + rot; pts.push([px + Math.cos(t) * r0 * (.7 + .3 * R()), py + Math.sin(t) * r0 * (.7 + .3 * R())]); }
      pts.push([px + Math.cos(rot - .3) * r0 * .2, py + Math.sin(rot - .3) * r0 * .2]);
      const col = mus ? `rgb(${40 + 20 * R() | 0},${44 + 20 * R() | 0},${62 + 20 * R() | 0})` : `rgb(${226 + 20 * R() | 0},${214 + 20 * R() | 0},${196 + 20 * R() | 0})`;
      shadowed(c => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = c || col; x.fill(); }, .3);
      // ridges radiating from the hinge, and a lit edge
      x.save(); x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.clip();
      for (let q = 0; q < 9; q++) { const t = rot + q / 9 * 4.4; x.beginPath(); x.moveTo(pts[N][0], pts[N][1]); x.lineTo(pts[N][0] + Math.cos(t) * r0 * 1.4, pts[N][1] + Math.sin(t) * r0 * 1.4);
        x.lineWidth = .25; x.strokeStyle = mus ? "rgba(140,150,190,.35)" : "rgba(150,120,95,.35)"; x.stroke(); }
      const gg = x.createLinearGradient(px - r0, py - r0, px + r0, py + r0); gg.addColorStop(0, "rgba(255,255,255,.35)"); gg.addColorStop(1, "rgba(0,0,0,.18)"); x.fillStyle = gg; x.fillRect(px - r0, py - r0, r0 * 2, r0 * 2);
      x.restore();
    }
    // sea glass: worn frosty pebbles, green, brown, white, one rare blue
    for (let k = 0, n = 0; k < 200 && n < (long ? 7 : 4); k++) {
      const px = XMAX * R(), py = tideY(px) + (R() - .5) * 26; if (!ok(px, py, 6)) continue; n++;
      const c = [[120, 170, 120], [140, 90, 40], [225, 235, 230], [120, 170, 120], [60, 110, 170]][R() < .07 ? 4 : (R() * 4 | 0)];
      const rx = 3 + 4 * R(), ry = rx * (.55 + .35 * R()), rot = R() * Math.PI;
      shadowed(col => { x.beginPath(); x.ellipse(px, py, rx, ry, rot, 0, TAU); x.fillStyle = col || `rgba(${c[0]},${c[1]},${c[2]},.82)`; x.fill(); }, .25);
      const gg = x.createRadialGradient(px - rx * .3, py - ry * .4, .2, px, py, rx); gg.addColorStop(0, "rgba(255,255,255,.55)"); gg.addColorStop(.5, "rgba(255,255,255,.12)"); gg.addColorStop(1, "rgba(0,0,0,.12)");
      x.beginPath(); x.ellipse(px, py, rx, ry, rot, 0, TAU); x.fillStyle = gg; x.fill();
      // light through the glass lands on the sand beside it
      x.beginPath(); x.ellipse(px + rx * .6, py + ry * .9, rx * .5, ry * .35, rot, 0, TAU); x.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},.25)`; x.fill();
    }
    // driftwood splinters, silver-grey, grain along them
    for (let k = 0, n = 0; k < 60 && n < (long ? 4 : 2); k++) { const px = XMAX * R(), py = tideY(px) + (R() - .5) * 16; if (!ok(px, py, 10)) continue; n++;
      const L = 15 + 35 * R(), w = 2 + 3 * R(), rot = (R() - .5) * .9;
      x.save(); x.translate(px, py); x.rotate(rot);
      const sh = () => { x.beginPath(); x.moveTo(0, -w / 2); x.lineTo(L * .7, -w * .55); x.lineTo(L, -w * .1); x.lineTo(L * .8, w * .5); x.lineTo(0, w / 2); x.lineTo(-1.5, 0); x.closePath(); };
      x.save(); x.translate(SH[0], SH[1]); sh(); x.fillStyle = "rgba(40,28,14,.3)"; x.fill(); x.restore();
      sh(); const gw = x.createLinearGradient(0, -w / 2, 0, w / 2); gw.addColorStop(0, "#c9c3b6"); gw.addColorStop(1, "#8c8478"); x.fillStyle = gw; x.fill();
      x.save(); sh(); x.clip(); for (let q = 0; q < 6; q++) { const yy = -w / 2 + w * R(); x.beginPath(); x.moveTo(0, yy); x.lineTo(L, yy + (R() - .5)); x.lineWidth = .2; x.strokeStyle = "rgba(80,70,60,.45)"; x.stroke(); } x.restore();
      x.restore(); }
    // the rope end: blue polypropylene, three strands laid together, unlaid and frayed at the end
    for (let k = 0; k < 80; k++) { const px = XMAX * (.15 + .7 * R()), py = tideY(px) + (R() - .5) * 6; if (!ok(px, py, 25)) continue;
      const a = (R() - .5) * .6 + (R() < .5 ? 0 : Math.PI), L = 45 + 25 * R(), rr = 3.2;
      const at = t => [px + Math.cos(a) * t + 3 * Math.sin(t / 14) * -Math.sin(a), py + Math.sin(a) * t + 3 * Math.sin(t / 14) * Math.cos(a)];
      // shadow
      x.beginPath(); for (let t = 0; t <= L; t += 1) { const p = at(t); t ? x.lineTo(p[0] + SH[0], p[1] + SH[1]) : x.moveTo(p[0] + SH[0], p[1] + SH[1]); } x.lineWidth = rr * 2; x.strokeStyle = "rgba(40,28,14,.25)"; x.stroke();
      // the strands: twisted lobes
      for (let t = 0; t < L; t += 1.1) { const p = at(t), q2 = at(t + 1.1), ang = Math.atan2(q2[1] - p[1], q2[0] - p[0]);
        const ph = (t / 3.3) % 1, off = (ph - .5) * rr * 1.6;
        x.save(); x.translate(p[0], p[1]); x.rotate(ang);
        x.beginPath(); x.ellipse(0, off, 1.9, rr * .55, .9, 0, TAU);
        const lit = .55 + .45 * Math.cos(ph * TAU); x.fillStyle = `rgb(${30 + 50 * lit | 0},${80 + 70 * lit | 0},${120 + 80 * lit | 0})`; x.fill();
        x.restore(); }
      // the frayed end: fibres fanning out, bleached paler
      const e = at(L); for (let q = 0; q < 40; q++) { const fa = a + (R() - .5) * 1.4, fl = 4 + 14 * R(); x.beginPath(); x.moveTo(e[0], e[1]);
        x.quadraticCurveTo(e[0] + Math.cos(fa) * fl * .5 + (R() - .5) * 3, e[1] + Math.sin(fa) * fl * .5 + (R() - .5) * 3, e[0] + Math.cos(fa) * fl, e[1] + Math.sin(fa) * fl);
        x.lineWidth = .18 + .2 * R(); x.strokeStyle = `rgba(${90 + 80 * R() | 0},${150 + 60 * R() | 0},${190 + 50 * R() | 0},.75)`; x.stroke(); }
      break; }
    // a bleached bottle cap, on its back, sand in it
    for (let k = 0; k < 80; k++) { const px = XMAX * R(), py = tideY(px) + (R() - .5) * 18; if (!ok(px, py, 12)) continue;
      x.beginPath(); x.arc(px + SH[0], py + SH[1], 7, 0, TAU); x.fillStyle = "rgba(40,28,14,.3)"; x.fill();
      x.beginPath(); x.arc(px, py, 7, 0, TAU); x.fillStyle = "#e9e4d6"; x.fill();
      for (let q = 0; q < 36; q++) { const t = q / 36 * TAU; x.beginPath(); x.moveTo(px + Math.cos(t) * 6.2, py + Math.sin(t) * 6.2); x.lineTo(px + Math.cos(t) * 7, py + Math.sin(t) * 7); x.lineWidth = .35; x.strokeStyle = "rgba(150,140,120,.6)"; x.stroke(); }
      const gi = x.createRadialGradient(px + 1, py + 1, 1, px, py, 6); gi.addColorStop(0, "#d9cfb9"); gi.addColorStop(.8, "#c7bba0"); gi.addColorStop(1, "#9e9278");
      x.beginPath(); x.arc(px, py, 5.6, 0, TAU); x.fillStyle = gi; x.fill();
      for (let q = 0; q < 40; q++) { const t = R() * TAU, d = R() * 5; x.fillStyle = R() < .5 ? "rgba(160,140,105,.8)" : "rgba(230,215,185,.8)"; x.fillRect(px + Math.cos(t) * d, py + Math.sin(t) * d, .35, .35); }
      break; }
    x.restore();
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g12", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
