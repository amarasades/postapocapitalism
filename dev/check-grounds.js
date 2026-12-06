// Checks the baked grounds (GBAKE) against the live generators: for each ground and viewport, loads the page twice
// (baked, and ?nobake = the generator drawing as before), screenshots the card and diffs them; also reports when the
// card's picture was there. node dev/check-grounds.js [w,h,dpr,mobile ...] [-- g1 g4 ...]
// screenshots: dev/out/grounds/<id>-<w>-{baked,live,diff}.png
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), BASE = "http://localhost:8765/", OUT = path.join(__dirname, "out", "grounds");
const THREE = "/tmp/three.module.min.js", FONTS = "/tmp/fontcache";
const Q = { slab1: "desk=4", g1: "ground=1", g4: "ground=4", g5: "ground=5", g6: "ground=6", g7: "ground=7" };
const args = process.argv.slice(2), dd = args.indexOf("--"), sizes = (dd < 0 ? args : args.slice(0, dd)), ids = dd < 0 ? Object.keys(Q) : args.slice(dd + 1);
const VP = (sizes.length ? sizes : ["1440,900,2,0", "390,844,2,1"]).map(s => s.split(",").map(Number));
const INIT = () => { window.__gen = 0; const td = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function (t, q) { if (/jpeg/.test(t || "")) window.__gen++; return td.call(this, t, q); }; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const [w, h, dpr, mob] of VP) for (const id of ids) {
    const shots = {};
    for (const mode of ["baked", "live"]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: !!mob, hasTouch: !!mob });
      await ctx.addInitScript(INIT);
      await ctx.route(/geojs|open-meteo/, r => r.fulfill({ status: 500, body: "" }));
      await ctx.route(/cdn\.jsdelivr\.net\/npm\/three/, r => r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(THREE) }));
      await ctx.route(/fonts\.googleapis\.com/, r => r.fulfill({ status: 200, contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(FONTS + "/fonts.css") }));
      await ctx.route(/fonts\.gstatic\.com/, r => { const f = path.join(FONTS, r.request().url().replace("https://fonts.gstatic.com/", "").replace(/\//g, "_"));
        return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(f) }) : r.abort(); });
      const page = await ctx.newPage(); page.on("pageerror", e => console.log("  PAGE ERROR", e.message)); page.on("console", m => /ground/.test(m.text()) && console.log("  console:", m.text()));
      await page.goto(`${BASE}?sky=dust&${Q[id]}${mode === "live" ? "&nobake" : ""}`, { waitUntil: "load" });
      await page.waitForFunction(() => document.querySelector(".mark.ready"), null, { timeout: 60000 }).catch(() => {});
      await page.evaluate(() => document.querySelector(".paper").scrollIntoView({ block: "center" }));
      for (let t = 0; t < 40; t++) { await page.waitForTimeout(500); if (await page.evaluate(m => m === "baked" ? t > 6 : window.__gen > 0, mode).catch(() => false)) break; }
      await page.waitForTimeout(3000);
      // no letter, no lamp, no pencil: only the ground (they're the same code either way)
      if (process.env.ALL) await page.evaluate(() => { window.__all = 1; });   // ALL=1: keep the letter, lamp, pencil and text
      const info = await page.evaluate(() => { const c = document.querySelector(".paper"), st = c.style;
        if (!window.__all) for (const e of c.querySelectorAll(".mark, canvas.props, canvas.lamp, canvas.lampbase, canvas.lamplight, canvas.pencil, .mark + div")) e.style.visibility = "hidden";
        const r = performance.getEntriesByType("resource").find(e => /ground\/baked\/.*\.jpg/.test(e.name)), nav = performance.getEntriesByType("navigation")[0], fcp = performance.getEntriesByType("paint").find(e => e.name === "first-contentful-paint");
        return { W: c.clientWidth, H: c.clientHeight, gen: window.__gen, bs: st.backgroundSize, bp: st.backgroundPosition, file: (/baked\/([^"]+)/.exec(st.backgroundImage) || [])[1] || (st.backgroundImage ? "data" : "-"),
          imgEnd: r ? Math.round(r.responseEnd) : null, fcp: fcp ? Math.round(fcp.startTime) : null, load: Math.round(nav.loadEventEnd), ov: !!c.querySelector("canvas.vitrine") }; });
      await page.waitForTimeout(200);
      const f = path.join(OUT, `${id}-${w}-${mode}.png`); await page.locator(".paper").screenshot({ path: f });
      shots[mode] = f;
      console.log(`${id} ${w}x${h}@${dpr} ${mode}: card ${info.W}×${info.H} bg ${info.file} size ${info.bs} pos ${info.bp || "-"}${info.ov ? " +glass" : ""} | generator draws ${info.gen} | fcp ${info.fcp} img ${info.imgEnd ?? "-"} load ${info.load}`);
      await ctx.close();
    }
    try { const d = execSync(`compare -metric AE -fuzz 6% "${shots.baked}" "${shots.live}" "${path.join(OUT, `${id}-${w}-diff.png`)}" 2>&1 || true`).toString().trim();
      const ps = execSync(`compare -metric PSNR "${shots.baked}" "${shots.live}" null: 2>&1 || true`).toString().trim();
      console.log(`  diff: ${d} px differ >6%, PSNR ${ps}`); } catch (e) { console.log("  diff failed", e.message); }
  }
  await browser.close();
})();
