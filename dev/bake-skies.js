// Bakes the backgrounds that depend only on the screen and the seed (deep, bloom) into pictures, with the real code
// (sky/sky.js + sky/scenes.js, run in Chromium with SwiftShader GL), so the page shows one at once instead of running the
// shader (CLAUDE.md §8b).
//   node dev/bake-skies.js            bake every scene below → sky/baked/*.webp + sky/baked/manifest.json, and write the
//                                     manifest into index.html's SKY head script (between /*BAKED*/ and /*/BAKED*/)
//   node dev/bake-skies.js deep       only that scene (the others keep their entries)
//   node dev/bake-skies.js --check    is every baked scene still what its code paints? exit 1 if not (a stale bake isn't
//                                     an error on the page: it paints live, slowly, as before)
// Re-run it after any change to a baked scene's shader or draw code, the shared HEAD, the HAZE shader or HAZES.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), PORT = 8765, BASE = `http://localhost:${PORT}/`, OUT = path.join(ROOT, "sky", "baked");
const MAN = path.join(OUT, "manifest.json"), INDEX = path.join(ROOT, "index.html");
// the seeds (any of the live random seeds 0–97 would do; picked so deep's avenue starts at four different blocks: round(seed) % 9)
const SCENES = { deep: [12.37, 31.6, 46.2, 70.8], bloom: [8.4, 23.9, 51.3, 88.6] };
// desktop at the size the owner checks (16:10), 16:9 and 4:3 (the scenes are framed by the screen's height, so the
// nearest shape scaled up is the live framing; a 16:10 picture on a 16:9 screen lost the bottom 10%: bloom's ridges), and a
// tall modern phone; all at 2x (sky.js never paints above 2x). the head script picks the nearest shape
const SIZES = { d: { w: 1440, h: 900, k: 2 }, w: { w: 1600, h: 900, k: 2 }, t: { w: 1200, h: 900, k: 2 }, p: { w: 430, h: 932, k: 2, mobile: true } };
const QUALITY = .9;
try { execSync(`curl -s localhost:${PORT} >/dev/null`); } catch (e) {
  require("child_process").spawn("python3", ["-m", "http.server", String(PORT)], { cwd: ROOT, detached: true, stdio: "ignore" }).unref();
  execSync("sleep 1");
}
const args = process.argv.slice(2), CHECK = args.includes("--check"), only = args.filter(a => !a.startsWith("--"));
const readMan = () => { try { return JSON.parse(fs.readFileSync(MAN, "utf8")); } catch (e) { return {}; } };

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const open = async (sz, q) => {
    const S = SIZES[sz], ctx = await browser.newContext({ viewport: { width: S.w, height: S.h }, deviceScaleFactor: S.k, isMobile: !!S.mobile, hasTouch: !!S.mobile });
    await ctx.route(/geojs|open-meteo/, r => r.fulfill({ status: 500, body: "" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, r => r.abort());
    const page = await ctx.newPage(); page.on("pageerror", e => console.log("  PAGE ERROR", e.message));
    // glass=plain: the page itself doesn't paint the sky; we call the painter once, at exactly the bake size
    await page.goto(BASE + q + "&glass=plain&skynocache", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.SKYPIC && window.SKYPIC.bakeHash);
    return { ctx, page };
  };
  const man = readMan();
  if (CHECK) {
    let bad = 0;
    for (const name of Object.keys(SCENES)) {
      const { ctx, page } = await open("d", `?sky=${name}&skylive`);
      const h = await page.evaluate(() => SKYPIC.bakeHash()); await ctx.close();
      const ok = man[name] && man[name].hash === h; if (!ok) bad++;
      console.log(`${name}: ${ok ? "baked pictures are current" : man[name] ? "STALE (the code changed since the bake): run node dev/bake-skies.js " + name : "not baked"}`);
    }
    const inl = (fs.readFileSync(INDEX, "utf8").match(/\/\*BAKED\*\/(.*?)\/\*\/BAKED\*\//) || [])[1];
    if (inl !== JSON.stringify(man)) { bad++; console.log("index.html's BAKED line doesn't match sky/baked/manifest.json: run the bake"); }
    await browser.close(); process.exit(bad ? 1 : 0);
  }
  fs.mkdirSync(OUT, { recursive: true });
  for (const name of Object.keys(SCENES)) {
    if (only.length && !only.includes(name)) continue;
    const ent = { hash: "", v: SCENES[name].map(seed => ({ seed })) };
    for (const sz of Object.keys(SIZES)) {
      const S = SIZES[sz];
      for (const [i, seed] of SCENES[name].entries()) {
        const { ctx, page } = await open(sz, `?sky=${name}&skyseed=${seed}`);
        const t0 = Date.now();
        const r = await page.evaluate(async ([w, h, k, Q]) => {
          const c = SKYPIC.render(w, h, k); if (!c || c.width < 8) return null;
          const blob = await new Promise(f => c.toBlob(f, "image/webp", Q)), buf = new Uint8Array(await blob.arrayBuffer());
          // how far the WebP is from the live render, pixel by pixel
          const a = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, bm = await createImageBitmap(blob), d = document.createElement("canvas");
          d.width = c.width; d.height = c.height; const dx = d.getContext("2d"); dx.drawImage(bm, 0, 0); const b = dx.getImageData(0, 0, d.width, d.height).data;
          let se = 0, mx = 0, n = 0; for (let j = 0; j < a.length; j += 4) for (let ch = 0; ch < 3; ch++) { const e = a[j + ch] - b[j + ch]; se += e * e; mx = Math.max(mx, Math.abs(e)); n++; }
          let s = ""; for (let j = 0; j < buf.length; j += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(j, j + 0x8000));
          return { b64: btoa(s), W: c.width, H: c.height, light: SKY.light, stops: SKY.stops, hash: SKYPIC.bakeHash(), psnr: 10 * Math.log10(255 * 255 / (se / n)), mx };
        }, [S.w, S.h, S.k, QUALITY]);
        await ctx.close();
        if (!r) throw new Error(`${name} ${sz} ${seed}: no picture`);
        const f = `${name}-${i}-${sz}.webp`; fs.writeFileSync(path.join(OUT, f), Buffer.from(r.b64, "base64"));
        ent.hash = r.hash;
        ent.v[i][sz] = { f, w: S.w, h: S.h, l: r.light ? [+r.light.x.toFixed(1), +r.light.y.toFixed(1)] : null, s: r.stops };
        console.log(`${name} seed ${seed} ${sz} ${r.W}x${r.H}: ${f} ${Math.round(r.b64.length * .75 / 1024)} KB, vs live render PSNR ${r.psnr.toFixed(1)} dB, max diff ${r.mx} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
      }
    }
    man[name] = ent;
  }
  fs.writeFileSync(MAN, JSON.stringify(man, null, 1) + "\n");
  const src = fs.readFileSync(INDEX, "utf8"), re = /\/\*BAKED\*\/.*?\/\*\/BAKED\*\//;
  if (!re.test(src)) throw new Error("index.html: no /*BAKED*/ … /*/BAKED*/ in the SKY head script");
  fs.writeFileSync(INDEX, src.replace(re, () => `/*BAKED*/${JSON.stringify(man)}/*/BAKED*/`));
  console.log("manifest written to sky/baked/manifest.json and index.html");
  await browser.close();
})();
