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


  const pass = (P) => {
    const { cw, ch, mm, D, quiet, Wm, Hm } = P;
    for (let j = 0; j < ch; j++) {
      const ym = j / mm;
      for (let i = 0; i < cw; i++) {
        const xm = i / mm, o = (j * cw + i) * 4, q = quiet(xm, ym);
        // the water under the ice: navy where it's deep and the ice clearest, teal where light comes back up
        const deep = fbm(xm / 220 + 3, ym / 160, 4, 3), t = ss(-.45, .55, deep);
        let r = 7 + 26 * t, g = 26 + 72 * t, b = 40 + 78 * t;
        // milky veils frozen in at different depths, stretched along the way the sheet grew
        const veil = ss(.08, .6, fbm(xm / 70 + ym / 300, ym / 45, 5, 9)) * .3 + ss(.3, .7, fbm(xm / 25, ym / 18, 3, 12)) * .1;
        r += (150 - r) * veil * .55; g += (205 - g) * veil * .55; b += (215 - b) * veil * .55;
        // patches of the clearest ice go near black; light caught deep down glows turquoise in others
        const hole = ss(.15, .55, fbm(xm / 90 + 7, ym / 90, 3, 13)), glow = ss(.2, .7, fbm(xm / 55, ym / 75 + 4, 3, 14)) * (1 - hole);
        r *= 1 - .45 * hole; g *= 1 - .4 * hole; b *= 1 - .35 * hole;
        r += 10 * glow; g += 42 * glow; b += 40 * glow;
        // fine depth noise
        const n = 1 + .05 * fbm(xm / 4, ym / 4, 3, 15);
        r *= n; g *= n; b *= n;
        // pinhead bubbles: tiny bright points at random depths
        const hb = hs(i, j, 17);
        if (hb > .9992) { const k = .4 + .6 * hs(i, j, 18); r += 120 * k; g += 140 * k; b += 140 * k; }
        // snow flecks: crisp small patches blown along the surface, sparse, none behind the text
        const sn = fbm(xm / 9, ym / 6, 4, 21) + .45 * ss(.2, .8, fbm(xm / 140, ym / 140, 2, 23)) - .7 - .5 * q;
        if (sn > 0) { const k = ss(0, .12, sn) * (.55 + .45 * hs(i, j, 26)), L = 225 + 25 * (hs(i, j, 25) - .5); r += (L * .94 - r) * k; g += (L * .98 - g) * k; b += (L - b) * k; }
        // wind-blown snow dust in thin streaks, and faint skate/ wind scratches on the surface
        const sd = ss(.55, .8, vn((xm * .95 + ym * .3) / 40, (ym * .95 - xm * .3) / 2.2, 27) * .5 + .5) * ss(.1, .6, fbm(xm / 120, ym / 120, 2, 28)) * (1 - q) * (.5 + .5 * hs(i, j, 29));
        r += (200 - r) * sd * .35; g += (225 - g) * sd * .35; b += (230 - b) * sd * .35;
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
    const R = rng(10102);
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch), D = new Float32Array(cw * ch * 4);
    pass({ cw, ch, mm, D, quiet, Wm, Hm });
    for (let k = 0; k < D.length; k++) img.data[k] = D[k];
    x.putImageData(img, 0, 0);
    x.save(); x.scale(s * mmC, s * mmC); x.lineCap = "round"; x.lineJoin = "round";

    // ---- the crack network ----
    const cracks = [];   // each: points [x, y], plane width at each point, plane side (+1/-1), strength
    const walk = (sx, sy, a, len, kink, bend) => { const pts = [[sx, sy]]; let px = sx, py = sy, d = 0;
      while (d < len) { const st = kink * (.5 + R()); a += (R() - .5) * bend; px += Math.cos(a) * st; py += Math.sin(a) * st; d += st; pts.push([px, py]);
        if (px < -60 || py < -60 || px > Wm + 60 || py > Hm + 60) break; }
      return pts; };
    // where a new crack meets an old one it stops (cracks end on each other)
    const segHit = (ax, ay, bx, by) => { let best = null, bt = 1;
      for (const c of cracks) for (let k = 1; k < c.pts.length; k++) { const [cx, cy] = c.pts[k - 1], [dx, dy] = c.pts[k];
        const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(den) < 1e-9) continue;
        const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den;
        if (t > .02 && t < bt && u >= 0 && u <= 1) { bt = t; best = [ax + (bx - ax) * t, ay + (by - ay) * t]; } }
      return best; };
    const clip = pts => { const out = [pts[0]]; for (let k = 1; k < pts.length; k++) { const h = segHit(out[k - 1][0], out[k - 1][1], pts[k][0], pts[k][1]); if (h) { out.push(h); break; } out.push(pts[k]); } return out; };
    // long main cracks right across, two families of directions so they cross in big polygons
    const D0 = R() * Math.PI, diag = Math.hypot(Wm, Hm), main = Math.round(diag / 105) + 2;
    for (let k = 0; k < main; k++) {
      const a = D0 + (k % 2 ? Math.PI / 2 : 0) + (R() - .5) * .7, cx = Wm * R(), cy = Hm * R();
      const p1 = walk(cx, cy, a, diag, 35, .22), p2 = walk(cx, cy, a + Math.PI, diag, 35, .22);
      const pts = p2.reverse().concat(p1.slice(1));
      cracks.push({ pts, w: 10 + 34 * R(), side: R() < .5 ? 1 : -1, str: .8 + .2 * R() });
    }
    // secondary cracks: off a crack at an angle, ending on the next one they meet
    for (let k = 0; k < main * 5; k++) {
      const c = cracks[(R() * cracks.length) | 0], i = 1 + ((R() * (c.pts.length - 2)) | 0); if (!c.pts[i]) continue;
      const [px, py] = c.pts[i], [qx, qy] = c.pts[i - 1], base = Math.atan2(py - qy, px - qx), a = base + (R() < .5 ? 1 : -1) * (.5 + 1.1 * R());
      const pts = clip(walk(px + Math.cos(a) * .5, py + Math.sin(a) * .5, a, 40 + 260 * R(), 22, .3));
      if (pts.length > 1) cracks.push({ pts, w: 4 + 16 * R(), side: R() < .5 ? 1 : -1, str: .55 + .35 * R() });
    }
    // fine hairlines: short, faint, everywhere
    for (let k = 0; k < diag / 7; k++) { const a = R() * Math.PI * 2, pts = clip(walk(Wm * R(), Hm * R(), a, 15 + 90 * R(), 8, .35)); if (pts.length > 1) cracks.push({ pts, w: 0, side: 1, str: .25 + .3 * R() }); }

    // no crack is a ruler line: subdivide every crack into 1.5-3 mm pieces and let them wander a little (two scales)
    for (const c of cracks) { const out = [c.pts[0]], ph = R() * 99;
      for (let k = 1; k < c.pts.length; k++) { const [ax, ay] = c.pts[k - 1], [bx, by] = c.pts[k], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 2.2)), nx = -(by - ay) / (L || 1), ny = (bx - ax) / (L || 1);
        for (let q = 1; q <= n; q++) { const t = q / n, d = out.length, off = q === n ? 0 : 1.1 * vn(ph + d * .09, 3, 61) + .35 * (R() - .5);
          out.push([ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off]); } }
      c.pts = out; c.ph = R() * 99; }
    // how strongly each stretch of a crack shows: they fade in and out along their length
    const vis = (c, k) => .25 + .75 * ss(-.35, .45, vn(c.ph + k * .045, 7, 63));
    const qa = (px, py) => 1 - .78 * quiet(px, py);
    // 0) cracks deeper down in the ice: soft, wide, blue, no surface line (they give the ice its depth)
    for (let k = 0; k < diag / 40; k++) { const a = R() * TAU, pts = walk(Wm * R(), Hm * R(), a, 60 + 200 * R(), 30, .25);
      x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]));
      for (const [lw, al] of [[14, .025], [7, .035], [2.5, .05]]) { x.lineWidth = lw * (.6 + .8 * R()); x.strokeStyle = `rgba(120,200,215,${al})`; x.stroke(); } }
    // 1) each crack plane is a sheet going down at a slant, twisting as it runs: seen from above it is a ribbon on one
    //    side of the surface line, wide where the plane lies flat, pinched to a bright edge where it turns on edge, and
    //    the ribbon swaps sides where it twists through. It's drawn as many fine streaks along its length (the
    //    striations real fracture sheets have), so it reads frosted, not painted, and goes bright where they bunch up.
    for (const c of cracks) if (c.w > 0) {
      const n = c.pts.length, lam = 25 + 70 * R(), phi = R() * TAU, S = [0];
      for (let k = 1; k < n; k++) S.push(S[k - 1] + Math.hypot(c.pts[k][0] - c.pts[k - 1][0], c.pts[k][1] - c.pts[k - 1][1]));
      const NRM = c.pts.map((p, k) => { const a = c.pts[Math.max(0, k - 1)], b = c.pts[Math.min(n - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
      // the ribbon's signed width along the crack: a twisting plane, its width breathing on a longer scale too
      const OFF = S.map(sv => c.w * Math.cos(sv / lam + phi + .6 * vn(sv / 60, c.ph, 71)) * (.55 + .45 * (vn(sv / 90, c.ph, 72) * .5 + .5)));
      // the sheet itself: a faint milky fill between the surface line and the ribbon's edge, patchy along its length
      for (let k = 1; k < n; k++) { const a0 = c.pts[k - 1], a1 = c.pts[k], al = .2 * c.str * qa(a1[0], a1[1]) * vis(c, k) * (.45 + .55 * (vn(c.ph + S[k] / 14, 5, 75) * .5 + .5)); if (al < .01) continue;
        x.beginPath(); x.moveTo(a0[0], a0[1]); x.lineTo(a1[0], a1[1]); x.lineTo(a1[0] + NRM[k][0] * OFF[k], a1[1] + NRM[k][1] * OFF[k]); x.lineTo(a0[0] + NRM[k - 1][0] * OFF[k - 1], a0[1] + NRM[k - 1][1] * OFF[k - 1]); x.closePath();
        x.fillStyle = `rgba(190,228,238,${al})`; x.fill(); }
      const NS = Math.min(34, 8 + Math.round(c.w * 1.1));
      for (let q = 0; q <= NS; q++) {
        const u = q / NS, edge = u > .86 ? 1.8 : u < .06 ? 1.6 : 1, sa = (.06 + .1 * R()) * edge * c.str, lw = .3 + .6 * R(), wob = R() * 99;
        x.lineWidth = lw;
        // a streak runs in pieces: it starts and stops along the crack
        let on = false;
        for (let k = 0; k < n; k++) {
          const p = c.pts[k], o = OFF[k] * u + .5 * vn(wob + S[k] / 7, u * 9, 73), px = p[0] + NRM[k][0] * o, py = p[1] + NRM[k][1] * o;
          const live = vn(wob + S[k] / (10 + 25 * u), 2, 74) > -.6 && vis(c, k) > .25;
          if (live && !on) { x.beginPath(); x.moveTo(px, py); on = true; }
          else if (live) x.lineTo(px, py);
          if ((!live || k === n - 1) && on) { const al = sa * qa(px, py); x.strokeStyle = `rgba(${200 + 40 * u | 0},${232 + 16 * u | 0},${242 + 8 * u | 0},${al})`; x.stroke(); on = false; }
        }
      }
      // where the ribbon ends (the bottom of the plane) it frays into feathery hackles
      for (let k = 2; k < n - 2; k += 2) { if (R() > .5) continue; const p = c.pts[k], o = OFF[k], ex = p[0] + NRM[k][0] * o, ey = p[1] + NRM[k][1] * o, f = (2 + 6 * R()) * Math.sign(o || 1), al = .14 * c.str * qa(ex, ey) * vis(c, k);
        x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex + NRM[k][0] * f + (R() - .5) * 3, ey + NRM[k][1] * f + (R() - .5) * 3); x.lineWidth = .15; x.strokeStyle = `rgba(235,248,252,${al})`; x.stroke(); }
    }
    // 2) frost: tiny white crystals and bubbles caught in the ice everywhere, brighter and thicker near the cracks
    for (let k = 0; k < Wm * Hm / 160; k++) { const px = Wm * R(), py = Hm * R(), r0 = .12 + .4 * R() ** 3, al = (.15 + .45 * R()) * qa(px, py);
      x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fillStyle = `rgba(235,248,252,${al})`; x.fill(); }
    for (const c of cracks) if (c.w > 6) for (let k = 0; k < c.pts.length; k += 3) { if (R() > .35) continue; const p = c.pts[k], d = (R() - .5) * c.w * 1.6, nx = -(c.pts[Math.min(k + 1, c.pts.length - 1)][1] - p[1]), ny = c.pts[Math.min(k + 1, c.pts.length - 1)][0] - p[0], l = Math.hypot(nx, ny) || 1;
      const px = p[0] + nx / l * d, py = p[1] + ny / l * d; x.beginPath(); x.arc(px, py, .2 + .6 * R() ** 2, 0, TAU); x.fillStyle = `rgba(240,250,255,${(.3 + .5 * R()) * qa(px, py)})`; x.fill(); }
    // 3) the surface line: jagged, bright, a dark hair beside it; brighter where the plane under it is on edge
    for (const c of cracks) {
      const lw = c.w > 0 ? .3 + c.w * .01 : .18;
      for (let k = 1; k < c.pts.length; k++) { const [ax, ay] = c.pts[k - 1], [bx, by] = c.pts[k], al = qa((ax + bx) / 2, (ay + by) / 2) * c.str * vis(c, k);
        x.beginPath(); x.moveTo(ax + .25, ay + .25); x.lineTo(bx + .25, by + .25); x.lineWidth = lw * 1.3; x.strokeStyle = `rgba(0,16,26,${.3 * al})`; x.stroke();
        x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.lineWidth = lw * (.6 + .8 * vis(c, k * 3.1)); x.strokeStyle = `rgba(242,252,255,${(c.w > 0 ? .8 : .4) * al})`; x.stroke(); }
    }
    x.restore();
    // the sky's cold sheen across the surface, strongest from the upper right
    x.save(); x.scale(s, s);
    const gR = x.createLinearGradient(W, 0, W * .3, H); gR.addColorStop(0, "rgba(200,235,245,.12)"); gR.addColorStop(.5, "rgba(200,235,245,.03)"); gR.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gR; x.fillRect(0, 0, W, H); x.restore();
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g10", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
