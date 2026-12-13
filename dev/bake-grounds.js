// Bakes the letter card's live grounds into plain images, so the card shows its finished background as soon as the page
// does, instead of a plain colour until the generator has run (1–3 s of main thread, late). The generators stay the
// source: this script runs the page's own code in Chromium at a few reference layouts and saves what it draws.
//   node dev/bake-grounds.js              (bakes every ground at every reference layout; ~3–5 min)
//   node dev/bake-grounds.js g4 slab1     (only those grounds; the other manifest entries are kept)
//   node dev/bake-grounds.js p390         (only that reference layout, for every ground whose generator hasn't changed)
//   node dev/bake-grounds.js --check      (only says whether every baked image still matches its generator's source)
// Run it after ANY change to a ground's script (SLAB, GROUND, GROUND 4, ground/*.js), the card's layout (padding, grid,
// fonts, the copy), or the list below. Output: ground/baked/<id>-<ref>.jpg (+ <id>-<ref>-ov.webp for the vitrine's glass)
// and ground/baked/manifest.json; the manifest is also written into index.html between the GBAKE markers (so the page
// knows what's there without a request). Each entry carries the generator's source hash, the same one GCACHE uses
// (GCACHE.hash of the script's text): the page compares it once the generator script has loaded, and if it differs the
// generator draws live as before (the baked picture is only a stale preview then; --check catches it first).
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), PORT = 8765, BASE = `http://localhost:${PORT}/`, OUT = path.join(ROOT, "ground", "baked");
const THREE = "/tmp/three.module.min.js", FONTS = "/tmp/fontcache";

// the grounds in the live rotation: id (GCACHE's) → query, and where the generator's source is
const IDS = {
  slab1: { q: "desk=4", inline: "/* ---------- SLAB: three more desks" },
  g1: { q: "ground=1", inline: "/* ---------- GROUND: where the letter was found" },
  g4: { q: "ground=4", inline: "  if (window.GROUND_N !== 4) return;" },
  g5: { q: "ground=5", file: "ground/moss.js" },
  g6: { q: "ground=6", file: "ground/rubble.js" },
  g7: { q: "ground=7&nolabel", file: "ground/vitrine2.js", ov: true },
  g11: { q: "ground=11", file: "ground/deck.js" },
};
// reference layouts. d = two columns (every desktop ≥1280 px wide gets exactly this card), p = one column (phones),
// t = one column, tablet. the page scales the nearest one by .68–1.1 (see GBAKE in index.html); outside that the generator draws
const REFS = {
  d2: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  d1: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  p360: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  p375: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  p390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  p412: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  p430: { viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  t768: { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },   // one column, tablets (scaled ~.7–1.1: ~540–880 px wide)
};
const Q = { bg: .85, ov: .9 };   // JPEG quality of the background (the live draw used .9); the overlay is WebP (lossy, with alpha: PNG was 3x bigger)

// GCACHE.hash, copied (checked against the page's own during the bake)
const hash = s => { let a = 0x811c9dc5, b = 0x01000193; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) ^ (b >>> 15); }
  return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0") + s.length.toString(36); };
const html = () => fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const source = (id, h = html()) => { const g = IDS[id]; if (g.file) return fs.readFileSync(path.join(ROOT, g.file), "utf8");
  const i = h.indexOf(g.inline); if (i < 0) throw new Error("marker not found for " + id);
  const a = h.lastIndexOf("<script>", i) + 8, b = h.indexOf("</script>", i); return h.slice(a, b).replace(/\r\n?/g, "\n"); };
const MF = path.join(OUT, "manifest.json");
const readMF = () => fs.existsSync(MF) ? JSON.parse(fs.readFileSync(MF, "utf8")) : { v: 1, refs: {}, grounds: {} };

