// How fast the painted backgrounds land (sky/sky.js): every SKYPIC.render call (when, how long, picture or not), the
// main thread's long tasks, and a screenshot at 0.6 s and at the end.
// Run: node dev/sky-perf.js [label] [config ...]   config = "desk|phone:QUERY[:fail]", e.g. "phone:?sky=night"
//   GeoJS answers London after 150 ms (":fail" = a 500, like dev/perf.js); Open-Meteo always 500. First visit, empty caches.
//   "final" = the end of the last render that returned a picture. Screenshots in dev/out/skyperf-<label>-*.png
// SwiftShader GL, so GPU time is CPU time: compare runs back to back, not to a phone.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), PORT = 8765, BASE = `http://localhost:${PORT}/`;
try { execSync(`curl -s localhost:${PORT} >/dev/null`); } catch (e) {
  require("child_process").spawn("python3", ["-m", "http.server", String(PORT)], { cwd: ROOT, detached: true, stdio: "ignore" }).unref();
  execSync("sleep 1");
}
const SIZES = { desk: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const CONFIGS = ["desk:?sky=deep", "desk:?sky=bloom", "desk:?sky=night", "desk:?sky=orbit", "phone:?sky=deep", "phone:?sky=bloom", "phone:?sky=night", "phone:?sky=orbit"];
const label = process.argv[2] || "run", list = process.argv.length > 3 ? process.argv.slice(3) : CONFIGS;
const THREE = "/tmp/three.module.min.js";
const INIT = () => {
  const P = window.__sp = { lt: [], r: [] }, t = () => Math.round(performance.now());
  try { new PerformanceObserver(l => l.getEntries().forEach(e => P.lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true }); } catch (e) {}
  let pic; Object.defineProperty(window, "SKYPIC", { configurable: true, get: () => pic, set: v => { const r = v.render;
    v.render = (...a) => { const t0 = t(), o = r(...a); P.r.push([t0, t() - t0, o ? (o.width > 8 ? "pic" : "stub") : "null"]); return o; }; pic = v; } });
};
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  fs.mkdirSync(path.join(__dirname, "out"), { recursive: true });
  const rows = [];
  for (const cfg of list) {
    const [sz, q, mode] = cfg.split(":");
    const ctx = await browser.newContext(SIZES[sz]);
    await ctx.addInitScript(INIT);
    await ctx.route(/open-meteo/, r => r.fulfill({ status: 500, body: "" }));
    await ctx.route(/geojs/, async r => { if (mode === "fail") return r.fulfill({ status: 500, body: "" });
      await new Promise(f => setTimeout(f, 150));
      r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ latitude: "51.5", longitude: "-0.12", city: "London", country_code: "GB" }) }); });
    if (fs.existsSync(THREE)) await ctx.route(/cdn\.jsdelivr\.net\/npm\/three/, r => r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(THREE) }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const page = await ctx.newPage(); page.on("pageerror", e => console.log("  PAGE ERROR", e.message));
    const tag = `${label}-${sz}-${q.replace(/[^a-z0-9]+/gi, "_")}${mode ? "-" + mode : ""}`;
    page.goto(BASE + q + (q.includes("skytime") ? "" : (q.includes("?") ? "&" : "?") + "skytime=2026-12-06T21:30Z")).catch(() => {});
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(__dirname, "out", `skyperf-${tag}-early.png`) }).catch(() => {});
    await page.waitForTimeout(9400);
    await page.screenshot({ path: path.join(__dirname, "out", `skyperf-${tag}.png`) });
    const a = await page.evaluate(() => { const nav = performance.getEntriesByType("navigation")[0], p = performance.getEntriesByType("paint").find(e => e.name === "first-contentful-paint");
      const res = performance.getEntriesByType("resource").filter(e => /\/sky\/|geojs/.test(e.name)).map(e => `${e.name.replace(/^.*\/(sky\/)?/, "").replace(/\?.*/, "")} ${Math.round(e.startTime)}-${Math.round(e.responseEnd)}`);
      return { fcp: Math.round(p ? p.startTime : -1), dcl: Math.round(nav.domContentLoadedEventEnd), res, ...JSON.parse(JSON.stringify(window.__sp)) }; });
    const pics = a.r.filter(e => e[2] === "pic"), fin = pics.length ? pics[pics.length - 1][0] + pics[pics.length - 1][1] : -1, firstPic = pics.length ? pics[0][0] + pics[0][1] : -1;
    const lt = a.lt.filter(x => x[0] < 10000), sum = lt.reduce((s, x) => s + x[1], 0);
    const row = { cfg, fcp: a.fcp, dcl: a.dcl, firstPic, final: fin, renders: a.r.map(e => `${e[0]}+${e[1]}${e[2] === "pic" ? "" : "(" + e[2] + ")"}`).join(" "), ltN: lt.length, ltSum: sum, ltMax: Math.max(0, ...lt.map(x => x[1])) };
    rows.push(row);
    if (process.env.RES) console.log("   ", a.res.join(" | "));
    console.log(`${label} ${cfg}: fcp ${row.fcp} dcl ${row.dcl} | first picture ${firstPic} final ${fin} | long tasks ${row.ltN} sum ${sum} max ${row.ltMax} | renders ${row.renders}`);
    await ctx.close();
  }
  fs.writeFileSync(path.join(__dirname, "out", `skyperf-${label}.json`), JSON.stringify(rows, null, 1));
  await browser.close();
})();
