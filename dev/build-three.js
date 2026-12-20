// The trimmed three.js the letter (PAC3D) and the pencil (PENCIL) import: three r170, only the classes they use, bundled
// and minified by esbuild (same three.js code, ~30% smaller than the CDN's full build, and served from this site).
// Run: node dev/build-three.js    (needs npm; installs three@0.170.0 + esbuild in /tmp/three-build)
// If PAC3D or PENCIL start using another THREE.<name>, add it to NAMES and re-run (a missing one is undefined at runtime).
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const VER = "0.170.0", DIR = "/tmp/three-build", OUT = path.resolve(__dirname, "..", "lib", "three.min.js");
const NAMES = ["BufferAttribute", "BufferGeometry", "CanvasTexture", "CylinderGeometry", "DirectionalLight", "DoubleSide", "DynamicDrawUsage", "Group",
  "HemisphereLight", "Mesh", "MeshDepthMaterial", "MeshPhysicalMaterial", "MeshStandardMaterial", "PCFSoftShadowMap", "PerspectiveCamera", "PlaneGeometry",
  "RGBADepthPacking", "SRGBColorSpace", "Scene", "ShadowMaterial", "SphereGeometry", "TorusGeometry", "WebGLRenderer"];
// every THREE.<name> the page uses must be in NAMES
const used = new Set((fs.readFileSync(path.resolve(__dirname, "..", "index.html"), "utf8").match(/THREE\.[A-Za-z0-9_]+/g) || []).map(s => s.slice(6)));
const missing = [...used].filter(n => !NAMES.includes(n)); if (missing.length) { console.error("add to NAMES:", missing.join(", ")); process.exit(1); }
fs.mkdirSync(DIR, { recursive: true });
if (!fs.existsSync(path.join(DIR, "node_modules", "three", "package.json")) || require(path.join(DIR, "node_modules", "three", "package.json")).version !== VER)
  execSync(`npm init -y >/dev/null && npm i -s three@${VER} esbuild@0.28.2`, { cwd: DIR, stdio: "inherit" });
fs.writeFileSync(path.join(DIR, "entry.js"), `export { ${NAMES.join(", ")} } from "three";\n`);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const banner = `/* three.js r170 (subset: ${NAMES.length} exports, see dev/build-three.js). https://threejs.org. Copyright 2010-2024 Three.js Authors. MIT License */`;
execSync(`npx esbuild entry.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --banner:js="${banner}" --outfile=${OUT}`, { cwd: DIR, stdio: "inherit" });
console.log("wrote", path.relative(process.cwd(), OUT), (fs.statSync(OUT).size / 1024).toFixed(0), "KB");
