// Load-time measurements (main-thread long tasks, first paint, when the sky picture, the letter and the ground appear).
// Run: node dev/perf.js [label] [config ...]   (serves the repo on :8765 if nothing is there)
//   config = "desk|phone:QUERY", e.g. "desk:?ground=4&sky=deep". default: a fixed set (see CONFIGS)
// Each config is loaded twice in one browser profile: "first" (empty caches) and "again" (same profile, caches warm).
// APIs are mocked (500), three.js and Google Fonts are served from /tmp copies if present (less network noise).
// SwiftShader GL, so GPU timings are CPU timings: compare runs back to back, not to a phone.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), PORT = 8765, BASE = `http://localhost:${PORT}/`;
try { execSync(`curl -s localhost:${PORT} >/dev/null`); } catch (e) {
  require("child_process").spawn("python3", ["-m", "http.server", String(PORT)], { cwd: ROOT, detached: true, stdio: "ignore" }).unref();
  execSync("sleep 1");
}
const SIZES = { desk: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const CONFIGS = ["desk:?sky=dust&ground=0", "desk:?sky=dust&ground=1", "desk:?sky=deep&ground=4", "desk:?sky=greenhouse&ground=5", "desk:?sky=bloom&ground=7",
  "phone:?sky=dust&ground=0", "phone:?sky=deep&ground=6", "phone:?sky=night&ground=4"];
const label = process.argv[2] || "run", list = process.argv.length > 3 ? process.argv.slice(3) : CONFIGS;
const THREE = "/tmp/three.module.min.js", FONTS = "/tmp/fontcache";

const INIT = () => {
  const P = window.__perf = { lt: [], ev: [] }, t = () => Math.round(performance.now()), ev = (k, x) => P.ev.push([k, t(), x]);
  try { new PerformanceObserver(l => l.getEntries().forEach(e => P.lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true }); } catch (e) {}
  let pic; Object.defineProperty(window, "SKYPIC", { configurable: true, get: () => pic, set: v => { const r = v.render; v.render = (...a) => { const t0 = t(), o = r(...a); ev("sky", [t0, t() - t0, !!o]); return o; }; pic = v; } });
  const seen = new Set();
  new MutationObserver(ms => ms.forEach(m => {
    const el = m.target;
    if (m.type === "attributes" && el.classList) {
      if (el.matches(".mark.ready") && !seen.has("letter")) { seen.add("letter"); ev("letter"); }
      if (el.matches(".paper") && m.attributeName === "style" && /url\(/.test(el.style.backgroundImage) && el.style.backgroundImage !== el.__bg) { el.__bg = el.style.backgroundImage; ev("ground"); }
    }
    if (m.type === "childList") m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.matches("canvas.vitrine")) ev("vitrine"); });
  })).observe(document, { subtree: true, attributes: true, attributeFilter: ["class", "style"], childList: true });
};

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const rows = [];
  for (const cfg of list) {
    const [sz, q] = cfg.split(":");
    const ctx = await browser.newContext(SIZES[sz]);
    await ctx.addInitScript(INIT);
    await ctx.route(/geojs|open-meteo/, r => r.fulfill({ status: 500, body: "" }));
    if (fs.existsSync(THREE)) await ctx.route(/cdn\.jsdelivr\.net\/npm\/three/, r => r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(THREE) }));
    if (fs.existsSync(FONTS + "/fonts.css")) {
      await ctx.route(/fonts\.googleapis\.com/, r => r.fulfill({ status: 200, contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(FONTS + "/fonts.css") }));
      await ctx.route(/fonts\.gstatic\.com/, r => { const f = path.join(FONTS, r.request().url().replace("https://fonts.gstatic.com/", "").replace(/\//g, "_"));
        return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(f) }) : r.abort(); });
    }
    for (const visit of ["first", "again"]) {
      const page = await ctx.newPage(); page.on("pageerror", e => console.log("  PAGE ERROR", e.message));
      await page.goto(BASE + q, { waitUntil: "load" });
      // no scrolling: wait for the letter (max 40 s) and a quiet main thread
      await page.waitForFunction(() => document.querySelector(".mark.ready"), null, { timeout: 40000 }).catch(() => {});
      await page.waitForTimeout(2500);
      const a = await page.evaluate(() => { const p = performance.getEntriesByType("paint").find(e => e.name === "first-contentful-paint"), nav = performance.getEntriesByType("navigation")[0];
        const gi = performance.getEntriesByType("resource").find(e => /ground\/baked\/.*\.jpg/.test(e.name));   // the baked ground (GBAKE): when its bytes were in
        return { fcp: Math.round(p ? p.startTime : -1), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), gimg: gi ? Math.round(gi.responseEnd) : "-", ...JSON.parse(JSON.stringify(window.__perf)) }; });
      // then scroll the card into view and see how long until its ground is there
      const t0 = await page.evaluate(() => { const c = document.querySelector(".paper"); c.scrollIntoView({ block: "center" }); return performance.now(); });
      await page.waitForFunction(n => window.__perf.ev.filter(e => e[0] === "ground").length > n, a.ev.filter(e => e[0] === "ground").length, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(600);
      const b = await page.evaluate(() => JSON.parse(JSON.stringify(window.__perf)));
      const g = b.ev.filter(e => e[0] === "ground"), ltAll = b.lt, before = a.lt;
      const sum = l => l.reduce((s, x) => s + x[1], 0), first = k => (a.ev.find(e => e[0] === k) || [])[1] ?? "-";
      const sky = a.ev.filter(e => e[0] === "sky").map(e => `${e[2][0]}+${e[2][1]}${e[2][2] ? "" : "(null)"}`).join(" ");
      const afterScroll = g.find(e => e[1] >= t0);
      rows.push({ cfg, visit, fcp: a.fcp, load: a.load, gimg: a.gimg, ltN: before.length, ltSum: sum(before), ltMax: Math.max(0, ...before.map(x => x[1])), letter: first("letter"),
        ground: g.map(e => e[1]).join(","), groundAfterScroll: afterScroll ? afterScroll[1] - Math.round(t0) : "-", ltScroll: sum(ltAll.filter(x => x[0] >= t0)), sky });
      const r = rows[rows.length - 1];
      console.log(`${label} ${cfg} ${visit}: fcp ${r.fcp} load ${r.load} | long tasks ${r.ltN} sum ${r.ltSum} max ${r.ltMax} | letter ${r.letter} | ground at ${r.ground || "-"} (baked image in ${r.gimg}) (after scroll +${r.groundAfterScroll}, long ${r.ltScroll}) | sky ${sky}`);
      await page.close();
    }
    await ctx.close();
  }
  fs.mkdirSync(path.join(__dirname, "out"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "out", `perf-${label}.json`), JSON.stringify(rows, null, 1));
  await browser.close();
})();
