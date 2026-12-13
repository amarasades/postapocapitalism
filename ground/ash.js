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

  // the height and materials, one pixel at a time (its own function: the hot loop stays small for the JIT)
  const field = (P) => {
    const { cw, ch, mm, Hh, AS, GL, KD, quiet, near, PB, Wm, Hm } = P;
    for (let j = 0; j < ch; j++) {
      const ym = j / mm;
      for (let i = 0; i < cw; i++) {
        const xm = i / mm, o = j * cw + i, q = quiet(xm, ym);
        // the board this pixel is on (planks run across, edges a little wavy where they burned back)
        const yw = ym + 1.6 * vn(xm / 40, ym / 40, 3);
        const pk = Math.floor((yw - PB.oy) / PB.w), v = yw - PB.oy - pk * PB.w, hp = hs(pk, 0, 11), hp2 = hs(pk, 0, 12);
        const gapHalf = 1.6 + 1.6 * hp + 1.4 * cl(vn(xm / 70, pk * 3.1, 7) * .5 + .5);
        const dEdge = Math.min(v, PB.w - v);
        let h, kind = 0, glowRoom = 0;
        if (dEdge < gapHalf) { h = -9 + 3 * (dEdge / gapHalf) ** 2; kind = 2; glowRoom = 1 - dEdge / gapHalf; }    // the gap between boards
        else {
          // alligator char: rows along the grain, cross checks every 8-24 mm, both warped a little
          const rh = 7 + 6 * hp, u = xm + hp2 * 500 + 2.2 * vn(xm / 18, ym / 18, 21), vv = v + 1.4 * vn(xm / 22, ym / 9, 23);
          const r = Math.floor(vv / rh), fr = vv / rh - r, dv = Math.min(fr, 1 - fr) * rh;
          const csr = 9 + 15 * hs(pk, r, 31), uo = hs(pk, r, 32) * csr, cc = Math.floor((u + uo) / csr), fc = (u + uo) / csr - cc, du = Math.min(fc, 1 - fc) * csr;
          const hwV = .35 + .45 * hs(pk, r, 33) + .25 * cl(vn(u / 9, r, 35)), hwU = .55 + .7 * hs(pk * 7 + r, cc, 34) + .3 * cl(vn(vv / 5, cc, 36));
          const eV = dv - hwV, eU = du - hwU, e = Math.min(eV, eU);
          // the block: a pillow (shoulders over ~3 mm), corners lifted a touch (the char curls), its own small tilt
          const bid = hs(pk * 131 + r, cc, 41);
          if (e < 0) { const hw = eV < eU ? hwV : hwU, t = cl((dEdge < gapHalf ? 0 : (eV < eU ? dv : du)) / hw);
            h = -5.5 * (1 - t * t) - .4; kind = 1; glowRoom = 1 - t; }
          else {
            const pil = 1 - (1 - ss(0, 3.4, e)) ** 1.6, corner = ss(1.5, 0, Math.hypot(Math.max(0, 4 - eV), Math.max(0, 4 - eU)) - 3);
            h = 2.2 * pil + .35 * corner + .4 * (bid - .5) + .25 * (fc - .5) * (hs(pk, cc, 43) - .5) * 4;
            h += .12 * vn(u / 6, vv / .7, 45) + .05 * vn(u / 1.3, vv / .4, 46);      // grain streaks in the char
            h -= .25 * ss(.55, .9, hs(Math.floor(xm / .9), Math.floor(ym / .9), 47)) * pil;   // pores
          }
        }
        // ash: drifted from the upper right; fills the checks and gaps first, dusts the tops, thin behind the text
        const drift = .55 * fbm(xm / 240 + 4, ym / 170, 3, 61) + .35 * fbm(xm / 70, ym / 55, 3, 63) + .22 * (xm / Wm - ym / Hm) + .08;
        const A = cl(drift * 1.4 - .05) * (1 - .8 * q);
        const lev = -6.8 + 8.6 * A + .5 * vn(xm / 9, ym / 9, 67);          // the ash's own surface
        let ash = 0;
        if (lev > h) { ash = lev - h; h = h + Math.min(ash, ash * .85 + .2); }
        Hh[o] = h; AS[o] = ash; KD[o] = kind;
        // embers: deep in the checks and gaps of a few patches, never behind the text or under the letter
        if (kind && glowRoom > 0) { const z = near(xm, ym); if (z > 0) GL[o] = z * glowRoom * (ash < .6 ? 1 : ss(2.2, .6, ash)) * (1 - q); }
      }
    }
  };

  // light: normals from the height, a short march toward the light for shadows, occlusion from a blurred height
  const shade = (P) => {
    const { cw, ch, mm, Hh, AS, GL, KD, D, quiet } = P, Lx = -.56, Ly = -.68, Lz = .47, st = Math.max(1, Math.round(mm * .6));
    for (let j = 1; j < ch - 1; j++) for (let i = 1; i < cw - 1; i++) {
      const o = j * cw + i, h = Hh[o], ash = AS[o], kind = KD[o];
      const dx = (Hh[o + 1] - Hh[o - 1]) * mm / 2, dy = (Hh[o + cw] - Hh[o - cw]) * mm / 2;
      const nl = 1 / Math.hypot(dx, dy, 1), nx = -dx * nl, ny = -dy * nl, nz = nl;
      let lam = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
      let sh = 1;
      for (let k = 1; k <= 9; k++) { const ii = i + Math.round(Lx * st * k * 1.3), jj = j + Math.round(Ly * st * k * 1.3);
        if (ii < 0 || jj < 0 || ii >= cw || jj >= ch) break; const rise = Hh[jj * cw + ii] - h - k * st * 1.3 / mm * .62; if (rise > 0) { sh = Math.max(.25, sh - rise * .5); } }
      const xm = i / mm, ym = j / mm, sp = hs(i, j, 71), sp2 = hs(i, j, 72);
      // char: near black, a cool silvery sheen where the face looks back at the light, grain-dark streaks
      const hx = Lx + 0, hy = Ly, hz = Lz + 1, hl = Math.hypot(hx, hy, hz), spec = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl) ** 26;
      const tone = .85 + .3 * hs(Math.floor(xm / 14), Math.floor(ym / 9), 73) + .1 * vn(xm / 3, ym / .8, 74);
      let r = 20 * tone, g = 19 * tone, b = 19 * tone;
      const lit = .55 + .9 * lam * sh;
      r *= lit; g *= lit; b *= lit;
      const sv = spec * sh * (kind ? .25 : 1) * (.6 + .8 * ss(.4, .9, vn(xm / 4, ym / 1.2, 75) * .5 + .5));
      r += 150 * sv; g += 152 * sv; b += 160 * sv;
      if (kind) { const deep = cl(-h / 6); r *= 1 - .65 * deep; g *= 1 - .65 * deep; b *= 1 - .65 * deep; }
      // ash over it: pale grey, a little warm, charcoal specks and white flecks, the thin edge letting the char through
      if (ash > 0) {
        const cov = ss(0, .55, ash), at = .9 + .12 * vn(xm / 18, ym / 18, 77) + .06 * vn(xm / 2, ym / 2, 78);
        let ar = 158 * at, ag = 153 * at, ab = 148 * at;
        if (sp < .05) { ar *= .3; ag *= .3; ab *= .3; } else if (sp > .985) { ar = ag = ab = 228; }
        else { const f = .93 + .14 * sp2; ar *= f; ag *= f; ab *= f; }
        const al = .62 + .58 * lam * sh;
        r = r + (ar * al - r) * cov; g = g + (ag * al - g) * cov; b = b + (ab * al - b) * cov;
      }
      // ember light: red-hot at the bottom of a check, orange toward the lip; the char beside it takes its colour
      const G = GL[o];
      if (G > 0) { const hot = G * G; r += 255 * G * 1.1; g += 70 * G + 110 * hot; b += 12 * G + 40 * hot * hot; }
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
      E.push({ x, y, r, k: .75 + .25 * R() }); }
    const near = (xm, ym) => { let z = 0; for (const e of E) { const d = Math.hypot(xm - e.x, ym - e.y) / e.r; if (d < 1.6) z = Math.max(z, e.k * ss(1.5, .2, d + .45 * vn(xm / 7, ym / 7, 91))); } return z; };
    const PB = { w: 118 + 30 * R(), oy: -R() * 100 };
    const N = cw * ch, Hh = new Float32Array(N), AS = new Float32Array(N), GL = new Float32Array(N), KD = new Uint8Array(N);
    field({ cw, ch, mm, Hh, AS, GL, KD, quiet, near, PB, Wm, Hm });
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d");
    const img = x.createImageData(cw, ch), D = new Float32Array(N * 4);
    shade({ cw, ch, mm, Hh, AS, GL, KD, D, quiet });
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
    // ash ghosts of leaves: the leaf's shape kept in white ash, cracked across, crumbling at the edge
    const AR = rng(8123), leaf = (X, Y, L, a, kind) => {
      x.save(); x.translate(X, Y); x.rotate(a);
      const path = () => { x.beginPath(); const n = 26, Wd = L * (kind ? .42 : .3);
        for (let k = 0; k <= n; k++) { const t = k / n, w = Wd * Math.sin(Math.PI * t) ** .8 * (kind ? 1 + .18 * Math.sin(t * Math.PI * 9) : 1); k ? x.lineTo(t * L - L / 2, -w) : x.moveTo(-L / 2, 0); }
        for (let k = n; k >= 0; k--) { const t = k / n, w = Wd * Math.sin(Math.PI * t) ** .8 * (kind ? 1 + .18 * Math.sin(t * Math.PI * 9 + 1) : 1); x.lineTo(t * L - L / 2, w); } x.closePath(); };
      x.save(); x.translate(.6 * mmC, .8 * mmC); path(); x.fillStyle = "rgba(0,0,0,.35)"; x.fill(); x.restore();
      path(); x.clip();
      x.fillStyle = "rgb(196,192,186)"; x.fillRect(-L, -L, 2 * L, 2 * L);
      for (let k = 0; k < 260; k++) { x.fillStyle = AR() < .5 ? "rgba(235,232,226,.5)" : "rgba(120,116,112,.35)"; x.fillRect((AR() - .5) * L, (AR() - .5) * L * .8, .6 * mmC, .6 * mmC); }
      x.strokeStyle = "rgba(130,126,120,.55)"; x.lineWidth = .5 * mmC; x.beginPath(); x.moveTo(-L / 2, 0); x.lineTo(L / 2, 0);
      for (let k = 1; k < 7; k++) { const t = k / 7 * L - L / 2; x.moveTo(t, 0); x.lineTo(t + L * .1, -L * .22); x.moveTo(t, 0); x.lineTo(t + L * .1, L * .22); } x.stroke();
      // cracked across, two pieces sunk a hair, a bite crumbled out of the edge
      x.strokeStyle = "rgba(25,22,20,.8)"; x.lineWidth = .55 * mmC;
      for (let k = 0; k < 3; k++) { let px = (AR() - .5) * L * .8, py = -L * .4; x.beginPath(); x.moveTo(px, py); for (let m = 0; m < 8; m++) { px += (AR() - .5) * L * .12; py += L * .1; x.lineTo(px, py); } x.stroke(); }
      x.fillStyle = "rgb(24,22,21)"; x.beginPath(); x.arc(L * (.2 + .2 * AR()), L * .18 * (AR() < .5 ? -1 : 1), L * .12, 0, TAU); x.fill();
      x.restore(); };
    { let made = 0; for (let n = 0; n < 300 && made < (long ? 5 : 3); n++) { const X = AR() * W, Y = AR() * H, L = (38 + 30 * AR()) * mmC;
        if (quiet(X / mmC, Y / mmC) > 0 || Math.hypot(X / mmC - LX, Y / mmC - LY) < 115) continue; made++; leaf(X, Y, L, AR() * TAU, AR() < .5 ? 1 : 0); } }
    // two scraps of burned paper: black curled flakes with a thin live edge
    { let made = 0; for (let n = 0; n < 300 && made < 2; n++) { const X = AR() * W, Y = AR() * H;
        if (quiet(X / mmC, Y / mmC) > 0 || Math.hypot(X / mmC - LX, Y / mmC - LY) < 120) continue; made++;
        const r = (12 + 10 * AR()) * mmC, pts = []; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, rr = r * (.6 + .5 * AR()); pts.push([X + Math.cos(a) * rr, Y + Math.sin(a) * rr * .8]); }
        const pth = () => { x.beginPath(); pts.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
        x.save(); x.translate(1.2 * mmC, 1.6 * mmC); pth(); x.fillStyle = "rgba(0,0,0,.45)"; x.fill(); x.restore();
        pth(); const gp = x.createLinearGradient(X - r, Y - r, X + r, Y + r); gp.addColorStop(0, "#3a3633"); gp.addColorStop(.5, "#141211"); gp.addColorStop(1, "#0a0908"); x.fillStyle = gp; x.fill();
        x.save(); pth(); x.clip(); x.strokeStyle = "rgba(160,150,140,.18)"; x.lineWidth = .4 * mmC; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(X - r, Y - r + k * r * .4); x.lineTo(X + r, Y - r * .6 + k * r * .4); x.stroke(); } x.restore();
        // the live edge: a run of the outline glowing, with grey ash just behind it
        x.lineCap = "round"; const k0 = Math.floor(AR() * 14), run = 5;
        for (const [lw, col] of [[2.4, "rgba(150,145,140,.7)"], [1.3, "rgba(255,110,30,.9)"], [.6, "rgba(255,220,140,.95)"]]) { x.lineWidth = lw * mmC; x.strokeStyle = col; x.beginPath();
          for (let k = 0; k <= run; k++) { const [a, b] = pts[(k0 + k) % 14]; k ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke(); } } }
    x.restore();
    card.style.backgroundImage = `url(${cv.toDataURL("image/jpeg", .9)})`; card.style.backgroundSize = `${W}px ${H}px`;
  };
  let lastW = 0, lastH = 0, T = 0;
  const paint = window.GCACHE ? GCACHE.lazy(card, "g8", document.currentScript, draw) : draw;
  const go = () => { const w = card.clientWidth, h = card.clientHeight; if (Math.abs(w - lastW) < 8 && Math.abs(h - lastH) < 8) return; lastW = w; lastH = h; paint(); };
  go(); document.fonts?.ready.then(() => { lastW = lastH = 0; go(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(T); T = setTimeout(go, 200); }).observe(card);
})();
