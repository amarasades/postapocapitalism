// Whole-page speed: load + 10 s idle + a scroll to the bottom, with CPU and network throttling, a CDP trace and a JS
// sampling profile. Prints first paint / LCP / long tasks / when the sky, letter and ground are final / scroll frame times /
// WebGL contexts alive / bytes, and main-thread time by phase (trace events) and by script section (profile).
// Run: node dev/speed.js [label] [config ...]    config = "desk|phone|phonegl:QUERY[:cpu]", e.g. "phonegl:?sky=deep&ground=4:6"
//   desk = 1440×900 dpr 1, CPU 4x · phone = 390×844 dpr 3 touch (Chromium's own path, LG) · phonegl = phone + ?glass=gl (the iPhone path), CPU 6x
//   network: 9 Mbit/s, 150 ms RTT, empty caches. APIs mocked (London). three.js / fonts served from /tmp copies when present.
//   BASE=https://postapocapitalism.org/ to measure the live site. SCROLL=0 skips the scroll. TRACE=1 keeps the trace json.
// SwiftShader GL: GPU work is CPU work here. Compare runs back to back, not to a phone.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), PORT = 8765, BASE = process.env.BASE || `http://localhost:${PORT}/`;
if (!process.env.BASE) try { execSync(`curl -s localhost:${PORT} >/dev/null`); } catch (e) {
  require("child_process").spawn("python3", ["-m", "http.server", String(PORT)], { cwd: ROOT, detached: true, stdio: "ignore" }).unref(); execSync("sleep 1"); }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 };
const SIZES = { desk: [{ viewport: { width: 1440, height: 900 } }, 4, ""], phone: [PHONE, 6, ""], phonegl: [PHONE, 6, "glass=gl"] };
const CONFIGS = ["desk:?sky=dust&ground=0", "phonegl:?sky=dust&ground=0", "phonegl:?sky=deep&ground=4", "phonegl:?sky=night&ground=1", "desk:?sky=deep&ground=7"];
const label = process.argv[2] || "run", list = process.argv.length > 3 ? process.argv.slice(3) : CONFIGS;
const THREE = "/tmp/three.module.min.js", FONTS = "/tmp/fontcache", OUT = path.join(__dirname, "out");
fs.mkdirSync(OUT, { recursive: true });

