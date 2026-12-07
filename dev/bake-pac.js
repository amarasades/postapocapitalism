// Bakes the 3D letter's fold (PAC3D in index.html) into pac/fold.bin, so the page doesn't spend 5–15 s folding it in a
// worker on every visit. Run after ANY change to foldSheet(), the crease design (creaseDesign/design*/mixDesign/MIX),
// the model (MODELS / M / FIN / V2) or SW/SH/STAGES:
//   node dev/bake-pac.js            (writes pac/fold.bin; ~10–30 s)
//   node dev/bake-pac.js --check    (only says whether the current pac/fold.bin still matches the page)
// It runs the page's own code: the PAC3D module's source from index.html, from `const reduce` to the worker fallback,
// minus the DOM bits. The file starts with FOLD_KEY (a hash of foldSheet's source + its exact inputs); the page only
// uses the file when its own FOLD_KEY is the same, otherwise it folds live in the worker as before (nothing breaks,
// it's just slow again until you re-bake). On load the page logs nothing either way; check with --check.
//
// Layout (little endian): u32 magic "PACF", u32 key length, key (utf-8), pad to 4,
//   u32 nFlat, nTris, nCreases, nSnaps, snapLen, nSpread, nVw, then
//   flat f32[nFlat], tris u32[nTris], creases u32[nCreases], snaps f32[nSnaps][snapLen], pad to 8, spreadRef f64[nSpread], vw f32[nVw]
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const mod = html.slice(html.indexOf("/* ---------- PAC3D:"));
const a = mod.indexOf("  const reduce ="), b = mod.indexOf("  // otherwise the fold runs in a worker");
if (a < 0 || b < 0) throw new Error("PAC3D markers not found in index.html (const reduce / '// otherwise the fold runs in a worker')");
let src = mod.slice(a, b);
const drop = [", tex2d = paperTexture(lines, null, M && M.bigP)", /\n  (?:const|let) cv = document\.createElement\("canvas"\); cv\.className = "pac3d".*\n/, /\n  const flatFallback = .*\n/];
for (const d of drop) { const before = src; src = src.replace(d, "\n"); if (before === src && typeof d === "string") throw new Error("not found: " + d); }
const run = new Function("matchMedia", "location", "console", src + "\nreturn { FOLD_IN, FOLD_KEY, unpackFold, foldSheet };");
const P = run(() => ({ matches: false }), { search: "" }, { log: () => {} });

const out = path.join(ROOT, "pac", "fold.bin");
if (process.argv.includes("--check")) {
  const ok = fs.existsSync(out) && P.unpackFold(new Uint8Array(fs.readFileSync(out)).slice().buffer);
  console.log(ok ? `pac/fold.bin matches (key ${P.FOLD_KEY})` : `pac/fold.bin is STALE or missing: the page will fold live. run: node dev/bake-pac.js`);
  process.exit(ok ? 0 : 1);
}
const t0 = Date.now(), { lines, SW, SH, STAGES, V2 } = P.FOLD_IN, o = P.foldSheet(lines, SW, SH, STAGES, V2);
console.log(`folded in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${o.flat.length / 2} points, ${o.tris.length / 3} triangles, ${o.snaps.length} stages`);

const key = Buffer.from(P.FOLD_KEY, "utf8"), parts = [];
let n = 0; const push = buf => { parts.push(buf); n += buf.length; }, pad = m => { if (n % m) push(Buffer.alloc(m - n % m)); };
const u32 = v => { const x = Buffer.alloc(4); x.writeUInt32LE(v); push(x); }, arr = ta => push(Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength));
u32(0x46434150); u32(key.length); push(key); pad(4);
const sL = o.snaps[0].length; if (o.snaps.some(s => s.length !== sL)) throw new Error("uneven snaps");
[o.flat.length, o.tris.length, o.creases.length, o.snaps.length, sL, o.spreadRef ? o.spreadRef.length : 0, o.vw ? o.vw.length : 0].forEach(u32);
arr(o.flat); arr(Uint32Array.from(o.tris)); arr(Uint32Array.from(o.creases)); o.snaps.forEach(s => arr(Float32Array.from(s)));
if (o.spreadRef) { pad(8); arr(Float64Array.from(o.spreadRef)); }
if (o.vw) arr(o.vw);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.concat(parts));
// round trip through the page's own reader
const back = P.unpackFold(new Uint8Array(fs.readFileSync(out)).slice().buffer);
const same = (x, y) => x.length === y.length && x.every((v, i) => Object.is(v, y[i]));
if (!back || !same(back.flat, o.flat) || !same(back.tris, o.tris) || !same(back.creases, o.creases) || !back.snaps.every((s, k) => same(s, o.snaps[k]))
  || !!back.spreadRef !== !!o.spreadRef || (o.spreadRef && !same(back.spreadRef, o.spreadRef)) || (o.vw && !same(back.vw, o.vw))) throw new Error("round trip mismatch");
console.log(`wrote pac/fold.bin (${(n / 1024).toFixed(0)} KB, key ${P.FOLD_KEY})`);
