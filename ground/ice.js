/* ---------- GROUND 10: lake ice (Dec 13, preview) ----------
   ?ground=10. The letter lies on black lake ice, seen from straight above at the letter's scale (sheet = 175 mm):
   - the ice: clear and black (deep water under it), a faint cloudiness at different depths, the odd pale band where
     it froze in layers;
   - trapped bubbles: methane frozen on its way up, stacks of flat white discs (each layer a winter night), the deeper
     ones fainter and bluer, plus trains of tiny round air bubbles;
   - cracks: long straight-ish pressure cracks seen as white planes going down into the dark (a bright line where the
     plane meets the surface, a feathered sheet beside it), finer branches off them;
   - the surface: skate and wind scratches, snow dust blown into drifts at the edges, rime sparkle.
   Canvas only (no svg, no canvas filter: CLAUDE.md §2b). */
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

  const pass = (P) => {
    const { cw, ch, mm, D, quiet, Wm, Hm, snowAt } = P;
    for (let j = 0; j < ch; j++) {
      const ym = j / mm;
      for (let i = 0; i < cw; i++) {
        const xm = i / mm, o = (j * cw + i) * 4;
        // black ice: deep water under it, clouded here and there at different depths
        const deep = fbm(xm / 140, ym / 140, 4, 3), cloud = ss(.05, .55, fbm(xm / 60 + 7, ym / 45, 4, 9)) * .55, band = ss(.82, .97, Math.abs(vn(xm / 260 + ym / 900, ym / 70, 17))) * .25;
        let r = 9 + 6 * deep, g = 22 + 9 * deep, b = 30 + 12 * deep;
        const c = cloud + band;
        r += (52 - r) * c * .35; g += (78 - g) * c * .35; b += (92 - b) * c * .35;
        // the light from above falls off the far (lower right) side a little
        const lv = .92 + .14 * ss(1.4, 0, xm / Wm + ym / Hm);
        r *= lv; g *= lv; b *= lv;
        // surface: fine wind scratches along one direction, a few crossing
        const sa = vn(xm / 70, ym / 70, 23) * 2.2, ca = Math.cos(sa), sa2 = Math.sin(sa), sc = Math.abs(vn((xm * ca + ym * sa2) / .45, (ym * ca - xm * sa2) / 25, 21));
        if (sc < .025) { const k = ss(.025, 0, sc) * .13 * ss(.55, .85, vn(xm / 30, ym / 30, 22) * .5 + .5); r += (170 - r) * k; g += (190 - g) * k; b += (200 - b) * k; }
        // fogged layers: clouds of pinhead bubbles frozen at one depth
        const fog = ss(.35, .75, fbm(xm / 25 + 3, ym / 25, 3, 27)) * (hs(i >> 1, j >> 1, 28) > .985 ? 1 : 0) * (1 - quiet(xm, ym));
        if (fog) { r += 40 * fog; g += 55 * fog; b += 62 * fog; }
        // snow dust blown into drifts at the edges, rime sparkle on it
        const sn = snowAt(xm, ym);
        if (sn > 0) {
          const gr = hs(i, j, 31), t = ss(0, 1.6, sn) * (.35 + .65 * ss(.2, .8, fbm(xm / 2.2, ym / 2.2, 3, 33) * .5 + .5 + .25 * ss(0, 1.6, sn))), L = 205 + 30 * fbm(xm / 3, ym / 3, 2, 34) + 30 * (gr - .5);
          r += (L * .92 - r) * t * .6; g += (L * .96 - g) * t * .6; b += (L - b) * t * .6;
          if (gr > .994 && t > .25) { r = g = b = 255; }
        } else if (hs(i, j, 35) > .9993 && quiet(xm, ym) < .5) { r += 120; g += 130; b += 140; }   // loose rime crystals
        D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255;
      }
    }
  };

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
    const M0 = (mk.left - cr.left) / mmC, M1 = (mk.right - cr.left) / mmC, N0 = (mk.top - cr.top) / mmC, N1 = (mk.bottom - cr.top) / mmC;
    const inMark = (x, y, p) => x > M0 - p && x < M1 + p && y > N0 - p && y < N1 + p;
    const R = rng(10101);
    // snow drifts: along the left and bottom edges, in tongues the wind combed out
    const snowAt = (xm, ym) => {
      // powder blown into a corner (bottom left), combed into streaks by the wind
      const e = Math.hypot(xm * .8, (Hm - ym) * 1.1), n = fbm(xm / 30, ym / 30, 4, 41) * 28 + fbm(xm / 7, ym / 7, 2, 43) * 6;
      const streak = ss(.2, .8, vn((xm * .9 - ym * .45) / 60, (ym * .9 + xm * .45) / 4, 45) * .5 + .5) * 30;
      return ((W > H ? 22 : 30) + n + streak - e) / 16 * (1 - quiet(xm, ym));
    };
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch), D = new Float32Array(cw * ch * 4);
    pass({ cw, ch, mm, D, quiet, Wm, Hm, snowAt });
    for (let k = 0; k < D.length; k++) img.data[k] = D[k];
    x.putImageData(img, 0, 0);
    x.save(); x.scale(s * mmC, s * mmC);   // from here on, 1 unit = 1 mm
    x.lineJoin = "miter"; x.lineCap = "round";

    // ---- bubbles first (they sit inside the ice, under the cracks' surface lines) ----
    const stack = (bx, by, depth, n, r0) => {
      // methane: a stack of flat discs, one per night, drifting a little as they rose; the deepest at the bottom of the stack
      let px = bx, py = by, rr = r0;
      for (let k = 0; k < n; k++) {
        const d = depth * (1 - k / n) * .8 + .2 * (1 - k / n), a = .2 + .75 * (1 - d), ex = rr * (.9 + .2 * R()), ey = rr * (.82 + .2 * R()), rot = R() * Math.PI;
        x.save(); x.translate(px, py); x.rotate(rot);
        // the disc: milky white, brighter rim where it's thickest, a darker hollow toward its middle
        const gd = x.createRadialGradient(-ex * .2, -ey * .25, ex * .1, 0, 0, ex);
        gd.addColorStop(0, `rgba(${215 - 50 * d | 0},${230 - 25 * d | 0},${240},${a * .3})`);
        gd.addColorStop(.8, `rgba(${228 - 50 * d | 0},${238 - 25 * d | 0},${246},${a * .4})`);
        gd.addColorStop(1, `rgba(${240 - 40 * d | 0},${247 - 20 * d | 0},${252},${a * .65})`);
        x.beginPath();
        // a disc isn't a perfect ellipse: its rim wobbles
        for (let q = 0; q <= 24; q++) { const t = q / 24 * TAU, w = 1 + .08 * Math.sin(t * 3 + k) + .05 * Math.sin(t * 5 + rot * 3); x.lineTo(Math.cos(t) * ex * w, Math.sin(t) * ey * w); }
        x.closePath(); x.fillStyle = gd; x.fill();
        x.lineWidth = .12 + .14 * (1 - d); x.strokeStyle = `rgba(248,252,255,${a * .95})`; x.stroke();
        // the light catches the upper-left lip
        x.beginPath(); x.ellipse(0, 0, ex * .94, ey * .94, 0, Math.PI * 1.05 - rot, Math.PI * 1.55 - rot); x.lineWidth = .22; x.strokeStyle = `rgba(255,255,255,${a * .8})`; x.stroke();
        x.restore();
        const da = R() * TAU, dd = rr * (.12 + .3 * R()); px += Math.cos(da) * dd; py += Math.sin(da) * dd; rr *= .8 + .35 * R();
      }
    };
    const bubbles = [];
    for (let n = 0; n < 900 && bubbles.length < (W > H ? 16 : 11); n++) {
      const bx = Wm * R(), by = Hm * R();
      if (quiet(bx, by) > .05 || inMark(bx, by, -10) || snowAt(bx, by) > .3 || bubbles.some(b => Math.hypot(b[0] - bx, b[1] - by) < 34)) continue;
      bubbles.push([bx, by]);
    }
    // deeper ones first, so the shallow ones lie over them
    const bl = bubbles.map(b => [b[0], b[1], R()]).sort((p, q) => q[2] - p[2]);
    for (const [bx, by, d] of bl) { const m = 1 + (R() * 4 | 0);   // a seep sends up several columns side by side
      for (let q = 0; q < m; q++) { const qa = R() * TAU, qd = q ? 5 + 9 * R() : 0, qx = bx + Math.cos(qa) * qd, qy = by + Math.sin(qa) * qd;
        if (quiet(qx, qy) > .05) continue; stack(qx, qy, Math.min(1, d + (q ? .2 * R() : 0)), 3 + (R() * 8 | 0), (q ? 1.5 + 4 * R() : 3 + 7 * R()) * (1 - d * .4)); } }
    // trains of tiny round air bubbles rising in strings
    for (let n = 0; n < 40; n++) {
      let bx = Wm * R(), by = Hm * R(); if (quiet(bx, by) > .05 || snowAt(bx, by) > 0) continue;
      const d = R(), a = R() * TAU, len = 6 + 30 * R();
      for (let k = 0; k < len; k++) {
        bx += Math.cos(a) * (.8 + .9 * R()); by += Math.sin(a) * (.8 + .9 * R());
        const r = .15 + .45 * R() * (1 - d * .5), al = .25 + .5 * (1 - d);
        x.beginPath(); x.arc(bx, by, r, 0, TAU); x.fillStyle = `rgba(190,215,230,${al * .35})`; x.fill();
        x.lineWidth = .12; x.strokeStyle = `rgba(240,250,255,${al})`; x.stroke();
      }
    }

    // ---- cracks: white planes going down into the black ----
    const crack = (pts, w, bright) => {
      // the plane: a feathered sheet on one side of the line, fading as it goes down (we see it slanting)
      for (let k = 1; k < pts.length; k++) {
        const [ax, ay] = pts[k - 1], [bx, by] = pts[k], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w * pts[k][2], ny = dx / L * w * pts[k][2];
        const gp = x.createLinearGradient((ax + bx) / 2, (ay + by) / 2, (ax + bx) / 2 + nx, (ay + by) / 2 + ny);
        gp.addColorStop(0, `rgba(230,242,250,${.6 * bright})`); gp.addColorStop(.3, `rgba(180,212,228,${.24 * bright})`); gp.addColorStop(1, "rgba(120,170,200,0)");
        x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.lineTo(bx + nx * pts[k][3], by + ny * pts[k][3]); x.lineTo(ax + nx * pts[k - 1][3], ay + ny * pts[k - 1][3]); x.closePath();
        x.fillStyle = gp; x.fill();
        // feather lines inside the plane: the fracture's hackles
        if (w > 3) for (let q = 0; q < L / .9; q++) { const t = q / (L / .9), sx = ax + dx * t, sy = ay + dy * t, f = .3 + .7 * R();
          x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + nx * f + dx / L * f * 1.4, sy + ny * f + dy / L * f * 1.4); x.lineWidth = .14; x.strokeStyle = `rgba(235,245,252,${.35 * bright * R()})`; x.stroke(); }
      }
      // the surface line: crisp, a dark twin on the shadow side
      x.beginPath(); pts.forEach(([px, py], k) => k ? x.lineTo(px, py) : x.moveTo(px, py));
      x.lineWidth = .55; x.strokeStyle = `rgba(0,8,14,${.5 * bright})`; x.save(); x.translate(.35, .35); x.stroke(); x.restore();
      x.lineWidth = .32; x.strokeStyle = `rgba(242,250,255,${.9 * bright})`; x.stroke();
    };
    const path = (sx, sy, a, len, step, wig) => { const pts = []; let px = sx, py = sy;
      for (let d = 0; d <= len; d += step) { pts.push([px, py, (R() < .5 ? 1 : 1) * (.5 + .5 * R()), .7 + .6 * R()]); a += (R() - .5) * wig; px += Math.cos(a) * step; py += Math.sin(a) * step; }
      return pts; };
    // long pressure cracks across the sheet, avoiding the text's middle (they may pass under the letter)
    const big = W > H ? 3 : 2;
    for (let c = 0, tries = 0; c < big && tries < 200; tries++) {
      const edge = R(), a0 = R() * TAU;
      const sx = edge < .5 ? Wm * R() : (R() < .5 ? 0 : Wm), sy = edge < .5 ? (R() < .5 ? 0 : Hm) : Hm * R();
      const a = Math.atan2(Hm / 2 - sy, Wm / 2 - sx) + (R() - .5) * 1.2 + 0 * a0, pts = path(sx, sy, a, Math.hypot(Wm, Hm) * (.5 + .5 * R()), 10 + 14 * R(), .22);
      if (pts.some(p => quiet(p[0], p[1]) > .4)) continue;
      crack(pts, 8 + 10 * R(), 1);
      // branches
      for (let b = 0; b < 4; b++) { const p = pts[1 + (R() * (pts.length - 2) | 0)], ba = Math.atan2(pts[pts.length - 1][1] - pts[0][1], pts[pts.length - 1][0] - pts[0][0]) + (R() < .5 ? 1 : -1) * (.6 + .6 * R());
        const bp = path(p[0], p[1], ba, 15 + 45 * R(), 3 + 3 * R(), .5).filter(q => quiet(q[0], q[1]) < .4); if (bp.length > 1) crack(bp, 1.5 + 3 * R(), .7); }
      c++;
    }
    // short star cracks round a few points (a stone thrown on it once)
    for (let n = 0, made = 0; n < 200 && made < 1; n++) {
      const sx = Wm * R(), sy = Hm * R(); if (quiet(sx, sy) > 0 || inMark(sx, sy, 15) || snowAt(sx, sy) > 0) continue;
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + (R() - .5) * .6; crack(path(sx, sy, a, 8 + 22 * R(), 2 + 2 * R(), .3), 1.5 + 2 * R(), .85); }
      x.beginPath(); x.arc(sx, sy, 1.6, 0, TAU); x.fillStyle = "rgba(235,245,250,.75)"; x.fill(); made++;
    }
    x.restore();
    // the low sun: one broad cold sheen across the ice from the upper left
    x.save(); x.scale(s, s);
    const gR = x.createLinearGradient(0, 0, W * .6, H); gR.addColorStop(0, "rgba(190,220,240,.10)"); gR.addColorStop(.4, "rgba(190,220,240,.03)"); gR.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gR; x.fillRect(0, 0, W, H); x.restore();
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g10", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
