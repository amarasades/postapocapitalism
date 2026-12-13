// Safari-engine check (Playwright WebKit, iPhone 13 profile, the default glass path = WebGL glass + VSCROLL): errors, the letter, the pencil,
// WebGL contexts alive (and the peak), the ?glassdebug readout, screenshots at the top and at the card in dev/out/wk-*.png.
// Run: PLAYWRIGHT_BROWSERS_PATH=/tmp/pwb node dev/webkit-check.js   (BASE=http://... for another server)
const { webkit, devices } = require("playwright");
(async () => { const b = await webkit.launch();
 for (const q of ["?sky=dust&ground=0", "?sky=night&ground=4", "?sky=deep&ground=1"]) {
  const c = await b.newContext({ ...devices["iPhone 13"] }); await c.route(/geojs|open-meteo/, r => { const u = r.request().url();
      const body = u.includes("geojs") ? { latitude: "51.5", longitude: "-0.12", city: "London", country_code: "GB" } : u.includes("air-quality") ? { current: { us_aqi: 38 } }
        : u.includes("climate-api") ? { daily: { time: ["2025-07-01", "2050-07-01"], temperature_2m_max: [30, 32] } } : { current: { temperature_2m: 9.4, apparent_temperature: 7.4, weather_code: 3, is_day: 1 } };
      r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) }); });
  await c.addInitScript(() => { window.__gl = 0; window.__glMax = 0; const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { const x = gc.call(this, k, o); if (/webgl/.test(k) && x && !this.__c) { this.__c = 1; __gl++; __glMax = Math.max(__glMax, __gl); this.addEventListener("webglcontextlost", () => __gl--); } return x; }; });
  const p = await c.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text().slice(0, 160)); });
  await p.goto((process.env.BASE || "http://localhost:8765/") + q + "&glassdebug"); await p.waitForTimeout(8000);
  const tag = q.replace(/[^a-z0-9]+/gi, "_");
  await p.screenshot({ path: `dev/out/wk-${tag}-0.png` });
  const yCard = await p.evaluate(() => document.querySelector("#transmission").getBoundingClientRect().top + scrollY - 40);
  for (let y = 300; y < yCard; y += 300) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(250); }
  await p.evaluate(y => scrollTo(0, y), yCard); await p.waitForTimeout(6000);
  await p.screenshot({ path: `dev/out/wk-${tag}-card.png` });
  const st = await p.evaluate(() => ({ vs: document.documentElement.classList.contains("vs"), glbg: document.documentElement.classList.contains("glbg"), letter: !!document.querySelector(".mark.ready"), flat: !!document.querySelector(".pac3d.flat"),
    pencil: (() => { const cv = document.querySelector("canvas.pencil"); if (!cv || !cv.width) return "none"; const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n + " px"; })(),
    lenses: document.querySelectorAll("canvas.lensfix").length, gl: window.__gl, glMax: window.__glMax, dbg: (document.querySelector("pre") || {}).textContent }));
  console.log(q, JSON.stringify(st), "\n  errors:", errs.join(" | ") || "none");
  await c.close(); }
 await b.close(); })();