if (process.argv.includes("--check")) {
  const m = readMF(), h = html(); let bad = 0;
  for (const id of Object.keys(IDS)) {
    const e = m.grounds[id], now = hash(source(id, h));
    if (!e) { console.log(`${id}: NOT BAKED`); bad++; continue; }
    const miss = Object.values(e.imgs).flatMap(r => [r.f, r.ov]).filter(f => f && !fs.existsSync(path.join(OUT, f)));
    if (e.hash !== now || miss.length) { console.log(`${id}: STALE (${e.hash !== now ? "generator changed" : "missing " + miss.join(" ")})`); bad++; }
    else console.log(`${id}: ok (${Object.keys(e.imgs).length} layouts, ${(Object.values(e.imgs).reduce((s, r) => s + r.kb + (r.ovkb || 0), 0) / 1024).toFixed(1)} MB)`);
  }
  const inPage = /\/\*GBAKE\*\/([\s\S]*?)\/\*\/GBAKE\*\//.exec(h);
  if (!inPage || inPage[1].trim() !== JSON.stringify(m)) { console.log("index.html's copy of the manifest is out of date"); bad++; }
  console.log(bad ? "run: node dev/bake-grounds.js" : "all baked grounds match their generators");
  process.exit(bad ? 1 : 0);
}

const INIT = () => {
  // remember the canvases that become a data: URL, to read the exact pixels back (not the q.9 JPEG)
  const td = HTMLCanvasElement.prototype.toDataURL; window.__cv = [];
  HTMLCanvasElement.prototype.toDataURL = function (t, q) { const s = td.call(this, t, q); if (/jpeg/.test(t || "")) { window.__cv.push({ c: this, s }); if (window.__cv.length > 6) window.__cv.shift(); } return s; };
};