// sections of index.html by line (script function -> the section its line falls in)
const SRC = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").split("\n");
const MARKS = []; SRC.forEach((l, i) => { const m = /^\s*\/\* -{6,} ([^-:(]+)|^<script([^>]*)>/.exec(l); if (m) MARKS.push([i, m[1] ? m[1].trim().slice(0, 34) : "script@" + (i + 1) + (m[2] || "").replace(/\s+/g, " ").slice(0, 20)]); });
const section = (url, line) => {
  if (!url) return null;
  if (/index\.html$|\/(\?[^/]*)?$/.test(url.replace(/#.*/, ""))) { let s = "index.html head"; for (const [l, n] of MARKS) if (l <= line) s = n; else break; return "index: " + s; }
  return url.replace(/^.*\/(?=[^/]+$)/, "").replace(/\?.*/, "");
};

const INIT = () => {
  const P = window.__sp = { lt: [], ev: [], lcp: 0, gl: 0, glMax: 0, glMade: [], frames: [] }, t = () => Math.round(performance.now()), ev = (k, x) => P.ev.push([k, t(), x]);
  try { new PerformanceObserver(l => l.getEntries().forEach(e => P.lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true }); } catch (e) {}
  try { new PerformanceObserver(l => l.getEntries().forEach(e => P.lcp = Math.round(e.startTime))).observe({ type: "largest-contentful-paint", buffered: true }); } catch (e) {}
  // WebGL contexts alive at once (made minus lost)
  const gc = HTMLCanvasElement.prototype.getContext, seen = new WeakSet();
  const count = (cv, x, kind) => { if (!x || seen.has(x)) return; seen.add(x); P.gl++; P.glMax = Math.max(P.glMax, P.gl); P.glMade.push([t(), (cv.className || cv.id || "canvas") + ":" + kind]);
    cv.addEventListener("webglcontextlost", () => { P.gl--; P.glMade.push([t(), "lost " + (cv.className || "canvas")]); }); };
  HTMLCanvasElement.prototype.getContext = function (k, o) { const x = gc.call(this, k, o); if (/webgl/.test(k)) count(this, x, k); return x; };
  if (window.OffscreenCanvas) { const og = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (k, o) { const x = og.call(this, k, o); if (/webgl/.test(k) && x && !seen.has(x)) { seen.add(x); P.gl++; P.glMax = Math.max(P.glMax, P.gl); P.glMade.push([t(), "offscreen:" + k]); } return x; }; }
  const le = window.WEBGL_lose_context;   // explicit releases (loseContext) also fire webglcontextlost, counted above
  let pic; Object.defineProperty(window, "SKYPIC", { configurable: true, get: () => pic, set: v => { const r = v.render; v.render = (...a) => { const t0 = t(), o = r(...a); ev("sky", [t0, t() - t0, !!o]); return o; }; pic = v; } });
  new MutationObserver(ms => ms.forEach(m => { const el = m.target;
    if (m.type === "attributes" && el.classList) {
      if (el.matches(".mark.ready")) ev("letter");
      if (el.matches(".paper") && m.attributeName === "style" && /url\(/.test(el.style.backgroundImage) && el.style.backgroundImage !== el.__bg) { el.__bg = el.style.backgroundImage; ev("ground"); }
    } })).observe(document, { subtree: true, attributes: true, attributeFilter: ["class", "style"] });
  P.frameRec = on => { P.recording = on; if (on) { let last = 0; const f = now => { if (last) P.frames.push(now - last); last = now; if (P.recording) requestAnimationFrame(f); }; requestAnimationFrame(f); } };
};

function traceBreakdown(events) {
  // the page's renderer main thread: the CrRendererMain with the most events
  const names = {}; events.filter(e => e.ph === "M" && e.name === "thread_name").forEach(e => names[e.pid + ":" + e.tid] = e.args.name);
  const cnt = {}; events.forEach(e => { const k = e.pid + ":" + e.tid; if (names[k] === "CrRendererMain" && e.ph === "X") cnt[k] = (cnt[k] || 0) + 1; });
  const main = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!main) return {};
  const ev = events.filter(e => e.pid + ":" + e.tid === main && e.ph === "X" && e.dur).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  const self = {}, stack = [];
  const MAP = { ParseHTML: "parse HTML", "v8.compile": "compile JS", "v8.compileModule": "compile JS", "V8.CompileCode": "compile JS", "v8.parseOnBackground": "compile JS", EvaluateScript: "script", "v8.evaluateModule": "script", FunctionCall: "script", TimerFire: "script", FireAnimationFrame: "script", EventDispatch: "script", "v8.run": "script", RunMicrotasks: "script",
    "V8.GCScavenger": "GC", MinorGC: "GC", MajorGC: "GC", "V8.GCFinalizeMC": "GC", "BlinkGC.AtomicPhase": "GC", UpdateLayoutTree: "style", RecalculateStyles: "style", Layout: "layout", "LocalFrameView::layout": "layout", PrePaint: "paint", Paint: "paint", PaintImage: "paint", "Decode Image": "image decode", "ImageDecodeTask": "image decode", Layerize: "paint", UpdateLayer: "paint", "LayerTreeHost::UpdateLayers": "paint", CommitLoad: "load", ResourceReceivedData: "load", "ScriptStreamer": "compile JS" };
  for (const e of ev) {
    while (stack.length && stack[stack.length - 1].ts + stack[stack.length - 1].dur <= e.ts) stack.pop();
    const cat = MAP[e.name] || (stack.length ? null : (e.name === "RunTask" || e.name === "ThreadControllerImpl::RunTask" ? "other (task)" : "other: " + e.name));
    if (cat) { // self time: subtract from the nearest categorised ancestor
      for (let i = stack.length - 1; i >= 0; i--) if (stack[i].cat) { self[stack[i].cat] = (self[stack[i].cat] || 0) - e.dur; break; }
      self[cat] = (self[cat] || 0) + e.dur; e.cat = cat;
    }
    stack.push(e);
  }
  const o = {}; Object.entries(self).forEach(([k, v]) => { if (v > 5000) o[k] = Math.round(v / 1000); }); return o;
}

function profileBreakdown(prof, win) {
  const byId = new Map(prof.nodes.map(n => [n.id, n])), parent = new Map();
  prof.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
  const owner = new Map();   // node -> the nearest frame (itself or up) that's in our own code
  const own = id => { if (owner.has(id)) return owner.get(id); const n = byId.get(id), cf = n.callFrame;
    let s = cf.url && !/^(chrome|extensions|devtools|pptr)/.test(cf.url) ? section(cf.url, cf.lineNumber) : null;
    if (!s) { const p = parent.get(id); s = p ? own(p) : null; if (!s) s = cf.functionName === "(garbage collector)" ? "(GC)" : cf.functionName === "(program)" ? "(program)" : cf.functionName === "(idle)" ? "(idle)" : null; }
    owner.set(id, s); return s; };
  const fn = new Map(); // top functions by self time
  const tot = {}; const dts = prof.timeDeltas;
  let ts = prof.startTime; const tasks = (win || []).map(w => ({ w, s: {}, f: {} }));
  prof.samples.forEach((id, i) => { ts += dts[i]; const d = (dts[i + 1] || 0) / 1000, s = own(id) || "(native/other)"; tot[s] = (tot[s] || 0) + d;
    for (const T of tasks) if (ts >= T.w[0] && ts < T.w[1]) { T.s[s] = (T.s[s] || 0) + d; if (T.w[4]) { const cf = byId.get(id).callFrame, k = (cf.functionName || "(anon)") + " " + (s || "") + ":" + (cf.lineNumber + 1); T.f[k] = (T.f[k] || 0) + d; } }
    const cf = byId.get(id).callFrame; const k = (cf.functionName || "(anon)") + " " + (section(cf.url, cf.lineNumber) || "") + ":" + (cf.lineNumber + 1); fn.set(k, (fn.get(k) || 0) + d); });
  delete tot["(idle)"];
  return { sections: Object.entries(tot).filter(([, v]) => v > 15).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v)]),
    tasks: tasks.map(T => [Math.round(T.w[2]), Math.round(T.w[3]), Object.entries(T.s).filter(([k]) => k !== "(idle)").sort((a, b) => b[1] - a[1]).slice(0, T.w[4] ? 12 : 4).map(([k, v]) => k.replace("index: ", "") + " " + Math.round(v)).join(", "), Object.entries(T.f).filter(([k]) => !/^\(idle\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => Math.round(v) + " " + k.replace("index: ", "")).join("\n       ")]),
    top: [...fn.entries()].filter(([k]) => !/^\(idle\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => [k, Math.round(v)]) };
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const rows = [];
  for (const cfg of list) {
    const [sz, q0, cpuArg] = cfg.split(":"); const [opts, cpuDef, extra] = SIZES[sz], cpu = +(cpuArg || cpuDef);
    const q = extra ? q0 + (q0.includes("?") ? "&" : "?") + extra : q0;
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript(INIT);
    await ctx.route(/geojs|open-meteo/, async r => { const u = r.request().url(); await new Promise(f => setTimeout(f, 200));
      const body = u.includes("geojs") ? { latitude: "51.5", longitude: "-0.12", city: "London", country_code: "GB" } : u.includes("air-quality") ? { current: { us_aqi: 38 } }
        : u.includes("climate-api") ? { daily: { time: ["2025-07-01", "2050-07-01"], temperature_2m_max: [30, 32] } } : { current: { temperature_2m: 9.4, apparent_temperature: 7.4, weather_code: 3, is_day: 1 } };
      r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) }); });
    if (fs.existsSync(THREE)) await ctx.route(/cdn\.jsdelivr\.net\/npm\/three/, r => r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(THREE) }));
    if (fs.existsSync(FONTS + "/fonts.css")) {
      await ctx.route(/fonts\.googleapis\.com/, r => r.fulfill({ status: 200, contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(FONTS + "/fonts.css") }));
      await ctx.route(/fonts\.gstatic\.com/, r => { const f = path.join(FONTS, r.request().url().replace("https://fonts.gstatic.com/", "").replace(/\//g, "_"));
        return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(f) }) : r.abort(); });
    }
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable"); await cdp.send("Network.setCacheDisabled", { cacheDisabled: false });
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    let bytes = 0; const big = [];
    const urls = new Map(); cdp.on("Network.responseReceived", e => urls.set(e.requestId, e.response.url));
    cdp.on("Network.loadingFinished", e => { bytes += e.encodedDataLength; if (e.encodedDataLength > 60000) big.push([urls.get(e.requestId), Math.round(e.encodedDataLength / 1024)]); });
    const trace = []; cdp.on("Tracing.dataCollected", e => trace.push(...e.value));
    await cdp.send("Tracing.start", { categories: "devtools.timeline,v8,v8.execute,blink.user_timing,loading,disabled-by-default-devtools.timeline", transferMode: "ReportEvents" });
    await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 500 }); await cdp.send("Profiler.start");
    const t0 = Date.now();
    await page.goto(BASE + q, { waitUntil: "load", timeout: 120000 }).catch(e => errs.push("goto " + e.message));
    const loadAt = Date.now() - t0;
    await page.waitForTimeout(10000);
    const a = await page.evaluate(() => { const p = performance.getEntriesByType("paint").find(e => e.name === "first-contentful-paint"), nav = performance.getEntriesByType("navigation")[0];
      return { fcp: Math.round(p ? p.startTime : -1), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), sp: JSON.parse(JSON.stringify(window.__sp)) }; });
    // scroll to the bottom: wheel steps (VSCROLL takes wheel too), recording rAF frame times
    let sc = { frames: [] };
    if (process.env.SCROLL !== "0") {
      await page.mouse.move(200, 400);
      await page.evaluate(() => window.__sp.frameRec(true));
      const tS = await page.evaluate(() => performance.now());
      for (let i = 0; i < 400; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(16);
        if (i % 10 === 9 && await page.evaluate(() => { const m = (document.getElementById("vscroll")?.offsetHeight || document.documentElement.scrollHeight) - innerHeight; return scrollY >= m - 2; })) break; }
      await page.waitForTimeout(1500);
      sc = await page.evaluate(tS => { const P = window.__sp; P.recording = false; return { frames: P.frames, lt: P.lt.filter(x => x[0] >= tS), y: scrollY, tS, tE: performance.now() }; }, tS);
      await page.waitForTimeout(3000);   // what scrolling down started (letter, lamp, ground)
    }
    const end = await page.evaluate(() => JSON.parse(JSON.stringify(window.__sp)));
    const { profile } = await cdp.send("Profiler.stop");
    await new Promise(res => { cdp.once("Tracing.tracingComplete", res); cdp.send("Tracing.end"); });
    const tag = `${label}-${sz}-${q0.replace(/[^a-z0-9]+/gi, "_")}`;
    if (process.env.TRACE) fs.writeFileSync(path.join(OUT, `speed-${tag}.trace.json`), JSON.stringify({ traceEvents: trace }));
    await page.screenshot({ path: path.join(OUT, `speed-${tag}-end.png`) }).catch(() => {});
    const sum = l => l.reduce((s, x) => s + x[1], 0), lt10 = a.sp.lt;
    const fr = sc.frames.slice(2).sort((x, y) => x - y), pct = p => fr.length ? Math.round(fr[Math.min(fr.length - 1, Math.floor(fr.length * p))]) : "-";
    const sky = end.ev.filter(e => e[0] === "sky" && e[2][2]).map(e => e[2][0] + e[2][1]).pop() ?? "-";
    const letter = (end.ev.find(e => e[0] === "letter") || [])[1] ?? "-", ground = (end.ev.filter(e => e[0] === "ground").pop() || [])[1] ?? "-";
    const lastLT = lt10.length ? Math.max(...lt10.map(x => x[0] + x[1])) : 0;
    const r = { cfg, cpu, fcp: a.fcp, lcp: a.sp.lcp, dcl: a.dcl, load: a.load, ltN: lt10.length, ltSum: sum(lt10), ltMax: Math.max(0, ...lt10.map(x => x[1])), quietAfter: lastLT,
      sky, letter, ground, scrollFrames: fr.length, p50: pct(.5), p95: pct(.95), max: fr.length ? Math.round(fr[fr.length - 1]) : "-", over50: fr.filter(x => x > 50).length, ltScroll: sum(sc.lt || []), scrollY: Math.round(sc.y || 0),
      glMax: end.glMax, glEnd: end.gl, glMade: end.glMade.map(x => x[1]).join(","), kb: Math.round(bytes / 1024), big, errs,
      phases: traceBreakdown(trace), prof: null };
    const navTs = (trace.find(e => e.name === "navigationStart" && e.args && e.args.data && e.args.data.isLoadingMainFrame) || trace.find(e => e.name === "navigationStart") || {}).ts;
    const wins = navTs ? lt10.filter(x => x[1] >= 150).map(x => [navTs + x[0] * 1000, navTs + (x[0] + x[1]) * 1000, x[0], x[1]]) : [];
    if (navTs && sc.tS) wins.push([navTs + sc.tS * 1000, navTs + sc.tE * 1000, sc.tS, sc.tE - sc.tS, 1]);
    r.prof = profileBreakdown(profile, wins);
    rows.push(r);
    console.log(`\n== ${label} ${cfg} (cpu ${cpu}x)  fcp ${r.fcp}  lcp ${r.lcp}  dcl ${r.dcl}  load ${r.load}\n   long tasks (0–10 s): ${r.ltN}, sum ${r.ltSum} ms, max ${r.ltMax}, last ends ${r.quietAfter}\n   sky final ${sky}  letter ${letter}  ground ${ground}\n   scroll: ${r.scrollFrames} frames p50 ${r.p50} p95 ${r.p95} max ${r.max} (>50ms: ${r.over50}), long tasks while scrolling ${r.ltScroll} ms, reached y ${r.scrollY}\n   WebGL contexts: max alive ${r.glMax}, at end ${r.glEnd}  [${r.glMade}]\n   bytes ${r.kb} KB  big: ${big.map(b => b[0].replace(/^.*\//, "") + " " + b[1]).join(", ")}\n   errors: ${errs.join(" | ") || "none"}`);
    console.log("   main thread by phase (ms):", JSON.stringify(r.phases));
    console.log("   JS by section (ms):"); r.prof.sections.slice(0, 22).forEach(([k, v]) => console.log(`     ${String(v).padStart(6)}  ${k}`));
    console.log("   long tasks ≥150 ms (start, ms: what ran):"); r.prof.tasks.forEach(([a, d, w, f], i) => console.log(`     ${String(a).padStart(6)} ${String(d).padStart(5)}  ${w}` + (i === r.prof.tasks.length - 1 && sc.tS ? "   <- the scroll\n       " + f : "")));
    console.log("   top functions (self ms):"); r.prof.top.slice(0, 14).forEach(([k, v]) => console.log(`     ${String(v).padStart(6)}  ${k}`));
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, `speed-${label}.json`), JSON.stringify(rows, null, 1));
  await browser.close();
})();
