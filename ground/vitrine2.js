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
   Round 2 (owner: push the realism further, same layout and label): every glass edge is a band of the pane's thickness
   with what's behind seen squeezed and shifted through it, tinted green, its arris lit unevenly along its length with
   short glints (no uniform stroke); vertical corners are two pane edges with a silicone bead between; walls show a faint
   double image; the lid reflects an LED panel and a three-head track (soft, wobbled by the float glass, a second image
   from the underside); the plinth face has a crisp lit arris, floor bounce, an occlusion band and shoe scuffs; the floor
   has trowel arcs, one saw-cut joint (desktop) and the plinth mirrored in the polish; what's seen through the walls is
   baked green and dimmer (side walls most). Each surface's pixel code is its own function (V8 deopt, see rubble.js).
   Per-pixel 2D canvas + canvas shapes, no svg, no canvas filter (CLAUDE.md §2b). */
(() => {
  if (window.GROUND_N !== 7) return;
  const card = document.querySelector(".paper");
  if (!card || card.classList.contains("desk") || card.classList.contains("slab")) return;
  card.classList.add("ground", "ground-7");
  const rng = seed => { let a = seed >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };
  // the label: a printed card lying on the lid near its front-right corner (CX, CY); its shadow falls a case-height
  // below on the bed, down and to the right; a hairline contact shadow on the lid. y = a 2D context in CSS px, s = its
  // pixel ratio. also called by GBAKE over the baked glass, at the label's own size wherever the picture is scaled
  const label = (y, CX, CY, F0, s) => {
    const f = F0, Lh = 27 * f, l1 = "Letter, crumpled", l2 = "Paper, pecked ink. Found 2026.";
      const F1 = `600 ${8 * f}px "Inter Tight", system-ui, sans-serif`, F2 = `500 ${6.4 * f}px "Inter Tight", system-ui, sans-serif`;
      y.font = F2; const w2 = y.measureText(l2).width; y.font = F1; const Lw = Math.round(Math.max(w2, y.measureText(l1).width) + 13 * f);
      const lx2 = CX - Lw - 14 * f, ly2 = CY - Lh - 6 * f;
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
      const gl = y.createLinearGradient(lx2, ly2, lx2 + Lw, ly2 + Lh); gl.addColorStop(0, "rgba(255,255,255,.08)"); gl.addColorStop(.5, "rgba(255,255,255,0)"); y.fillStyle = gl; y.fillRect(lx2, ly2, Lw, Lh);
  };
  window.VLABEL = label;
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
    // trowel arcs: the power trowel's blades left faint burnished sweeps, overlapping arcs of slightly lighter polish
    const AR = []; { const R = rng(301); for (let k = 0; k < 16; k++) AR.push([R() * W * 1.2 - W * .1, R() * H * 1.2 - H * .1, (90 + 160 * R()) * mmC / 1.3, (5 + 9 * R()) * mmC / 1.3, R() * 6.283, 1.2 + 1.6 * R(), (R() < .7 ? 1 : -.6) * (.018 + .02 * R())]); }
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const X = i * G / s, Y = j * G / s, mx = X / mmC, my = Y / mmC;
      let tr = 0; for (const [ax, ay, aR, aw, a0, al, aa] of AR) { const ex = X - ax, ey = Y - ay, eo = aR + aw * 3; if (ex > eo || ex < -eo || ey > eo || ey < -eo) continue; const dr = Math.hypot(ex, ey) - aR; if (Math.abs(dr) > aw * 3) continue;
        let da = Math.atan2(Y - ay, X - ax) - a0; da = ((da % 6.283) + 6.283) % 6.283; if (da > al) continue;
        tr += aa * Math.exp(-((dr / aw) ** 2)) * Math.sin(da / al * 3.1416) ** .7 * (.6 + .4 * vn(X / 25, Y / 25, 303)); }
      LF[j * gw + i] = fbm(X / 220, Y / 170, 4, 3) * .14 + fbm(mx / 10, my / 10, 3, 5) * .05 + tr * (1 - .7 * quiet(X, Y)); SF[j * gw + i] = 1 + .5 * fbm(X / 40, Y / 40, 2, 31); }
    const tGrid = performance.now();
    // the glass walls' footprints on screen: what's seen through them is tinted (side walls: two panes, near grazing, green)
    // (rasterised once into a mask: R side walls, G front wall, B back wall; anti-aliased edges blend)
    const WM = (() => { const mc = document.createElement("canvas"); mc.width = cw; mc.height = ch; const m = mc.getContext("2d"); m.scale(s, s); m.globalCompositeOperation = "lighter";
      const fq = (q, col) => { m.beginPath(); q.forEach((p2, n) => n ? m.lineTo(p2[0], p2[1]) : m.moveTo(p2[0], p2[1])); m.closePath(); m.fillStyle = col; m.fill(); };
      fq([cB[0], cB[3], cT[3], cT[0]], "#f00"); fq([cB[1], cB[2], cT[2], cT[1]], "#f00"); fq([cB[3], cB[2], cT[2], cT[3]], "#0f0"); fq([cB[0], cB[1], cT[1], cT[0]], "#00f");
      return m.getImageData(0, 0, cw, ch).data; })();
    // the floor's saw-cut joint: one, at the slab's edge, right of everything (desktop) (dead straight, a hair off vertical)
    const jx0 = -1e4, jsl = .004;   // owner, Dec 6: the line on the right is gone (it was the saw-cut joint at W * .935 on desktop)
    // shoe scuffs at the plinth's foot: [x as a fraction of the face, height above the floor in mm, length mm, curve, strength]
    const SC = [[.27, 5.5, 11, .05, .26], [.31, 3.2, 6, -.08, .16], [.74, 2.6, 8, .03, .2]];
    const bil = (A, i, j) => { const fx = i / G, fy = j / G, i0 = fx | 0, j0 = fy | 0, u = fx - i0, v = fy - j0, k0 = j0 * gw + i0;
      return (A[k0] * (1 - u) + A[k0 + 1] * u) * (1 - v) + (A[k0 + gw] * (1 - u) + A[k0 + gw + 1] * u) * v; };
    // each surface in its own function (one giant loop body deoptimises in V8 and slows every redraw)
    const PX = new Float64Array(3);
    const bedPx = (i, j, X, Y, mx, my) => {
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
      PX[0] = 70 * L * (1 + .07 * core); PX[1] = 64 * L * (1 + .01 * core); PX[2] = 58 * L * (1 - .08 * core);
    };
    const topPx = (i, j, X, Y, mx, my) => {
      // ---- the plinth top: matt painted MDF, roller texture, eased front lip ----
      const tex = vn(mx * 1.4, my * 1.4, 51) * .012 + (hs(i, j, 53) - .5) * .018 + fbm(mx / 9, my / 9, 2, 55) * .012;
      const dB = sdb(X, Y, B), lx = (X - P[0]) / (P[2] - P[0]), ly = (Y - P[1]) / (P[3] - P[1]);
      let L = .95 - .06 * lx - .05 * ly + tex;
      L *= 1 - .28 * Math.exp(-dB / (1.2 * mmC)) - .1 * Math.exp(-dB / (5 * mmC));                 // occlusion at the glass's foot
      if (X > B[2] || Y > B[3]) L *= 1 - .07 * Math.exp(-dB / (8 * mmC));                         // the case's faint shadow, front-right
      L += .05 * Math.exp(-Math.hypot(X - SX, Y - SY) / (hw * 1.4));                                // spill from the spot
      const lip = P[3] - Y; L += .1 * Math.exp(-lip / .9) - .05 * Math.exp(-(((lip - 2.2) / 1) ** 2));  // the eased front edge catches the light
      const sl = X - P[0]; L += .05 * Math.exp(-sl / .9);                                            // the left edge too
      PX[0] = 238 * L; PX[1] = 234 * L; PX[2] = 226 * L;
    };
    const facePx = (i, j, X, Y, mx, my, fu) => {
      // ---- the plinth's front face: in shade, lit a little from the floor's bounce at the bottom, occluded where it meets it ----
      const tex = vn(mx * 1.4, my * 1.4, 51) * .012 + (hs(i, j, 53) - .5) * .018;
      const xl = P[0] + (cF[3][0] - P[0]) * fu, xr = P[2] + (cF[2][0] - P[2]) * fu, fx = (X - xl) / (xr - xl);
      const roll = vn(mx * 3.2, my * 1.6, 57) * .007 + vn(mx * 7, my * 4.5, 59) * .005;            // roller stipple, drawn down the face
      const up = Y - P[3], dn = yF - Y;
      let L = .79 - .15 * fu ** .8 - .09 * fx + .04 * Math.exp(-fx * 8) + tex + roll;
      L += .2 * Math.exp(-up / .55) + .05 * Math.exp(-up / 2.2) - .035 * Math.exp(-(((up - 3.2) / 1.4) ** 2));   // crisp lit arris, then the radius turning away
      L += .07 * ss(fh * .75, fh * .15, dn) * ss(.3 * mmC, 3 * mmC, dn);                                // bounce off the polished floor
      L -= .3 * Math.exp(-dn / (.8 * mmC)) + .07 * Math.exp(-dn / (3.5 * mmC));                      // occlusion where it meets the floor
      L -= .04 * Math.exp(-(xr - X) / 2) - .03 * Math.exp(-(X - xl) / 2);
      for (const [sx, sy, sl, scv, sa] of SC) { const px2 = xl + (xr - xl) * sx, u = (X - px2) / (sl * mmC); if (u < -.6 || u > .6) continue;
        const yc = yF - sy * mmC + scv * (X - px2) + u * u * 2 * mmC, d2 = (Y - yc) / (.32 * mmC + .3);
        L -= sa * Math.exp(-d2 * d2) * Math.cos(u * 2.6) ** 2 * ss(-.2, .45, vn(X / 1.6, Y, 61)); }
      PX[0] = 226 * L; PX[1] = 222 * L; PX[2] = 214 * L;
    };
    const floorPx = (i, j, X, Y, mx, my) => {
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
      sh *= 1 - .8 * q;
      R2 += 150 * sh; G2 += 146 * sh; B2 += 140 * sh;
      // the plinth's occlusion and its soft shadow, thrown front-right by the light from the upper left
      const dF = sdb(X, Y, F), dS = sdb(X - 22 * mmC, Y - 6 * mmC, [F[0] + 8, F[1], F[2], F[3] - 4]);
      const occ = 1 - .55 * Math.exp(-Math.max(dF, 0) / (1.6 * mmC)) - .25 * Math.exp(-Math.max(dF, 0) / (10 * mmC)) - .32 * (1 - ss(-10 * mmC, 26 * mmC, dS));
      R2 *= occ; G2 *= occ; B2 *= occ;
      // the plinth's front face mirrored in the polish: a soft, blurred, darker copy, dark at the contact (the face's own
      // occlusion), lighter a little further out, fading and spreading with distance; the polish breaks it up
      const dy = Y - yF;
      if (dy > 0 && dy < fh * 1.2) { const blur = 1.5 + dy * .45, hx = ss(F[0] - blur, F[0] + blur, X) * ss(F[2] + blur, F[2] - blur, X);
        const rf = .13 * hx * ss(0, 2.6 * mmC + dy * .1, dy) * Math.pow(1 - dy / (fh * 1.2), 1.4) * (1 - .1 * (X - F[0]) / (F[2] - F[0])) * bil(SF, i, j) * (1 - .45 * q);
        R2 += 226 * rf; G2 += 222 * rf; B2 += 214 * rf; }
      // the saw-cut joint: a 3 mm slot, its arrises chipped here and there; the wall facing the light is lit
      if (Math.abs(X - jx0 - (Y - H / 2) * jsl) < 6 * mmC) { const jx = jx0 + (Y - H / 2) * jsl, dj = X - jx, hw2 = Math.max(.7, 1.1 * mmC * (1 + .7 * Math.max(0, vn(Y / (5 * mmC), 3, 307) - .45) + .35 * Math.max(0, vn(Y / (1.4 * mmC), 5, 309) - .55)));
        if (Math.abs(dj) < hw2 + 3 * mmC) { const jq = 1 - .5 * q;
          if (Math.abs(dj) < hw2) { const k3 = .6 + .08 * vn(Y / 3, dj, 311) + .1 * ss(hw2 * .2, -hw2, dj); R2 = R2 * (1 - jq) + R2 * k3 * jq; G2 = G2 * (1 - jq) + G2 * k3 * jq; B2 = B2 * (1 - jq) + B2 * k3 * jq; }
          else { const e3 = Math.abs(dj) - hw2, lip = dj > 0 ? .07 * Math.exp(-e3 / .5) : -.05 * Math.exp(-e3 / .7); R2 *= 1 + lip * jq; G2 *= 1 + lip * jq; B2 *= 1 + lip * jq; } } }
      PX[0] = R2; PX[1] = G2; PX[2] = B2;
    
    };
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const X = i / s, Y = j / s, mx = X / mmC, my = Y / mmC, o = 4 * (j * cw + i);
      const inTop = X >= P[0] && X <= P[2] && Y >= P[1] && Y <= P[3];
      let inFace = false, fu = 0;
      if (!inTop && Y > P[3] && Y <= yF) { fu = (Y - P[3]) / fh; const xl = P[0] + (cF[3][0] - P[0]) * fu, xr = P[2] + (cF[2][0] - P[2]) * fu; inFace = X >= xl && X <= xr; }
      if (inTop && X >= B[0] && X <= B[2] && Y >= B[1] && Y <= B[3]) bedPx(i, j, X, Y, mx, my); else if (inTop) topPx(i, j, X, Y, mx, my); else if (inFace) facePx(i, j, X, Y, mx, my, fu); else floorPx(i, j, X, Y, mx, my);
      let r = PX[0], g = PX[1], b = PX[2];
      // seen through the glass walls: green and a little dimmer (side walls most: two panes, near grazing)
      if (WM[o] | WM[o + 1] | WM[o + 2]) { let ws = WM[o] / 255, wf = WM[o + 1] / 255, wb = WM[o + 2] / 255; if (ws > 0) { wf *= 1 - ws; wb *= 1 - ws; } if (wf > 0) wb *= 1 - wf;
        r *= 1 - .1 * ws - .07 * wf - .05 * wb; g *= 1 - .035 * ws - .04 * wf - .02 * wb; b *= 1 - .06 * ws - .05 * wf - .035 * wb; }
      // the room's light: brighter toward the upper left, falling off to the far corner
      const lx = X / W, ly = Y / H, Lg = 1.07 - .12 * Math.hypot(lx * .8, ly * 1.1) - .07 * Math.pow(Math.max(Math.abs(lx - .5) * 2, Math.abs(ly - .5) * 2), 6);
      d[o] = r * Lg; d[o + 1] = g * Lg; d[o + 2] = b * Lg; d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); const tPix = performance.now();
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
    const tg = Math.max(1.6, 2.6 * mmC * (long ? 1 : .8));                                          // glass thickness on screen (~10 mm pane)
    // A glass edge seen from above: the pane's thickness shows as a narrow band. Inside it, what's behind is seen squeezed
    // and shifted (refraction through the polished edge), tinted the green of low-iron glass seen edge-on; its arris
    // glints where it faces the light, unevenly along its length; a darker line where the faces meet inside. Each band is
    // composed in a scratch canvas, then masked along its length so no two stretches are the same (no uniform stroke).
    const sc = document.createElement("canvas"); sc.width = ovc.width; sc.height = ovc.height; const z = sc.getContext("2d"); const BR = rng(401);
    const band = (a, b2, nx, ny, w, o) => {
      const q = [a, b2, [b2[0] + nx * w, b2[1] + ny * w], [a[0] + nx * w, a[1] + ny * w]], xq = q.map(p2 => p2[0]), yq = q.map(p2 => p2[1]);
      const bx0 = Math.max(0, Math.floor(Math.min(...xq) - 3)), by0 = Math.max(0, Math.floor(Math.min(...yq) - 3)), bx1 = Math.min(W, Math.ceil(Math.max(...xq) + 3)), by1 = Math.min(H, Math.ceil(Math.max(...yq) + 3));
      if (bx1 <= bx0 || by1 <= by0) return;
      z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(bx0 * s, by0 * s, (bx1 - bx0) * s, (by1 - by0) * s); z.setTransform(s, 0, 0, s, 0, 0);
      z.save(); z.beginPath(); q.forEach((p2, n) => n ? z.lineTo(p2[0], p2[1]) : z.moveTo(p2[0], p2[1])); z.closePath(); z.clip();
      if (o.refr) {
        // screen = m + (I - (1-k) n nᵀ)(src - m) + n·shift: a strip k times wider than the band, squeezed into it and shifted
        const mx2 = a[0] + nx * w / 2, my2 = a[1] + ny * w / 2, k = .38, A11 = 1 - (1 - k) * nx * nx, A12 = -(1 - k) * nx * ny, A22 = 1 - (1 - k) * ny * ny;
        z.save(); z.transform(A11, A12, A12, A22, mx2 - (A11 * mx2 + A12 * my2) + nx * o.refr * w, my2 - (A12 * mx2 + A22 * my2) + ny * o.refr * w); z.drawImage(c, 0, 0, W, H); z.restore();
        z.globalCompositeOperation = "multiply"; z.fillStyle = o.tint || "rgb(150,198,178)"; z.fillRect(bx0, by0, bx1 - bx0, by1 - by0); z.globalCompositeOperation = "source-over";
      }
      const g = z.createLinearGradient(a[0], a[1], a[0] + nx * w, a[1] + ny * w);
      for (const [t, col] of o.prof) g.addColorStop(t, col);
      z.fillStyle = g; z.fillRect(bx0, by0, bx1 - bx0, by1 - by0); z.restore();
      // along its length: uneven strength (dust, the polish, the angle to each light), never a flat ruled line
      z.globalCompositeOperation = "destination-in"; const gm = z.createLinearGradient(a[0], a[1], b2[0], b2[1]), n9 = 14;
      let v9 = BR(); for (let k = 0; k <= n9; k++) { v9 = .45 * v9 + .55 * BR(); gm.addColorStop(k / n9, `rgba(0,0,0,${o.alpha * (.3 + .7 * v9)})`); }
      z.fillStyle = gm; z.fillRect(bx0, by0, bx1 - bx0, by1 - by0); z.globalCompositeOperation = "source-over";
      // glints on the arris: short, tapered, where the edge catches a light
      if (o.glints) { const gq = [a, b2, [b2[0] + nx * w * .3, b2[1] + ny * w * .3], [a[0] + nx * w * .3, a[1] + ny * w * .3]], gg = z.createLinearGradient(a[0], a[1], b2[0], b2[1]);
        const st = [[0, 0], [1, 0]]; for (const [t, amp, wd] of o.glints) st.push([t - wd, 0], [t - wd * .3, amp * .7], [t, amp], [t + wd * .4, amp * .6], [t + wd, 0]);
        st.filter(([t]) => t >= 0 && t <= 1).sort((u, v) => u[0] - v[0]).forEach(([t, amp]) => gg.addColorStop(t, `rgba(255,255,252,${amp})`));
        z.save(); z.beginPath(); gq.forEach((p2, n) => n ? z.lineTo(p2[0], p2[1]) : z.moveTo(p2[0], p2[1])); z.closePath(); z.fillStyle = gg; z.fill(); z.restore(); }
      y.drawImage(sc, bx0 * s, by0 * s, (bx1 - bx0) * s, (by1 - by0) * s, bx0, by0, bx1 - bx0, by1 - by0);
    };
    const nrm = (a, b2) => { const dx = b2[0] - a[0], dy = b2[1] - a[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
    const off = (p2, n, d) => [p2[0] + n[0] * d, p2[1] + n[1] * d];
    // edge profiles across the band, from the arris inward
    const PE = (lit, body, dark) => [[0, `rgba(240,250,246,${lit})`], [.1, `rgba(190,224,210,${lit * .35})`], [.3, `rgba(96,156,130,${body * .5})`], [.75, `rgba(52,104,84,${body * .45})`], [1, `rgba(8,24,18,${dark * .6})`]];
    // the walls' faces: near grazing they reflect the room (Fresnel), and each shows a faint second image of what's
    // behind it, offset by the pane's thickness (the back face's reflection and the refraction through it)
    const wall = (n, a1, a2) => { const a = cB[n], b2 = cB[(n + 1) % 4], c2 = cT[(n + 1) % 4], d2 = cT[n];
      y.save(); poly([a, b2, c2, d2]); y.clip();
      const wn = nrm(a, b2); y.globalAlpha = .09; y.drawImage(c, -wn[0] * tg * 1.3, -wn[1] * tg * 1.3, W, H); y.globalAlpha = 1;
      const gr2 = y.createLinearGradient(...lerp(a, b2, .5), ...lerp(d2, c2, .5));
      gr2.addColorStop(0, `rgba(196,220,212,${a1})`); gr2.addColorStop(.6, `rgba(204,224,218,${(a1 + a2) / 2})`); gr2.addColorStop(1, `rgba(214,230,225,${a2})`); y.fillStyle = gr2; y.fill();
      // the far end catches a ceiling light, softly
      const gl = y.createLinearGradient(...a, ...b2); gl.addColorStop(0, "rgba(255,255,255,0)"); gl.addColorStop(.22, "rgba(255,255,255,.055)"); gl.addColorStop(.42, "rgba(255,255,255,0)"); gl.addColorStop(1, "rgba(255,255,255,0)");
      y.fillStyle = gl; y.fillRect(0, 0, W, H); y.restore(); };
    wall(0, .04, .08); wall(1, .05, .12); wall(3, .06, .14);
    // the walls' feet: the pane's bottom edge standing on the plinth, a dark bonded line on its inner face, the outer
    // arris lit; what's behind (the plinth top) seen squeezed through it
    const PF = (lit, body) => [[0, "rgba(6,12,10,.42)"], [.18, `rgba(40,80,64,${body * .5})`], [.6, `rgba(110,168,144,${body * .4})`], [.86, `rgba(220,238,230,${lit})`], [1, "rgba(255,255,255,0)"]];
    const foot = (n, lit, refr) => { const a = cB[n], b2 = cB[(n + 1) % 4], nn = nrm(a, b2); band(a, b2, -nn[0], -nn[1], tg * .8, { prof: PF(lit, .34), alpha: .95, refr, glints: null }); };
    foot(0, .35, .5); foot(1, .2, .5); foot(3, .45, .5);
    // the vertical corners: two panes meeting, butt-jointed: the edge of one pane (lit, green), a narrow silicone bead,
    // then the other pane's edge seen through its face (fainter); bands run parallel up the corner
    const PS = [[0, "rgba(150,156,150,.1)"], [.35, "rgba(70,76,72,.22)"], [.5, "rgba(230,234,230,.2)"], [.65, "rgba(70,76,72,.2)"], [1, "rgba(150,156,150,.08)"]];
    const corner = (n, front) => { const a = cB[n], b2 = cT[n], nn = nrm(a, b2), side = n === 0 || n === 3 ? 1 : -1, N = [nn[0] * side, nn[1] * side];
      const w1 = tg * .55, wb = tg * .32, w2 = tg * .45, lit = n === 0 || n === 3 ? .55 : .25;
      band(a, b2, N[0], N[1], w1, { prof: PE(lit, .3, .28), alpha: front ? .9 : .8, refr: front ? 0 : .5, glints: [[.78 + .1 * BR(), lit * .8, .12]] });
      band(off(a, N, w1), off(b2, N, w1), N[0], N[1], wb, { prof: PS, alpha: .9 });
      band(off(a, N, w1 + wb), off(b2, N, w1 + wb), N[0], N[1], w2, { prof: PE(lit * .4, .2, .16), alpha: .7, refr: front ? 0 : .4 }); };
    corner(0, false); corner(1, false);

    // ---- the lid ----
    const xs = cT.map(p2 => p2[0]), ys = cT.map(p2 => p2[1]), lx0 = Math.min(...xs), ly0 = Math.min(...ys), lw = Math.max(...xs) - lx0, lh = Math.max(...ys) - ly0;
    poly(cT); y.save(); y.clip();
    // transmission: a breath of low-iron tint; Fresnel: reflects more toward the far (top) side, seen more obliquely
    y.fillStyle = "rgba(200,226,218,.025)"; y.fillRect(lx0, ly0, lw, lh);
    const fr = y.createLinearGradient(0, ly0, 0, ly0 + lh); fr.addColorStop(0, "rgba(225,232,236,.075)"); fr.addColorStop(.45, "rgba(225,232,236,.025)"); fr.addColorStop(1, "rgba(225,232,236,.01)"); y.fillStyle = fr; y.fillRect(lx0, ly0, lw, lh);
    // the gallery ceiling, reflected in the lid: an LED panel in its frame (upper left) and a track with three spot heads
    // (upper right), soft-edged and faint, wobbled a little by the float glass; each with a fainter second image from the
    // lid's underside, offset by the glass's thickness. Placed off the letter's middle.
    { const lc = document.createElement("canvas"); lc.width = Math.ceil(lw * s); lc.height = Math.ceil(lh * s); const z2 = lc.getContext("2d"); z2.scale(s, s); z2.translate(-lx0, -ly0);
      // the shape drawn far off to the left in DEVICE space, only its blurred shadow lands back in place (any rotation kept)
      const soft = (blur, col, fn) => { z2.save(); const m = z2.getTransform(); z2.setTransform(1, 0, 0, 1, -1e4 * s, 0); z2.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        z2.shadowColor = col; z2.shadowBlur = blur * s; z2.shadowOffsetX = 1e4 * s; z2.fillStyle = "#fff"; fn(); z2.restore(); };
      const rr = (x0, y0, w0, h0, r0) => { z2.beginPath(); z2.roundRect ? z2.roundRect(x0, y0, w0, h0, r0) : z2.rect(x0, y0, w0, h0); z2.fill(); };
      // the panel: 1200 × 600, an aluminium frame round an opal diffuser, brighter in the middle
      { const pw = lw * (long ? .32 : .36), ph = pw * .5, pcx = lx0 + lw * (long ? .07 : .1), pcy = ly0 + lh * (long ? .05 : .04);
        z2.save(); z2.translate(pcx, pcy); z2.rotate(long ? -.09 : -.06);
        soft(3, "rgba(225,230,234,.035)", () => rr(-pw / 2, -ph / 2, pw, ph, 2));
        const fr = pw * .04; soft(4.5, "rgba(255,251,242,.1)", () => rr(-pw / 2 + fr, -ph / 2 + fr, pw - 2 * fr, ph - 2 * fr, 1));
        const hot = z2.createRadialGradient(0, 0, 0, 0, 0, pw * .5); hot.addColorStop(0, "rgba(255,250,240,.06)"); hot.addColorStop(1, "rgba(255,250,240,0)");
        z2.fillStyle = hot; z2.save(); z2.beginPath(); z2.rect(-pw / 2 + fr, -ph / 2 + fr, pw - 2 * fr, ph - 2 * fr); z2.clip(); z2.fillRect(-pw / 2, -ph / 2, pw, ph); z2.restore();
        z2.restore(); }
      // the track: a white rail (faint), three heads at uneven spacing, each lens a small bright blob with a halo
      { const t0p = long ? [lx0 + lw * .5, ly0 - lh * .03] : [lx0 + lw * .48, ly0 - lh * .03], t1p = long ? [lx0 + lw * 1.06, ly0 + lh * .27] : [lx0 + lw * 1.06, ly0 + lh * .2];
        const ra = Math.atan2(t1p[1] - t0p[1], t1p[0] - t0p[0]), rl = Math.hypot(t1p[0] - t0p[0], t1p[1] - t0p[1]), rw = Math.max(1.4, 1.8 * mmC);
        z2.save(); z2.translate(...t0p); z2.rotate(ra); soft(1.2, "rgba(225,228,232,.07)", () => z2.fillRect(0, -rw / 2, rl, rw)); z2.restore();
        for (const t of [.2, .47, .81]) { const hx = t0p[0] + (t1p[0] - t0p[0]) * t + 3 * mmC, hy = t0p[1] + (t1p[1] - t0p[1]) * t + 5 * mmC, hr = 2.6 * mmC;
          soft(2, "rgba(215,218,222,.06)", () => { z2.beginPath(); z2.ellipse(hx - mmC, hy - 2 * mmC, hr * 1.9, hr * 1.6, ra, 0, 6.283); z2.fill(); });   // the head's housing
          const hl = z2.createRadialGradient(hx, hy, 0, hx, hy, hr * 6); hl.addColorStop(0, "rgba(255,248,232,.08)"); hl.addColorStop(.3, "rgba(255,248,232,.022)"); hl.addColorStop(1, "rgba(255,248,232,0)");
          z2.fillStyle = hl; z2.fillRect(hx - hr * 6, hy - hr * 6, hr * 12, hr * 12);
          soft(1.2, "rgba(255,250,236,.34)", () => { z2.beginPath(); z2.ellipse(hx, hy, hr * .8, hr * .62, ra, 0, 6.283); z2.fill(); }); } }
      // float glass isn't flat: copy in thin rows with a slow sideways wobble; the second image, offset and fainter
      const rowH = 2, wob = Y0 => .55 * Math.sin(Y0 / 23 + 1.3) + .25 * Math.sin(Y0 / 7.3 + .4);
      for (const [ox, oy, ga] of [[0, 0, 1], [tg * .75, tg * 1.05, .32]]) { y.globalAlpha = ga;
        for (let r0 = 0; r0 < lh; r0 += rowH) y.drawImage(lc, 0, r0 * s, lc.width, Math.min(rowH, lh - r0) * s, lx0 + ox + wob(r0), ly0 + oy + r0, lw, Math.min(rowH, lh - r0)); }
      y.globalAlpha = 1; }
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
    // the walls' top edges, seen through the lid just inside its rim (fainter: through the lid's own glass)
    for (let n = 0; n < 4; n++) { const a = cT[n], b2 = cT[(n + 1) % 4], nn = nrm(a, b2);
      band(off(a, nn, tg * 1.05), off(b2, nn, tg * 1.05), nn[0], nn[1], tg * .65, { prof: PE(n === 0 || n === 3 ? .2 : .08, .16, .1), alpha: .5 }); }
    // the lid's own edges: the thickness band, the arris lit where it faces the light (top and left), glints where a
    // ceiling light catches it; refraction where only the plinth is behind (not over the letter)
    band(cT[0], cT[1], ...nrm(cT[0], cT[1]), tg * .75, { prof: PE(.7, .36, .3), alpha: 1, refr: .5, glints: [[.12, .55, .06], [.63, .35, .1]] });
    band(cT[1], cT[2], ...nrm(cT[1], cT[2]), tg * .8, { prof: PE(.28, .34, .3), alpha: .95, refr: .5, glints: [[.08, .3, .08]] });
    band(cT[3], cT[0], ...nrm(cT[3], cT[0]), tg * .8, { prof: PE(.65, .36, .3), alpha: 1, refr: .5, glints: [[.86, .5, .07], [.3, .25, .1]] });
    // the front edge faces the eye: its polished face shows as a wider green band, lit on top, dark under; not refracted
    // (the letter is behind it)
    { const a = cT[3], b2 = cT[2], w = tg * 1.5, nn = nrm(b2, a);  // up = outward
      band(off(b2, nn, w * .4), off(a, nn, w * .4), -nn[0], -nn[1], w, { prof: [[0, "rgba(232,244,238,.55)"], [.2, "rgba(130,176,156,.42)"], [.65, "rgba(54,96,80,.42)"], [1, "rgba(18,34,28,.26)"]], alpha: 1, glints: [[.7, .5, .06], [.38, .25, .12]] }); }
    // ---- the front wall, the glass we look through at the letter: more reflective than the lid (we see it at an
    // angle), the room's light as a soft band, a breath of green and a little dimmer ----
    { const a = cB[2], b2 = cB[3], c2 = cT[3], d2 = cT[2]; poly([a, b2, c2, d2]);
      const g = y.createLinearGradient(0, d2[1], 0, a[1]); g.addColorStop(0, "rgba(220,234,230,.09)"); g.addColorStop(.3, "rgba(200,220,212,.035)"); g.addColorStop(1, "rgba(170,200,188,.045)"); y.fillStyle = g; y.fill();
      poly([a, b2, c2, d2]); y.fillStyle = "rgba(20,44,36,.03)"; y.fill();
      y.save(); poly([a, b2, c2, d2]); y.clip();
      const gl = y.createLinearGradient(b2[0], 0, a[0], 0); gl.addColorStop(0, "rgba(255,255,255,0)"); gl.addColorStop(.12, "rgba(255,255,255,.05)"); gl.addColorStop(.2, "rgba(255,255,255,.012)"); gl.addColorStop(.7, "rgba(255,255,255,.0)"); gl.addColorStop(.78, "rgba(255,255,255,.035)"); gl.addColorStop(.8, "rgba(255,255,255,0)");
      y.fillStyle = gl; y.fillRect(Math.min(b2[0], c2[0]), c2[1], Math.abs(a[0] - b2[0]) + 20, a[1] - c2[1]); y.restore();
      foot(2, .5, .5); }
    corner(2, true); corner(3, true);

    // ---- the label (owner, Dec 6: the live part over the baked picture, never scaled with it): see label() ----
    card.__vlab = [cT[2][0], cT[2][1], long ? 1 : .82];
    if (!/[?&]nolabel/.test(location.search)) label(y, cT[2][0], cT[2][1], long ? 1 : .82, s);
    y.restore();
    if (/[?&]gtime/.test(location.search)) console.log("vitrine2 draw ms", Math.round(performance.now() - t00), "pixels", Math.round(tPix - t00), "grid", Math.round(tGrid - t00));
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g7", document.currentScript, draw, overlay) : draw;   // drawn once near the screen, then cached (GCACHE)
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
