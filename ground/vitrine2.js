/* ---------- GROUND 7: the museum vitrine, made more realistic (owner, Dec 6: "I really like this version actually.
   I just want to see what you will do when I tell you to make it more realistic.") ----------
   ?ground=7. Same design and composition as ?ground=2 (a glass case on a white plinth seen from above and a little in
   front, a felt bed with a warm spot on the letter, the small label lying on the lid near its front-right corner, a
   dark polished concrete floor; phones get 56px top padding for the lid). What's new is the physics:
   - floor: polished concrete at the letter's scale (sheet = 175 mm): salt-and-pepper fines and a few cut aggregate
     stones, trowel clouds, soft blurred reflections of the ceiling lights, the plinth reflected below its front face,
     ambient occlusion at the base and a soft contact shadow thrown front-right (light from the upper left);
   - plinth: painted MDF (fine roller texture, eased edges with a lit lip), the front face in shade, darker toward
     the floor, its top darkened along the foot of the glass walls;
   - bed: felt (fuzzy mottling + stray fibres), a spot pool with a warmer centre and a soft penumbra, shade and a
     faint caustic line along the walls the light comes through;
   - glass (its own canvas OVER the 3D letter): Fresnel (the near-grazing side walls reflect more than the lid, the
     lid more toward the far side), low-iron green seen only through the thickness at the edges, silicone-bonded
     corners (no posts), reflections of the gallery's ceiling (a track with spots and a long light, each with a faint
     ghost from the lid's underside), dust caught in the light, two fingerprints and a wipe on the front edge;
   - label: a printed card with paper tooth and a hairline contact shadow on the lid, its shadow far below on the bed.
   Per-pixel 2D canvas + canvas shapes, no svg, no canvas filter (CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 7) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-7");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hs = (i, j, c) => { let h = (i * 374761393 + j * 668265263 + c * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, c), b = hs(i + 1, j, c), d = hs(i, j + 1, c), e = hs(i + 1, j + 1, c); return 2 * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) - 1; };
  const fbm = (x, y, o, c) => { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, c + i); a *= .5; f *= 2.07; } return t; };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  // nearest jittered point in a unit grid: its id, its distance, its centre
  const cell = (x, y, c, o) => { const gx = Math.floor(x), gy = Math.floor(y); let d1 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const px = gx + i + hs(gx + i, gy + j, c), py = gy + j + hs(gx + i, gy + j, c + 1), d = (px - x) ** 2 + (py - y) ** 2;
      if (d < d1) { d1 = d; o.id = hs(gx + i, gy + j, c + 2); o.dx = x - px; o.dy = y - py; } }
    o.d = Math.sqrt(d1); return o; };
  // signed distance to an axis-aligned box [x0,y0,x1,y1]
  const sdb = (X, Y, b) => { const dx = Math.max(b[0] - X, X - b[2]), dy = Math.max(b[1] - Y, Y - b[3]); return dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy); };
  let ov = null;
  const overlay = () => { if (!ov) { ov = document.createElement("canvas"); ov.className = "vitrine"; ov.setAttribute("aria-hidden", "true"); card.append(ov); }
    const s = Math.min(devicePixelRatio || 1, 2); ov.width = Math.round(card.clientWidth * s); ov.height = Math.round(card.clientHeight * s); return ov; };

  const draw = () => {
    const t00 = performance.now();
    const W = card.clientWidth, H = card.clientHeight; if (W < 50 || H < 50) return;
    const s = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * s), ch = Math.round(H * s), long = W >= H;
    const cr = card.getBoundingClientRect(), mk = card.querySelector(".mark").getBoundingClientRect();
    const mmC = Math.max(.7, mk.width * (4 / 5.2) / 175);
    // the text's real line boxes: the floor's sheen and reflections stay off them
    let t0 = 1e9, t1 = -1e9, u0 = 1e9, u1 = -1e9; const rg = document.createRange(), tw = document.createTreeWalker(card.querySelector(".mark + div"), NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (!n.textContent.trim()) continue; rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 2) { t0 = Math.min(t0, q.left - cr.left); t1 = Math.max(t1, q.right - cr.left); u0 = Math.min(u0, q.top - cr.top); u1 = Math.max(u1, q.bottom - cr.top); } }
    const quiet = (X, Y) => { const dx = Math.max(t0 - 16 - X, 0, X - t1 - 16), dy = Math.max(u0 - 16 - Y, 0, Y - u1 - 16); return Math.max(0, 1 - Math.hypot(dx, dy) / 60); };

    // ---- the case, as ground 2 builds it: the eye is over a point VP well below the case on screen, so the lid (nearer
    // the eye) is the bed pushed away from VP; bed B, lid T, plinth top P, plinth front face down to the floor ----
    const SX = mk.left + mk.width / 2 - cr.left, SY = mk.top + mk.height / 2 - cr.top;
    const hw = mk.width * .41, hh = mk.height * .41, vx = SX, vy = SY + mk.height * 2.4, K = long ? 1.075 : 1.05, Kf = .93;
    const at = (px, py, k2) => [vx + (px - vx) * k2, vy + (py - vy) * k2];
    const B = [SX - hw, SY - hh, SX + hw, SY + hh];
    const cB = [[B[0], B[1]], [B[2], B[1]], [B[2], B[3]], [B[0], B[3]]], cT = cB.map(([px, py]) => at(px, py, K));
    const P = [B[0] - 14, B[1] - 14, B[2] + 14, B[3] + 14];
    const cF = [[P[0], P[3]], [P[2], P[3]], at(P[2], P[3], Kf), at(P[0], P[3], Kf)];
    const yF = cF[2][1], fh = yF - P[3];                                    // the front face's bottom edge and height on screen
    const F = [at(P[0], P[1], Kf)[0], at(P[0], P[1], Kf)[1], cF[2][0], yF];  // the plinth's footprint on the floor
    const SR = Math.min(hw, hh) * 1.02;                                     // the spot's pool radius on the bed
    const spx = SX - hw * .04, spy = SY - hh * .05;                         // a hair up-left: the lamp is up-left

    const c = document.createElement("canvas"); c.width = cw; c.height = ch; const x = c.getContext("2d");
    const img = x.createImageData(cw, ch), d = img.data, o1 = {}, o2 = {};
    // ceiling lights reflected in the polished floor: soft, stretched toward the eye (blurred, polished not mirror)
    const fl = long ? [[W * .05, H * .02, 150, 60, .2], [W * .62, H * .06, 260, 70, .1], [W * .96, H * .5, 120, 160, .08]]
                    : [[W * .08, H * .02, 90, 50, .16], [W * .95, H * .3, 70, 130, .08], [W * .15, H * .99, 120, 60, .1]];
    // the floor's slow terms (trowel clouds, uneven polish) on a coarse grid, read back bilinearly: a third of the time
    const G = 4, gw = Math.ceil(cw / G) + 2, gh = Math.ceil(ch / G) + 2, LF = new Float32Array(gw * gh), SF = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const X = i * G / s, Y = j * G / s, mx = X / mmC, my = Y / mmC;
      LF[j * gw + i] = fbm(X / 220, Y / 170, 4, 3) * .14 + fbm(mx / 10, my / 10, 3, 5) * .05; SF[j * gw + i] = 1 + .5 * fbm(X / 40, Y / 40, 2, 31); }
    const bil = (A, i, j) => { const fx = i / G, fy = j / G, i0 = fx | 0, j0 = fy | 0, u = fx - i0, v = fy - j0, k0 = j0 * gw + i0;
      return (A[k0] * (1 - u) + A[k0 + 1] * u) * (1 - v) + (A[k0 + gw] * (1 - u) + A[k0 + gw + 1] * u) * v; };
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const X = i / s, Y = j / s, mx = X / mmC, my = Y / mmC, o = 4 * (j * cw + i);
      let r, g, b;
      const inTop = X >= P[0] && X <= P[2] && Y >= P[1] && Y <= P[3];
      let inFace = false, fu = 0;
      if (!inTop && Y > P[3] && Y <= yF) { fu = (Y - P[3]) / fh; const xl = P[0] + (cF[3][0] - P[0]) * fu, xr = P[2] + (cF[2][0] - P[2]) * fu; inFace = X >= xl && X <= xr; }
      if (inTop && X >= B[0] && X <= B[2] && Y >= B[1] && Y <= B[3]) {
        // ---- the felt bed ----
        const fz = fbm(mx / 1.3, my / 1.3, 3, 41) * .07 + vn(mx * 1.9, my * 1.9, 43) * .045 + (hs(i, j, 45) - .5) * .07 + fbm(mx / 14, my / 14, 3, 47) * .05;
        const rr = Math.hypot((X - spx) / SR, (Y - spy) / (SR * .97)) + fbm(X / 60, Y / 60, 2, 49) * .04;
        const pool = ss(1.08, .55, rr), core = ss(.75, 0, rr);
        let L = .62 + .78 * pool + .22 * core;
        // the walls: shade along the foot of each, deeper in the corners; the glass the light comes through (left, back)
        // throws a soft shadow with a faint caustic line at its edge
        const el = X - B[0], er = B[2] - X, et = Y - B[1], eb = B[3] - Y, e = Math.min(el, er, et, eb);
        L *= 1 - .3 * Math.exp(-e / (2.2 * mmC)) - .12 * Math.exp(-(Math.min(el, et) + Math.min(er, eb) * .3) / (9 * mmC));
        L *= 1 - .07 * ss(14 * mmC, 3 * mmC, el) - .06 * ss(14 * mmC, 3 * mmC, et);
        L += .05 * (Math.exp(-(((el - 12 * mmC) / (1.4 * mmC)) ** 2)) * ss(0, 40, et) + Math.exp(-(((et - 12 * mmC) / (1.4 * mmC)) ** 2)) * ss(0, 40, el)) * pool;
        L *= 1 + fz;
        // warm in the hot centre, cooler grey out of the pool
        r = 70 * L * (1 + .07 * core); g = 64 * L * (1 + .01 * core); b = 58 * L * (1 - .08 * core);
      } else if (inTop) {
        // ---- the plinth top: matt painted MDF, roller texture, eased front lip ----
        const tex = vn(mx * 1.4, my * 1.4, 51) * .012 + (hs(i, j, 53) - .5) * .018 + fbm(mx / 9, my / 9, 2, 55) * .012;
        const dB = sdb(X, Y, B), lx = (X - P[0]) / (P[2] - P[0]), ly = (Y - P[1]) / (P[3] - P[1]);
        let L = .95 - .06 * lx - .05 * ly + tex;
        L *= 1 - .28 * Math.exp(-dB / (1.2 * mmC)) - .1 * Math.exp(-dB / (5 * mmC));                 // occlusion at the glass's foot
        if (X > B[2] || Y > B[3]) L *= 1 - .07 * Math.exp(-dB / (8 * mmC));                         // the case's faint shadow, front-right
        L += .05 * Math.exp(-Math.hypot(X - SX, Y - SY) / (hw * 1.4));                                // spill from the spot
        const lip = P[3] - Y; L += .1 * Math.exp(-lip / .9) - .05 * Math.exp(-(((lip - 2.2) / 1) ** 2));  // the eased front edge catches the light
        const sl = X - P[0]; L += .05 * Math.exp(-sl / .9);                                            // the left edge too
        r = 238 * L; g = 234 * L; b = 226 * L;
      } else if (inFace) {
        // ---- the plinth's front face: in shade, lit a little from the floor's bounce at the bottom, occluded where it meets it ----
        const tex = vn(mx * 1.4, my * 1.4, 51) * .012 + (hs(i, j, 53) - .5) * .018;
        const xl = P[0] + (cF[3][0] - P[0]) * fu, xr = P[2] + (cF[2][0] - P[2]) * fu, fx = (X - xl) / (xr - xl);
        let L = .8 - .2 * fu ** .8 - .09 * fx + .04 * Math.exp(-fx * 8) + tex;
        L -= .16 * Math.exp(-(yF - Y) / (2.5 * mmC)) + .05 * Math.exp(-(yF - Y) / (9 * mmC));
        L += .06 * Math.exp(-(Y - P[3]) / 1.1);                                                         // the eased top edge
        L -= .04 * Math.exp(-(xr - X) / 2) - .03 * Math.exp(-(X - xl) / 2);
        r = 226 * L; g = 222 * L; b = 214 * L;
      } else {
        // ---- the floor: dark polished concrete ----
        const q = quiet(X, Y);
        // trowel clouds and the slab's slow tone
        let L = 1 + bil(LF, i, j) + fbm(mx / 3, my / 3, 2, 9) * .02;
        // salt and pepper: the sand ground flat by the polishing, mostly grey, some pale, some dark
        cell(mx / 1.1, my / 1.1, 11, o1);
        const gr = .22 + .2 * hs(Math.floor(o1.id * 977), 1, 13) + .08 * vn(mx * 2.3, my * 2.3, 15);
        if (o1.d < gr) { const t = o1.id; L *= t < .22 ? .9 : t > .88 ? 1.13 : 1 + (t - .55) * .06; }
        // a few cut aggregate stones (polished flat: tone and a rim, no relief)
        cell(mx / 8 + vn(mx / 3, my / 3, 17) * .14, my / 8 + vn(mx / 3 + 9, my / 3, 19) * .14, 21, o2);
        const sr = .14 + .14 * o2.id + .06 * vn(mx / 1.1, my / 1.1, 23) + .04 * vn(mx * 1.3, my * 1.3, 29);
        if (o2.id > .8 && o2.d < sr) { const k2 = hs(Math.floor(o2.id * 7919), 2, 25), e2 = ss(sr, sr * .75, o2.d); L *= 1 + ((k2 < .5 ? -.09 : .07 + .05 * k2) + vn(mx / 1.4, my / 1.4, 27) * .025) * e2; }
        L += (hs(i, j, 7) - .5) * .03;
        let R2 = 58 * L, G2 = 57 * L, B2 = 55 * L;
        // polish: reflections of the ceiling lights, very soft, kept off the text
        let sh = 0; for (const [lx2, ly2, ax, ay, a2] of fl) sh += a2 * Math.exp(-(((X - lx2) / ax) ** 2 + ((Y - ly2) / ay) ** 2));
        sh *= bil(SF, i, j);                                                       // the polish isn't even
        // the plinth reflected below its front face: blurred, fading with distance
        const dy = Y - yF;
        if (dy > 0 && dy < fh * 1.3) { const blur = 2 + dy * .35, hx = ss(F[0] - blur, F[0] + blur, X) * ss(F[2] + blur, F[2] - blur, X);
          sh += .2 * hx * Math.pow(1 - dy / (fh * 1.3), 1.6) * (.85 + .3 * fbm(X / 30, Y / 12, 2, 33)); }
        sh *= 1 - .8 * q;
        R2 += 150 * sh; G2 += 146 * sh; B2 += 140 * sh;
        // the plinth's occlusion and its soft shadow, thrown front-right by the light from the upper left
        const dF = sdb(X, Y, F), dS = sdb(X - 22 * mmC, Y - 6 * mmC, [F[0] + 8, F[1], F[2], F[3] - 4]);
        const occ = 1 - .55 * Math.exp(-Math.max(dF, 0) / (1.6 * mmC)) - .25 * Math.exp(-Math.max(dF, 0) / (10 * mmC)) - .32 * (1 - ss(-10 * mmC, 26 * mmC, dS));
        R2 *= occ; G2 *= occ; B2 *= occ;
        r = R2; g = G2; b = B2;
      }
      // the room's light: brighter toward the upper left, falling off to the far corner
      const lx = X / W, ly = Y / H, Lg = 1.07 - .12 * Math.hypot(lx * .8, ly * 1.1) - .07 * Math.pow(Math.max(Math.abs(lx - .5) * 2, Math.abs(ly - .5) * 2), 6);
      d[o] = r * Lg; d[o + 1] = g * Lg; d[o + 2] = b * Lg; d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // stray fibres on the felt: short curled hairs, lighter in the pool
    { const R = rng(61); x.save(); x.scale(s, s); x.beginPath(); x.rect(B[0], B[1], B[2] - B[0], B[3] - B[1]); x.clip(); x.lineCap = "round";
      const n = Math.round((B[2] - B[0]) * (B[3] - B[1]) / (mmC * mmC) * .25);
      for (let k = 0; k < n; k++) { const px = B[0] + R() * (B[2] - B[0]), py = B[1] + R() * (B[3] - B[1]), a = R() * 6.283, len = (.8 + 2.2 * R()) * mmC, bend = (R() - .5) * 2.4;
        const pool = ss(1.1, .5, Math.hypot((px - spx) / SR, (py - spy) / SR)), lt = R() < .55;
        x.strokeStyle = lt ? `rgba(255,236,210,${(.018 + .04 * pool) * (.5 + R())})` : `rgba(15,10,8,${.04 + .04 * R()})`; x.lineWidth = Math.max(.35, (.12 + .15 * R()) * mmC) ;
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + bend) * len * .6, py + Math.sin(a + bend) * len * .6, px + Math.cos(a) * len, py + Math.sin(a) * len); x.stroke(); }
      x.restore(); }
    card.style.backgroundImage = `url(${c.toDataURL("image/jpeg", .92)})`; card.style.backgroundSize = `${W}px ${H}px`;

    // ---- the glass case, ON TOP of the letter ----
    const ovc = overlay(), y = ovc.getContext("2d"); y.clearRect(0, 0, ovc.width, ovc.height); y.save(); y.scale(s, s);
    const poly = (pts) => { y.beginPath(); pts.forEach((p2, n) => n ? y.lineTo(p2[0], p2[1]) : y.moveTo(p2[0], p2[1])); y.closePath(); };
    const lerp = (a, b2, t) => [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t];
    const tg = Math.max(1.6, 2.6 * mmC * (long ? 1 : .8));                                          // glass thickness on screen
    // the walls seen near grazing reflect the room: back and sides (the front one comes after the lid)
    const wall = (n, a1, a2, tint) => { const a = cB[n], b2 = cB[(n + 1) % 4], c2 = cT[(n + 1) % 4], d2 = cT[n]; poly([a, b2, c2, d2]);
      const gr2 = y.createLinearGradient(...lerp(a, b2, .5), ...lerp(d2, c2, .5));
      gr2.addColorStop(0, `rgba(${tint},${a1})`); gr2.addColorStop(.6, `rgba(${tint},${(a1 + a2) / 2})`); gr2.addColorStop(1, `rgba(${tint},${a2})`); y.fillStyle = gr2; y.fill();
      // the same wall, its far end catches a ceiling light
      const gl = y.createLinearGradient(...a, ...b2); gl.addColorStop(0, "rgba(255,255,255,0)"); gl.addColorStop(.25, "rgba(255,255,255,.07)"); gl.addColorStop(.45, "rgba(255,255,255,0)"); gl.addColorStop(1, "rgba(255,255,255,0)");
      poly([a, b2, c2, d2]); y.fillStyle = gl; y.fill(); };
    wall(0, .05, .1, "205,222,218"); wall(1, .07, .16, "200,218,214"); wall(3, .09, .19, "214,228,224");
    // the walls' feet on the bed: light piped through the glass shows green at the bottom edge, with a dark contact line
    const foot = (a, b2) => { y.lineCap = "butt"; y.strokeStyle = "rgba(10,14,12,.35)"; y.lineWidth = 1; y.beginPath(); y.moveTo(...a); y.lineTo(...b2); y.stroke();
      y.strokeStyle = "rgba(118,170,148,.2)"; y.lineWidth = tg * .6; y.beginPath(); y.moveTo(...a); y.lineTo(...b2); y.stroke(); };
    foot(cB[0], cB[1]); foot(cB[1], cB[2]); foot(cB[3], cB[0]);
    // silicone-bonded corners: one pane's green edge butted to the other's face, a thin clear bead in the angle, a glint up top
    const corner = (n, front) => { const a = cB[n], b2 = cT[n], dx = b2[0] - a[0], dy = b2[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const side = n === 0 || n === 3 ? 1 : -1, w = tg * (front ? 1.1 : .9);
      poly([[a[0], a[1]], [b2[0], b2[1]], [b2[0] + nx * w * side, b2[1] + ny * w * side], [a[0] + nx * w * side, a[1] + ny * w * side]]);
      const gg = y.createLinearGradient(a[0], a[1], a[0] + nx * w * side, a[1] + ny * w * side); gg.addColorStop(0, "rgba(52,96,80,.42)"); gg.addColorStop(.5, "rgba(120,168,148,.22)"); gg.addColorStop(1, "rgba(190,214,204,.1)");
      y.fillStyle = gg; y.fill();
      y.strokeStyle = "rgba(225,232,228,.22)"; y.lineWidth = .7; y.beginPath(); y.moveTo(a[0] - nx * .7 * side, a[1] - ny * .7 * side); y.lineTo(b2[0] - nx * .7 * side, b2[1] - ny * .7 * side); y.stroke();
      const gs = lerp(a, b2, .72), ge = lerp(a, b2, .97); y.strokeStyle = "rgba(255,255,255,.5)"; y.lineWidth = .8; y.beginPath(); y.moveTo(...gs); y.lineTo(...ge); y.stroke(); };
    corner(0, false); corner(1, false);

    // ---- the lid ----
    const xs = cT.map(p2 => p2[0]), ys = cT.map(p2 => p2[1]), lx0 = Math.min(...xs), ly0 = Math.min(...ys), lw = Math.max(...xs) - lx0, lh = Math.max(...ys) - ly0;
    poly(cT); y.save(); y.clip();
    // transmission: a breath of low-iron tint; Fresnel: reflects more toward the far (top) side, seen more obliquely
    y.fillStyle = "rgba(200,226,218,.025)"; y.fillRect(lx0, ly0, lw, lh);
    const fr = y.createLinearGradient(0, ly0, 0, ly0 + lh); fr.addColorStop(0, "rgba(225,232,236,.075)"); fr.addColorStop(.45, "rgba(225,232,236,.025)"); fr.addColorStop(1, "rgba(225,232,236,.01)"); y.fillStyle = fr; y.fillRect(lx0, ly0, lw, lh);
    // the gallery ceiling, reflected: two long linear lights of the ceiling grid, soft-ended, each with a fainter ghost
    // from the lid's underside offset by the glass's thickness. Placed up and left, off the letter's middle.
    { const lc = document.createElement("canvas"); lc.width = Math.ceil(lw * s); lc.height = Math.ceil(lh * s); const z = lc.getContext("2d"); z.scale(s, s); z.translate(-lx0, -ly0);
      const ang = long ? -.52 : -.42, lt = Math.max(3.2, 3.6 * mmC), ln = lw * .75;
      const strip = (cx1, cy1, a) => { z.save(); z.translate(cx1, cy1); z.rotate(ang);
        const g1 = z.createLinearGradient(0, -lt * 4, 0, lt * 4); g1.addColorStop(0, "rgba(255,252,246,0)"); g1.addColorStop(.3, `rgba(255,252,246,${.035 * a})`); g1.addColorStop(.46, `rgba(255,252,246,${.26 * a})`);
        g1.addColorStop(.54, `rgba(255,252,246,${.26 * a})`); g1.addColorStop(.7, `rgba(255,252,246,${.035 * a})`); g1.addColorStop(1, "rgba(255,252,246,0)");
        z.fillStyle = g1; z.fillRect(-ln / 2, -lt * 4, ln, lt * 8);
        z.globalCompositeOperation = "destination-out";                                       // soft ends (the fixture's end caps)
        const e1 = z.createLinearGradient(-ln / 2, 0, -ln / 2 + lt * 6, 0); e1.addColorStop(0, "#000"); e1.addColorStop(1, "rgba(0,0,0,0)"); z.fillStyle = e1; z.fillRect(-ln / 2, -lt * 4, lt * 6, lt * 8);
        const e2 = z.createLinearGradient(ln / 2, 0, ln / 2 - lt * 6, 0); e2.addColorStop(0, "#000"); e2.addColorStop(1, "rgba(0,0,0,0)"); z.fillStyle = e2; z.fillRect(ln / 2 - lt * 6, -lt * 4, lt * 6, lt * 8);
        z.restore(); };
      const ux = Math.sin(-ang), uy = Math.cos(-ang), c1 = [lx0 + lw * (long ? .22 : .2), ly0 + lh * .16], gap = lw * (long ? .3 : .34);
      for (const [o2, a] of [[0, 1], [gap, .45]]) { strip(c1[0] + ux * o2, c1[1] + uy * o2, a); strip(c1[0] + ux * o2 + tg * .9, c1[1] + uy * o2 + tg * 1.2, a * .3); }
      y.drawImage(lc, lx0, ly0, lw, lh); }
    // dust on the lid: fine motes caught by the light, more toward the edges and corners the cloth misses
    { const R = rng(71), n = Math.round(lw * lh / (mmC * mmC) * .05);
      for (let k = 0; k < n; k++) { const px = lx0 + R() * lw, py = ly0 + R() * lh, e = Math.min(px - lx0, lx0 + lw - px, py - ly0, ly0 + lh - py) / Math.min(lw, lh);
        if (R() > .25 + 2.5 * Math.max(0, .18 - e)) continue;
        const rD = (.12 + .3 * R() ** 3) * mmC, a = .12 + .25 * R();
        y.fillStyle = `rgba(240,236,228,${a})`; y.beginPath(); y.arc(px, py, Math.max(.35, rD), 0, 6.283); y.fill(); }
      // a couple of lint fibres
      y.lineCap = "round"; for (let k = 0; k < 4; k++) { const px = lx0 + R() * lw, py = ly0 + (R() < .5 ? R() * .15 : .85 + R() * .15) * lh, a = R() * 6.28, L = (2 + 3 * R()) * mmC;
        y.strokeStyle = "rgba(235,230,222,.22)"; y.lineWidth = .5; y.beginPath(); y.moveTo(px, py); y.quadraticCurveTo(px + Math.cos(a + 1) * L * .6, py + Math.sin(a + 1) * L * .6, px + Math.cos(a) * L, py + Math.sin(a) * L); y.stroke(); } }
    // fingerprints on the front edge, where people lean in, and a wipe that didn't quite clean it
    { const R = rng(83), print = (px, py, rot, sc) => { y.save(); y.translate(px, py); y.rotate(rot);
        const rx = 5.5 * mmC * sc, ry = 7.5 * mmC * sc, hz = y.createRadialGradient(0, 0, 0, 0, 0, ry * 1.2); hz.addColorStop(0, "rgba(235,232,226,.05)"); hz.addColorStop(1, "rgba(235,232,226,0)");
        y.fillStyle = hz; y.beginPath(); y.ellipse(0, 0, rx * 1.2, ry * 1.2, 0, 0, 6.283); y.fill();
        y.lineWidth = Math.max(.45, .32 * mmC); for (let k = 1; k <= 11; k++) { const f = k / 11, a = .05 + .05 * (1 - f) * R();
          y.strokeStyle = `rgba(240,238,232,${a})`; y.beginPath(); const a0 = (R() - .5) * .6 + (k > 6 ? .7 : 0), a1 = a0 + 6.283 * (.55 + .4 * R());
          y.ellipse((R() - .5) * .6 * mmC, f * ry * .14, rx * f, ry * f * (.9 + .1 * R()), 0, a0, a1); y.stroke(); }
        y.restore(); };
      const fx0 = lx0 + lw * (long ? .2 : .14), fy0 = cT[3][1] - 8 * mmC; print(fx0, fy0, .35, 1); print(fx0 + 13 * mmC, fy0 - 3 * mmC, .12, .9);
      const wp = y.createLinearGradient(0, cT[3][1] - 26 * mmC, 0, cT[3][1]); wp.addColorStop(0, "rgba(230,228,222,0)"); wp.addColorStop(.5, "rgba(230,228,222,.03)"); wp.addColorStop(1, "rgba(230,228,222,0)");
      y.strokeStyle = wp; y.lineWidth = 11 * mmC; y.beginPath(); y.moveTo(lx0 + lw * .4, cT[3][1] - 4 * mmC); y.quadraticCurveTo(lx0 + lw * .55, cT[3][1] - 22 * mmC, lx0 + lw * .72, cT[3][1] - 8 * mmC); y.stroke(); }
    y.restore();
    // the walls' top edges, seen through the lid just inside its rim: green, the colour of the glass's thickness
    { const inset = (p2) => lerp(p2, [lx0 + lw / 2, ly0 + lh / 2], tg * 1.2 / Math.min(lw, lh));
      y.strokeStyle = "rgba(96,140,122,.16)"; y.lineWidth = tg * .7; poly(cT.map(inset)); y.stroke(); }
    // the lid's own edge: green seen through the thickness, a bright arris where it faces the light, darker inside
    { const edge = (a, b2, w, top) => { const dx = b2[0] - a[0], dy = b2[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
        poly([a, b2, [b2[0] + nx * w, b2[1] + ny * w], [a[0] + nx * w, a[1] + ny * w]]);
        const gg = y.createLinearGradient(a[0], a[1], a[0] + nx * w, a[1] + ny * w); gg.addColorStop(0, "rgba(170,206,190,.4)"); gg.addColorStop(.35, "rgba(76,124,104,.42)"); gg.addColorStop(1, "rgba(40,70,60,.18)");
        y.fillStyle = gg; y.fill();
        y.strokeStyle = `rgba(255,255,255,${top})`; y.lineWidth = .9; y.beginPath(); y.moveTo(...a); y.lineTo(...b2); y.stroke(); };
      // corners clockwise from top-left; the inward normal is to the right of each run
      edge(cT[0], cT[1], tg * .7, .75); edge(cT[1], cT[2], tg * .8, .3); edge(cT[3], cT[0], tg * .8, .8);
      // the front edge faces the eye: its polished face shows as a wider green band, lit on top, dark under
      { const a = cT[3], b2 = cT[2], w = tg * 1.5; poly([[a[0], a[1] - w * .4], [b2[0], b2[1] - w * .4], [b2[0], b2[1] + w * .6], [a[0], a[1] + w * .6]]);
        const gg = y.createLinearGradient(0, a[1] - w * .4, 0, a[1] + w * .6); gg.addColorStop(0, "rgba(225,238,232,.6)"); gg.addColorStop(.22, "rgba(120,166,146,.45)"); gg.addColorStop(.7, "rgba(52,92,76,.42)"); gg.addColorStop(1, "rgba(20,36,30,.25)");
        y.fillStyle = gg; y.fill();
        const gl = y.createLinearGradient(a[0], 0, b2[0], 0); gl.addColorStop(0, "rgba(255,255,255,.1)"); gl.addColorStop(.3, "rgba(255,255,255,.55)"); gl.addColorStop(.42, "rgba(255,255,255,.15)"); gl.addColorStop(1, "rgba(255,255,255,.05)");
        y.strokeStyle = gl; y.lineWidth = .8; y.beginPath(); y.moveTo(a[0], a[1] - w * .4); y.lineTo(b2[0], b2[1] - w * .4); y.stroke(); } }
    // ---- the front wall, the glass we look through at the letter: more reflective than the lid (we see it at an
    // angle), the room's light reflected as a soft band near its top, its tint faint ----
    { const a = cB[2], b2 = cB[3], c2 = cT[3], d2 = cT[2]; poly([a, b2, c2, d2]);
      const g = y.createLinearGradient(0, d2[1], 0, a[1]); g.addColorStop(0, "rgba(225,235,232,.11)"); g.addColorStop(.3, "rgba(225,235,232,.05)"); g.addColorStop(1, "rgba(205,225,218,.07)"); y.fillStyle = g; y.fill();
      y.save(); poly([a, b2, c2, d2]); y.clip();
      const gl = y.createLinearGradient(b2[0], 0, a[0], 0); gl.addColorStop(0, "rgba(255,255,255,0)"); gl.addColorStop(.12, "rgba(255,255,255,.06)"); gl.addColorStop(.2, "rgba(255,255,255,.015)"); gl.addColorStop(.7, "rgba(255,255,255,.0)"); gl.addColorStop(.78, "rgba(255,255,255,.04)"); gl.addColorStop(.8, "rgba(255,255,255,0)");
      y.fillStyle = gl; y.fillRect(Math.min(b2[0], c2[0]), c2[1], Math.abs(a[0] - b2[0]) + 20, a[1] - c2[1]); y.restore();
      foot(cB[2], cB[3]); }
    corner(2, true); corner(3, true);

    // ---- the label: a printed card lying on the lid near its front-right corner; its shadow falls a case-height
    // below on the bed, down and to the right; a hairline contact shadow on the lid ----
    { const f = long ? 1 : .82, Lh = 27 * f, l1 = "Letter, crumpled", l2 = "Paper, pecked ink. Found 2026.";
      const F1 = `600 ${8 * f}px "Inter Tight", system-ui, sans-serif`, F2 = `500 ${6.4 * f}px "Inter Tight", system-ui, sans-serif`;
      y.font = F2; const w2 = y.measureText(l2).width; y.font = F1; const Lw = Math.round(Math.max(w2, y.measureText(l1).width) + 13 * f);
      const lx2 = cT[2][0] - Lw - 14 * f, ly2 = cT[2][1] - Lh - 6 * f;
      // the far shadow on the bed (soft, the case is tall)
      y.save(); y.fillStyle = "rgba(0,0,0,.18)"; y.shadowColor = "rgba(0,0,0,.45)"; y.shadowBlur = 7 * f; y.fillRect(lx2 + 8 * f, ly2 + 12 * f, Lw, Lh); y.restore();
      // the card itself, its paper made in a small canvas
      const pc = document.createElement("canvas"), pw = Math.ceil(Lw * s), ph = Math.ceil(Lh * s); pc.width = pw; pc.height = ph; const px = pc.getContext("2d"), pd = px.createImageData(pw, ph);
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const X = i / s, Y = j / s, t = 1 + (hs(i, j, 91) - .5) * .045 + vn(X / 1.3, Y / 1.3, 93) * .02 + vn(X / 6, Y / 6, 95) * .015 - .035 * (X / Lw) - .02 * (Y / Lh);
        const o = 4 * (j * pw + i); pd.data[o] = 244 * t; pd.data[o + 1] = 240 * t; pd.data[o + 2] = 231 * t; pd.data[o + 3] = 255; }
      px.putImageData(pd, 0, 0);
      y.save(); y.shadowColor = "rgba(0,0,0,.35)"; y.shadowBlur = 1.2; y.shadowOffsetX = .4; y.shadowOffsetY = .7; y.drawImage(pc, lx2, ly2, Lw, Lh); y.restore();
      y.fillStyle = "rgba(255,255,255,.5)"; y.fillRect(lx2, ly2, Lw, .5); y.fillRect(lx2, ly2, .5, Lh);                  // the card's lit edges
      y.fillStyle = "rgba(0,0,0,.12)"; y.fillRect(lx2, ly2 + Lh - .5, Lw, .5); y.fillRect(lx2 + Lw - .5, ly2, .5, Lh);
      y.textBaseline = "top"; y.fillStyle = "rgba(30,22,16,.92)"; y.font = F1; y.fillText(l1, lx2 + 6.5 * f, ly2 + 5 * f);
      y.fillStyle = "rgba(42,32,24,.72)"; y.font = F2; y.fillText(l2, lx2 + 6.5 * f, ly2 + 15.5 * f);
      // a whisper of the lid's reflection over the card too (it's under the same light)
      const gl = y.createLinearGradient(lx2, ly2, lx2 + Lw, ly2 + Lh); gl.addColorStop(0, "rgba(255,255,255,.08)"); gl.addColorStop(.5, "rgba(255,255,255,0)"); y.fillStyle = gl; y.fillRect(lx2, ly2, Lw, Lh); }
    y.restore();
    if (/[?&]gtime/.test(location.search)) console.log("vitrine2 draw ms", Math.round(performance.now() - t00));
  };
  let lastW = 0, lastH = 0, T = 0;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; draw(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
