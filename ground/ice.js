/* ---------- GROUND 10: lake ice (Dec 13, round 2, after the owner's Baikal photo) ----------
   ?ground=10. The letter lies on clear Baikal-style ice, seen from straight above at the letter's scale (sheet = 175 mm):
   - the ice: clear and deep, the water under it navy to teal, milky veils frozen in at different depths, the odd
     pinhead bubble;
   - cracks: a network of long, mostly straight cracks (kinked, crossing, ending on each other), each a fracture plane
     going down at a slant, seen from above as a milky turquoise-white sheet beside a bright hairline, striated with
     hackles; the ice beside a crack is lit paler; fine hairline cracks between them;
   - the surface: a few crisp flecks of snow, a cold sheen.
   Behind the text the planes are faint so the white ink reads. Canvas only (no svg, no canvas filter: CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 10) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-10");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const TAU = Math.PI * 2;


  // Round 5 (owner: "not computer"): nothing here is a stroked line. The cracks are rasterised as seed points, a
  // distance transform finds the nearest crack for every pixel, and each pixel is shaded from that: the surface trace,
  // the fracture plane going down beside it (bright at the trace, fading as it goes deeper), the shattered rim. No dots.
  const draw = () => {
    const W = card.clientWidth, H = card.clientHeight; if (W < 50 || H < 50) return;
    const s = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * s), ch = Math.round(H * s);
    const cr = card.getBoundingClientRect(), mk = card.querySelector(".mark").getBoundingClientRect();
    const mmC = Math.max(.7, mk.width * (4 / 5.2) / 175), mm = mmC * s, Wm = W / mmC, Hm = H / mmC;
    let t0 = 1e9, t1 = -1e9, u0 = 1e9, u1 = -1e9; const rg = document.createRange(), tw = document.createTreeWalker(card.querySelector(".mark + div"), NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (!n.textContent.trim()) continue; rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 2) { t0 = Math.min(t0, q.left - cr.left); t1 = Math.max(t1, q.right - cr.left); u0 = Math.min(u0, q.top - cr.top); u1 = Math.max(u1, q.bottom - cr.top); } }
    const T0 = t0 / mmC, T1 = t1 / mmC, U0 = u0 / mmC, U1 = u1 / mmC;
    const quiet = (xm, ym) => { const dx = Math.max(T0 - 8 - xm, 0, xm - T1 - 8), dy = Math.max(U0 - 8 - ym, 0, ym - U1 - 8); return Math.max(0, 1 - Math.hypot(dx, dy) / 30); };
    const R = rng(10105);

    // ---- crack layout (mm): long cracks that curve gently and kink now and then, branches that end on other cracks ----
    const cracks = [];
    const walk = (sx, sy, a, len, st0, bend) => { const pts = [[sx, sy]]; let px = sx, py = sy, d = 0, turn = 0;
      while (d < len) { const st = st0 * (.7 + .6 * R()); turn = turn * .7 + (R() - .5) * bend; a += turn * .3; if (R() < .035) a += (R() - .5) * .7;
        px += Math.cos(a) * st; py += Math.sin(a) * st; d += st; pts.push([px, py]); if (px < -40 || py < -40 || px > Wm + 40 || py > Hm + 40) break; }
      return pts; };
    const segHit = (ax, ay, bx, by) => { let best = null, bt = 1;
      for (const c of cracks) for (let k = 1; k < c.pts.length; k++) { const [cx, cy] = c.pts[k - 1], [dx, dy] = c.pts[k];
        const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(den) < 1e-9) continue;
        const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den;
        if (t > .02 && t < bt && u >= 0 && u <= 1) { bt = t; best = [ax + (bx - ax) * t, ay + (by - ay) * t]; } }
      return best; };
    const clip = pts => { const out = [pts[0]]; for (let k = 1; k < pts.length; k++) { const h = segHit(out[k - 1][0], out[k - 1][1], pts[k][0], pts[k][1]); if (h) { out.push(h); break; } out.push(pts[k]); } return out; };
    const diag = Math.hypot(Wm, Hm), D0 = R() * Math.PI, main = Math.round(diag / 170) + 2;
    for (let k = 0; k < main; k++) { const a = D0 + (k % 2 ? Math.PI / 2 : 0) + (R() - .5) * .8, cx = Wm * R(), cy = Hm * R();
      const p1 = walk(cx, cy, a, diag, 6, .07), p2 = walk(cx, cy, a + Math.PI, diag, 6, .07);
      cracks.push({ pts: p2.reverse().concat(p1.slice(1)), w: 14 + 30 * R(), str: .9 + .1 * R(), lw: .35 + .25 * R(), line: 1 }); }
    for (let k = 0; k < main * 3; k++) { const c = cracks[(R() * cracks.length) | 0], i = 1 + ((R() * (c.pts.length - 2)) | 0); if (!c.pts[i]) continue;
      const [px, py] = c.pts[i], [qx, qy] = c.pts[i - 1], a = Math.atan2(py - qy, px - qx) + (R() < .5 ? 1 : -1) * (.6 + .9 * R());
      const pts = clip(walk(px + Math.cos(a) * .4, py + Math.sin(a) * .4, a, 40 + 240 * R(), 5, .09));
      if (pts.length > 2) cracks.push({ pts, w: 3 + 9 * R(), str: .4 + .3 * R(), lw: .15 + .12 * R(), line: 1 }); }
    for (let k = 0; k < diag / 16; k++) { const pts = clip(walk(Wm * R(), Hm * R(), R() * TAU, 12 + 70 * R(), 3, .12)); if (pts.length > 2) cracks.push({ pts, w: 1 + 2 * R(), str: .15 + .2 * R(), lw: .1 + .05 * R(), line: 1 }); }
    // planes deep down with no surface trace: they only show as a soft pale sheet
    for (let k = 0; k < diag / 90; k++) cracks.push({ pts: walk(Wm * R(), Hm * R(), R() * TAU, 50 + 160 * R(), 6, .12), w: 10 + 14 * R(), str: .2 + .15 * R(), lw: 0, line: 0 });

    // ---- seeds: every crack sampled every half pixel, each sample carries the plane's state there ----
    let SX = [], SY = [], NX = [], NY = [], OF = [], ST = [], LW = [];
    for (const c of cracks) {
      const ph = R() * 99, lam = 20 + 60 * R(), phi = R() * TAU; let sAcc = 0;
      // fine roughness on the trace (fractures wander at the sub-mm scale)
      for (let k = 1; k < c.pts.length; k++) {
        const [ax, ay] = c.pts[k - 1], [bx, by] = c.pts[k], L = Math.hypot(bx - ax, by - ay); if (L < 1e-6) continue;
        const tx = (bx - ax) / L, ty = (by - ay) / L, n = Math.max(1, Math.ceil(L * mm * 2));
        for (let q = 0; q < n; q++) { const sv = sAcc + L * q / n, jit = .22 * vn(ph + sv / 1.3, 1, 81) + .1 * vn(ph + sv / .4, 2, 82);
          const px = (ax + (bx - ax) * q / n - ty * jit) * mm, py = (ay + (by - ay) * q / n + tx * jit) * mm;
          // the plane twists as it runs: its width swings through zero (on edge) and changes side
          const off = c.w * Math.cos(sv / lam + phi + .8 * vn(sv / 50, ph, 83)) * (.5 + .5 * (vn(sv / 80, ph, 84) * .5 + .5));
          const vis = .3 + .7 * ss(-.4, .5, vn(ph + sv / 45, 7, 85)) * (c.line ? 1 : ss(0, 30, sv) * ss(0, 30, (c.len || 1e9)));
          SX.push(px); SY.push(py); NX.push(-ty); NY.push(tx); OF.push(off * mm); ST.push(c.str * vis); LW.push(c.lw * mm); }
        sAcc += L; }
    }
    const NS = SX.length; SX = Float32Array.from(SX); SY = Float32Array.from(SY); NX = Float32Array.from(NX); NY = Float32Array.from(NY); OF = Float32Array.from(OF); ST = Float32Array.from(ST); LW = Float32Array.from(LW);

    // ---- nearest-seed distance transform (two raster passes, 8 neighbours) ----
    const NI = new Int32Array(cw * ch).fill(-1), DD = new Float32Array(cw * ch).fill(1e12);
    for (let k = 0; k < NS; k++) { const i = SX[k] | 0, j = SY[k] | 0; if (i < 0 || j < 0 || i >= cw || j >= ch) continue; const o = j * cw + i, dx = i + .5 - SX[k], dy = j + .5 - SY[k], d2 = dx * dx + dy * dy;
      if (d2 < DD[o]) { DD[o] = d2; NI[o] = k; } }
    const tryN = (o, i, j, o2) => { const k = NI[o2]; if (k < 0) return; const dx = i + .5 - SX[k], dy = j + .5 - SY[k], d2 = dx * dx + dy * dy; if (d2 < DD[o]) { DD[o] = d2; NI[o] = k; } };
    for (let j = 0; j < ch; j++) { for (let i = 0; i < cw; i++) { const o = j * cw + i;
        if (i > 0) tryN(o, i, j, o - 1); if (j > 0) { tryN(o, i, j, o - cw); if (i > 0) tryN(o, i, j, o - cw - 1); if (i < cw - 1) tryN(o, i, j, o - cw + 1); } }
      for (let i = cw - 2; i >= 0; i--) tryN(j * cw + i, i, j, j * cw + i + 1); }
    for (let j = ch - 1; j >= 0; j--) { for (let i = cw - 1; i >= 0; i--) { const o = j * cw + i;
        if (i < cw - 1) tryN(o, i, j, o + 1); if (j < ch - 1) { tryN(o, i, j, o + cw); if (i < cw - 1) tryN(o, i, j, o + cw + 1); if (i > 0) tryN(o, i, j, o + cw - 1); } }
      for (let i = 1; i < cw; i++) tryN(j * cw + i, i, j, j * cw + i - 1); }

    // ---- the planes, splatted per crack (a nearest-crack partition cut them into wedges where two cracks met) ----
    const PL = new Float32Array(cw * ch);
    for (let k = 0; k < NS; k++) { const off = OF[k], aw = Math.abs(off); if (aw < .5) continue; const sg = off > 0 ? 1 : -1, dx = NX[k] * sg, dy = NY[k] * sg, n = aw * 1.2, st = ST[k], deepP = LW[k] === 0;
      for (let t = deepP ? -n : 0; t <= n; t += .8) { const i = (SX[k] + dx * t) | 0, j = (SY[k] + dy * t) | 0; if (i < 0 || j < 0 || i >= cw || j >= ch) continue;
        const u = t / aw, v = (deepP ? Math.exp(-3 * u * u) : Math.exp(-2.4 * u)) * st, o = j * cw + i; if (v > PL[o]) PL[o] = v; } }
    // fill the gaps where the splat rays fan out on the outside of a bend: a 3x3 max, then a small box blur
    { const T = new Float32Array(cw * ch);
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { let m = 0; for (let b = -1; b <= 1; b++) { const jj = j + b; if (jj < 0 || jj >= ch) continue; for (let a = -1; a <= 1; a++) { const ii = i + a; if (ii < 0 || ii >= cw) continue; const v = PL[jj * cw + ii]; if (v > m) m = v; } } T[j * cw + i] = m; }
      const rB = 2; for (let j = 0; j < ch; j++) { let acc = 0; const row = j * cw; for (let i = -rB; i < cw; i++) { if (i + rB < cw) acc += T[row + i + rB]; if (i - rB - 1 >= 0) acc -= T[row + i - rB - 1]; if (i >= 0) PL[row + i] = acc / (2 * rB + 1); } }
      for (let i = 0; i < cw; i++) { let acc = 0; for (let j = -rB; j < ch; j++) { if (j + rB < ch) acc += PL[(j + rB) * cw + i]; if (j - rB - 1 >= 0) acc -= PL[(j - rB - 1) * cw + i]; if (j >= 0) T[j * cw + i] = acc / (2 * rB + 1); } }
      PL.set(T); }
    // ---- the pixel pass ----
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch), P = img.data;
    for (let j = 0; j < ch; j++) { const ym = j / mm;
      for (let i = 0; i < cw; i++) { const xm = i / mm, o = j * cw + i, q = quiet(xm, ym), qa = 1 - .7 * q;
        // the water under clear ice: near black, a little green-blue, lighter where the bottom comes up
        const deep = fbm(xm / 260 + 3, ym / 200, 4, 3), t = ss(-.5, .6, deep);
        let r = 6 + 26 * t, g = 30 + 62 * t, b = 48 + 66 * t;
        // light scattered back from deep in the ice: very soft, broad
        const glow = ss(.1, .8, fbm(xm / 120, ym / 150 + 4, 3, 14)); r += 6 * glow; g += 26 * glow; b += 24 * glow;
        // a frosty haze on the surface in broad patches, like the photo's paler stretches
        { const hz = ss(.15, .85, fbm(xm / 110 + 9, ym / 55, 4, 15)) * .2 * qa; r += (150 - r) * hz; g += (196 - g) * hz; b += (206 - b) * hz; }
        // the fracture planes under the surface: bright where they meet the surface, fading as they go down; their deep
        // edge isn't a line, it dissolves unevenly (hackles), and the sheet itself is mottled
        { const v = PL[o]; if (v > .01) { const f = .6 + .9 * (fbm(xm / 1.8, ym / 1.8, 3, 91) * .5 + .5), pl = v * ss(.05 * f, .14 * f, v) * (.6 + .4 * fbm(xm / 3.5, ym / 3.5, 3, 92)) * qa, a = cl(pl * .85);
          r += (178 - r) * a; g += (218 - g) * a; b += (224 - b) * a; } }
        // the cracks
        const k = NI[o];
        if (k >= 0) {
          const vx = i + .5 - SX[k], vy = j + .5 - SY[k], d = Math.sqrt(DD[o]), side = vx * NX[k] + vy * NY[k], off = OF[k], aw = Math.abs(off), st = ST[k] * qa;
          // the fracture plane: on the side it leans to, brightest at the trace, fading as it goes down into the ice;
          // its far edge isn't a line, it dissolves (hackles), so the fade is noisy there
          // a thin rim of shattered ice both sides of the trace, and the trace itself
          const lw = LW[k], edge = lw > 0 ? 1 - aw / (aw + 6 * mm) : 0;
          const rim = lw > 0 ? Math.exp(-d / (.9 * mm)) * .25 : 0;
          const tr = lw > 0 ? ss(lw * (1 + 1.2 * edge), lw * .2, d) * (.7 + .3 * vn(xm / .7, ym / .7, 93)) : 0;
          const a1 = cl(rim * st), a2 = cl(tr * st * 1.1);
          r += (165 - r) * a1; g += (220 - g) * a1; b += (228 - b) * a1;
          r += (238 - r) * a2; g += (250 - g) * a2; b += (252 - b) * a2;
        }
        // wind-packed snow on the surface: irregular crisp patches, sparse, none behind the text
        const sn = fbm(xm / 11, ym / 7, 5, 21) + .5 * ss(.2, .8, fbm(xm / 140, ym / 140, 2, 23)) - .67 - .6 * q;
        if (sn > 0) { const kk = ss(0, .09, sn) * (.75 + .25 * fbm(xm / .8, ym / .8, 2, 26)); r += (226 - r) * kk; g += (234 - g) * kk; b += (238 - b) * kk; }
        // the sky's sheen on the surface, a little uneven (the surface isn't optically flat)
        const sh = (.02 + .06 * (1 - (xm / Wm * .6 + ym / Hm * .4))) * (.8 + .4 * fbm(xm / 60, ym / 60, 2, 31));
        r += (200 - r) * sh; g += (230 - g) * sh; b += (240 - b) * sh;
        const pp = o * 4; P[pp] = r; P[pp + 1] = g; P[pp + 2] = b; P[pp + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g10", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
