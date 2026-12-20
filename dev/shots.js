// Deterministic screenshots for before/after pixel diffs (speed work must not change a pixel).
// Run: node dev/shots.js <label> [config ...]    config = "desk|phone|phonegl:QUERY"
// Fixed Date, seeded Math.random, reduced motion (thumbnails still, the letter shown open, one forecast slip), mocked APIs.
// Screenshots at the top and at each section, after things settle: dev/out/shots/<label>/<config>-<n>.png
// Then: python3 dev/shotdiff.py <labelA> <labelB>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), PORT = 8765, BASE = process.env.BASE || `http://localhost:${PORT}/`;   // FONTDELAY=ms holds the font files back
try { execSync(`curl -s localhost:${PORT} >/dev/null`); } catch (e) {
  require("child_process").spawn("python3", ["-m", "http.server", String(PORT)], { cwd: ROOT, detached: true, stdio: "ignore" }).unref(); execSync("sleep 1"); }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 };
const SIZES = { desk: [{ viewport: { width: 1440, height: 900 } }, ""], phone: [PHONE, ""], phonegl: [PHONE, "glass=gl"], deskgl: [{ viewport: { width: 1440, height: 900 } }, "glass=gl"] };
const CONFIGS = ["desk:?sky=dust&ground=0", "phonegl:?sky=dust&ground=0", "phonegl:?sky=deep&ground=4", "phonegl:?sky=night&ground=1&skytime=2026-12-06T21:30Z", "desk:?sky=bloom&ground=7", "phone:?sky=dust&ground=6", "deskgl:?sky=dust&ground=5"];
const label = process.argv[2] || "a", list = process.argv.length > 3 ? process.argv.slice(3) : CONFIGS;
const THREE = "/tmp/three.module.min.js", FONTS = "/tmp/fontcache", OUT = path.join(__dirname, "out", "shots", label);
fs.mkdirSync(OUT, { recursive: true });
const INIT = () => { let s = 12345; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const cfg of list) {
    const [sz, q0] = cfg.split(":"); const [opts, extra] = SIZES[sz];
    const q = extra ? q0 + (q0.includes("?") ? "&" : "?") + extra : q0;
    const ctx = await browser.newContext({ ...opts, reducedMotion: "reduce" });
    await ctx.addInitScript(INIT);
    await ctx.route(/geojs|open-meteo/, r => { const u = r.request().url();
      const body = u.includes("geojs") ? { latitude: "51.5", longitude: "-0.12", city: "London", country_code: "GB" } : u.includes("air-quality") ? { current: { us_aqi: 38 } }
        : u.includes("climate-api") ? { daily: { time: ["2025-07-01", "2050-07-01"], temperature_2m_max: [30, 32] } } : { current: { temperature_2m: 9.4, apparent_temperature: 7.4, weather_code: 3, is_day: 1 } };
      r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) }); });
    if (fs.existsSync(THREE)) await ctx.route(/cdn\.jsdelivr\.net\/npm\/three/, r => r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(THREE) }));
    if (process.env.FONTDELAY) await ctx.route(/\/fonts\/[^/]+\.woff2$/, async r => { await new Promise(f => setTimeout(f, +process.env.FONTDELAY)); r.continue(); });   // fonts are hosted here now (Dec 20)
    if (fs.existsSync(FONTS + "/fonts.css")) {
      await ctx.route(/fonts\.googleapis\.com/, r => r.fulfill({ status: 200, contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(FONTS + "/fonts.css") }));
      await ctx.route(/fonts\.gstatic\.com/, async r => { if (process.env.FONTDELAY) await new Promise(f => setTimeout(f, +process.env.FONTDELAY)); const f = path.join(FONTS, r.request().url().replace("https://fonts.gstatic.com/", "").replace(/\//g, "_"));
        return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(f) }) : r.abort(); });
    }
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
    await page.clock.setFixedTime(new Date("2026-12-10T12:00:00Z"));
    await page.goto(BASE + q, { waitUntil: "load" });
    await page.waitForTimeout(4000);
    const tag = sz + "-" + q0.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
    // visit every section (the card's letter, ground and props draw when near), then come back and shoot each
    const stops = await page.evaluate(() => { const y = el => el ? el.getBoundingClientRect().top + scrollY : 0;
      return [0, y(document.querySelector("#tele")) - 120, y(document.querySelector("#modules")) - 80, y(document.querySelector("#transmission")) - 60, y(document.querySelector("#log")) - 200, 1e6]; });
    for (const y of stops) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(1500); }
    await page.waitForFunction(() => document.querySelector(".mark.ready") || document.querySelector(".pac3d.flat"), null, { timeout: 30000 }).catch(() => errs.push("letter not ready"));
    await page.waitForTimeout(2000);
    for (let i = 0; i < stops.length; i++) {
      await page.evaluate(y => scrollTo(0, y), stops[i]); await page.waitForTimeout(i === 0 ? 2500 : 1800);
      await page.screenshot({ path: path.join(OUT, `${tag}-${i}.png`) });
    }
    console.log(label, cfg, errs.length ? "ERRORS: " + errs.join(" | ") : "ok");
    await ctx.close();
  }
  await browser.close();
})();
