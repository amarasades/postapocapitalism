// The sample-budget illustration on /3ngine/ (the home page card runs the same idea inline, smaller).
// One integrator, two budgets: a small render (a sphere on a floor, lit from the upper left) at 1 sample per pixel plus
// the denoiser; then the denoiser goes off and the same estimator accumulates, the noise fading as 1/sqrt(spp) while the
// knob runs along the log-scale budget (1 to 4096) and lands on the reference: the same picture as the fast one.
// ERR is the RMS error of the cells on screen against the converged image. An illustration, not a capture or a benchmark.
(() => {
  const svg = document.getElementById("budget"); if (!svg) return;
  const NS = "http://www.w3.org/2000/svg", mk = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const f1 = n => n.toFixed(1), q = s => svg.querySelector(s);
  // tile 360 × 192 at (24, 20); the scene is defined on a 180 × 96 frame, so it's sampled at half the coordinates
  const EC = 45, ER = 24, ES = 8, EX = 24, EY = 20, TX0 = 24, TX1 = 576;
  const px = q(".px"), knob = q(".knob"), lSpp = q(".spp"), lDn = q(".dn"), lErr = q(".err"), lMode = q(".mode");
  [0, 1 / 3, 2 / 3, 1].forEach(x => mk("line", { x1: f1(TX0 + (TX1 - TX0) * x), y1: 230, x2: f1(TX0 + (TX1 - TX0) * x), y2: 242 }, q(".ticks")));
  const N = EC * ER, T = new Float32Array(N), D = new Float32Array(N), G = new Float32Array(N), FF = new Float32Array(N);
  const Lx = -.5, Ly = -.62, Lz = .6, Ln = Math.hypot(Lx, Ly, Lz);
  for (let j = 0; j < ER; j++) for (let i = 0; i < EC; i++) {
    const x = (i + .5) * ES / 2, y = (j + .5) * ES / 2, dx = (x - 92) / 31, dy = (y - 50) / 31, r2 = dx * dx + dy * dy;
    let L;
    if (r2 < 1) { const nz = Math.sqrt(1 - r2), lam = Math.max(0, (dx * Lx + dy * Ly + nz * Lz) / Ln); L = .08 + .82 * lam + .35 * Math.pow(lam, 24); }
    else if (y > 72) { const sx = (x - 110) / 38, sy = (y - 84) / 10, sh = Math.min(1, Math.sqrt(sx * sx + sy * sy)); L = (.22 + .3 * (y - 72) / 24) * (.25 + .75 * sh * sh); }
    else L = .07 + .05 * (1 - y / 72);
    T[j * EC + i] = Math.min(1, L);
  }
  for (let j = 0; j < ER; j++) for (let i = 0; i < EC; i++) {
    let a = 0, n = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const ii = i + u, jj = j + v; if (ii >= 0 && jj >= 0 && ii < EC && jj < ER) { const w = u || v ? 1 : 4; a += w * T[jj * EC + ii]; n += w; } }
    D[j * EC + i] = Math.max(0, a / n + .035 * Math.sin(i * .6 + j * 1.1) * Math.sin(i * .27 - j * .7));
  }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const reroll = () => { for (let k = 0; k < N; k++) { G[k] = Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()); FF[k] = rnd() < .04 ? 1.6 : 0; } };
  reroll();
  const cells = Array.from(T, (_, k) => mk("rect", { x: EX + (k % EC) * ES, y: EY + Math.floor(k / EC) * ES, width: ES, height: ES, fill: "#fff3e0" }, px));
  const shown = new Float32Array(N); let cyc = -1, last = "";
  const draw = t => {
    const C = 12, c = Math.floor(t / C), u = t - c * C;
    if (c !== cyc) { cyc = c; if (c > 0) reroll(); }
    let x = 0, den = 1;
    if (u < 2) { x = 0; den = 1; }
    else if (u < 8.3) { x = Math.max(0, (u - 2.3) / 6); den = 0; }
    else if (u < 10.4) { x = 1; den = 0; }
    else { const k = Math.min(1, (u - 10.4) / 1.4), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; x = 1 - e; den = e; }
    const spp = Math.round(Math.pow(2, 12 * x)), sig = .5 / Math.sqrt(spp), ff = 1 / spp;
    let se = 0, sm = 0;
    for (let k = 0; k < N; k++) {
      const raw = Math.min(1, Math.max(0, T[k] + G[k] * sig * (.35 + T[k]) + FF[k] * ff)), v = den * D[k] + (1 - den) * raw;
      shown[k] = v; se += (v - T[k]) ** 2; sm += T[k];
    }
    for (let k = 0; k < N; k++) { const o = (Math.round(shown[k] * .92 * 40) / 40).toFixed(3); if (cells[k].__o !== o) { cells[k].__o = o; cells[k].setAttribute("fill-opacity", o); } }
    const err = Math.sqrt(se / N) * 100;
    knob.setAttribute("cx", f1(TX0 + (TX1 - TX0) * x));
    const mode = den > .5 ? "INTERACTIVE" : spp >= 4096 ? "REFERENCE" : "ACCUMULATING";
    const lbl = `SPP ${spp}|${den > .5 ? "DENOISE ON" : "DENOISE OFF"}|ERR ${err < 1 ? err.toFixed(1) : Math.round(err)}%|${mode}`;
    if (lbl !== last) { last = lbl; const [a, b, d, m] = lbl.split("|"); lSpp.textContent = a; lDn.textContent = b; lErr.textContent = d; lMode.textContent = m; }
  };
  draw(0);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let on = false, t = 0, prev = 0, raf = 0;
  const loop = now => { const dt = Math.min(.1, (now - prev) / 1000); prev = now; t += dt; draw(t); raf = requestAnimationFrame(loop); };
  const set = v => { if (v === on) return; on = v; if (on) { prev = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf); };
  if ("IntersectionObserver" in window) new IntersectionObserver(es => set(es[0].isIntersecting)).observe(svg);
  else set(true);
})();