(async () => {
  try { execSync(`curl -s localhost:${PORT} >/dev/null`); } catch (e) {
    require("child_process").spawn("python3", ["-m", "http.server", String(PORT)], { cwd: ROOT, detached: true, stdio: "ignore" }).unref(); execSync("sleep 1"); }
  fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv.slice(2).filter(a => IDS[a]), ids = only.length ? only : Object.keys(IDS);
  const onlyRefs = process.argv.slice(2).filter(a => REFS[a]);   // e.g. node dev/bake-grounds.js t768: only that layout (the others are kept)
  const m = readMF(); m.refs = {};
  for (const [r, o] of Object.entries(REFS)) m.refs[r] = { vw: o.viewport.width, dpr: o.deviceScaleFactor, one: !!o.isMobile };
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const id of ids) {
    const g = IDS[id], src = source(id), e = { hash: hash(src), imgs: {} };
    if (onlyRefs.length) { const old = m.grounds[id]; if (!old || old.hash !== e.hash) throw new Error(`${id} changed since its last bake: bake every layout`);
      for (const r of Object.keys(REFS)) if (!onlyRefs.includes(r) && old.imgs[r]) e.imgs[r] = old.imgs[r]; }
    for (const [ref, opt] of Object.entries(REFS)) {
      if (onlyRefs.length && !onlyRefs.includes(ref)) continue;
      const ctx = await browser.newContext(opt);
      await ctx.addInitScript(INIT);
      await ctx.route(/geojs|open-meteo/, r => r.fulfill({ status: 500, body: "" }));
      if (fs.existsSync(THREE)) await ctx.route(/cdn\.jsdelivr\.net\/npm\/three/, r => r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(THREE) }));
      if (fs.existsSync(FONTS + "/fonts.css")) {
        await ctx.route(/fonts\.googleapis\.com/, r => r.fulfill({ status: 200, contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(FONTS + "/fonts.css") }));
        await ctx.route(/fonts\.gstatic\.com/, r => { const f = path.join(FONTS, r.request().url().replace("https://fonts.gstatic.com/", "").replace(/\//g, "_"));
          return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(f) }) : r.abort(); });
      }
      const page = await ctx.newPage(); page.on("pageerror", x => console.log("  PAGE ERROR", x.message));
      await page.goto(`${BASE}?sky=dust&nobake&${g.q}`, { waitUntil: "load" });
      await page.waitForFunction(() => document.querySelector(".mark.ready"), null, { timeout: 60000 }).catch(() => console.log("  (letter not ready)"));
      if (id.startsWith("slab")) await page.waitForFunction(() => document.querySelector(".paper canvas.pencil"), null, { timeout: 30000 }).catch(() => console.log("  (no pencil)"));
      await page.evaluate(() => document.querySelector(".paper").scrollIntoView({ block: "center" }));
      // wait until the background has been drawn and nothing has redrawn for 2.5 s
      let n = -1, still = 0;
      for (let t = 0; t < 120 && still < 5; t++) { await page.waitForTimeout(500); const k = await page.evaluate(() => window.__cv.length + "|" + document.querySelector(".paper").style.backgroundImage.length); still = k === n && !/^0/.test(k) ? still + 1 : 0; n = k; }
      const out = await page.evaluate(async ({ id, g, Q }) => {
        const card = document.querySelector(".paper"), bg = card.style.backgroundImage, hit = window.__cv.find(o => bg.includes(o.s));
        if (!hit) return { err: "background canvas not found" };
        const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(",")[1]); f.readAsDataURL(b); });
        const enc = (c, t, q) => new Promise(r => c.toBlob(r, t, q)).then(b64);
        const cr = card.getBoundingClientRect(), rel = el => { const b = el.getBoundingClientRect(); return [b.left - cr.left, b.top - cr.top, b.width, b.height].map(v => +v.toFixed(2)); };
        const ovc = card.querySelector(":scope > canvas.vitrine");
        // the generator's source, hashed by the page's own GCACHE.hash (to check the copy above)
        const text = g.file ? await fetch("/" + g.file).then(r => r.text()) : [...document.scripts].find(s => s.textContent.includes(g.inline)).textContent;
        return { W: card.clientWidth, H: card.clientHeight, bs: card.style.backgroundSize, cw: hit.c.width, ch: hit.c.height, lab: card.__vlab || null, mark: rel(card.querySelector(".mark")), text: rel(card.querySelector(".mark + div")),
          pageHash: GCACHE.hash(text), jpg: await enc(hit.c, "image/jpeg", Q.bg), png: await enc(hit.c, "image/png"),
          ov: ovc ? await enc(ovc, "image/webp", Q.ov) : null, ovpng: ovc ? await enc(ovc, "image/png") : null, ow: ovc && ovc.width, oh: ovc && ovc.height };
      }, { id, g, Q });
      await ctx.close();
      if (out.err) throw new Error(`${id} ${ref}: ${out.err}`);
      if (out.pageHash !== e.hash) throw new Error(`${id}: the page hashes its source as ${out.pageHash}, this script as ${e.hash}`);
      const f = `${id}-${ref}.jpg`, buf = Buffer.from(out.jpg, "base64"); fs.writeFileSync(path.join(OUT, f), buf);
      fs.mkdirSync(path.join(__dirname, "out", "bake"), { recursive: true }); fs.writeFileSync(path.join(__dirname, "out", "bake", `${id}-${ref}.png`), Buffer.from(out.png, "base64"));   // lossless, for diffs
      const r = { f, lab: out.lab || undefined, W: out.W, H: out.H, iw: out.cw, ih: out.ch, mark: out.mark, text: out.text, kb: Math.round(buf.length / 1024) };
      if (out.ov) { const fo = `${id}-${ref}-ov.webp`, ob = Buffer.from(out.ov, "base64"); fs.writeFileSync(path.join(OUT, fo), ob); Object.assign(r, { ov: fo, ow: out.ow, oh: out.oh, ovkb: Math.round(ob.length / 1024) });
        fs.writeFileSync(path.join(__dirname, "out", "bake", `${id}-${ref}-ov.png`), Buffer.from(out.ovpng, "base64")); }
      e.imgs[ref] = r;
      console.log(`${id} ${ref}: card ${out.W}×${out.H}, image ${out.cw}×${out.ch}, ${r.kb} KB${r.ov ? ` + glass ${r.ovkb} KB` : ""}`);
    }
    m.grounds[id] = e;
    fs.writeFileSync(MF, JSON.stringify(m, null, 1));
  }
  await browser.close();
  // the page's own copy (one line, between the markers in the head script)
  const h = html(), re = /\/\*GBAKE\*\/[\s\S]*?\/\*\/GBAKE\*\//;
  if (!re.test(h)) console.log("GBAKE markers not found in index.html: the page's copy was NOT updated");
  else { fs.writeFileSync(path.join(ROOT, "index.html"), h.replace(re, `/*GBAKE*/${JSON.stringify(m)}/*/GBAKE*/`)); console.log("index.html's copy of the manifest updated"); }
  for (const id of Object.keys(IDS)) if (m.grounds[id] && hash(source(id)) !== m.grounds[id].hash) console.log(`note: ${id} is stale`);
})();
