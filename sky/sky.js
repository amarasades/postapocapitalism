/* SKYPIC (owner, Dec 6): the painted skies. index.html's head script picks window.SKY; for every sky except the original
   dust one, this paints ONE full-screen picture, and both glass paths use it: on Chromium it becomes the .sky layer's
   background (the real refraction bends it), on iPhone/Safari it's uploaded as a texture that the GL sky and every lens
   sample. so Chrome and Safari show the same pixels.
   - sunset: a sky shader (scattering, glare, rays, two cloud decks lit from below, distant ridges, a sun nearly gone)
   - night:  the real sky for the visitor's place and time: Hipparcos stars to mag 6, the Milky Way, and the Moon where
             it actually is, in its real phase, its bright limb toward the Sun, NASA's LRO map with relief at the
             terminator, earthshine on the dark side. no moon above the horizon = just stars. plus a rare shooting star
   ?skytime=2026-12-06T20:00Z and ?skyplace=42.7,23.3 force a time and place (for checking) */
(() => {
  const SK = window.SKY; if (!SK || !SK.gl) return;
  const Q = new URLSearchParams(location.search), R = Math.PI / 180;
  // night and orbit wait for the visitor's place and their images. to paint once, not four times (each paint is a long
  // task), the first emit is held (GATE) until everything started at load has settled, or GATE_MS after the page started;
  // until then render() hands back nothing (the head script's gradient shows). later emits go straight through
  const listeners = [], fire = () => listeners.forEach(f => f());
  const GATE_MS = 2500; let gated = false, hold = 0;
  const emit = () => { if (!gated) fire(); };
  const ungate = () => { if (gated) { gated = false; dbg(`${SK.name}: painting at ${Math.round(performance.now())} ms (${hold ? hold + " still loading" : "all loaded"})`); fire(); } };
  const gate = p => { if (gated) { hold++; const d = () => { if (--hold === 0) ungate(); }; p.then(d, d); } return p; };
  const BASE = (document.currentScript && document.currentScript.src.replace(/sky\.js.*$/, "")) || "/sky/";

  /* ---------- where and when ---------- */
  const fixedTime = Q.get("skytime") ? new Date(Q.get("skytime")) : null;
  const now = () => fixedTime || new Date();
  let place = null;   // { lat, lon }; until the IP lookup answers, a guess from the time zone (night waits for it, 1.8 s at most)
  const qp = (Q.get("skyplace") || "").split(",").map(Number);
  if (qp.length === 2 && qp.every(isFinite)) place = { lat: qp[0], lon: qp[1], sure: true };
  const guess = () => ({ lat: 45, lon: -new Date().getTimezoneOffset() / 4, sure: false });

  /* ---------- low-precision ephemeris (Meeus / Astronomical Almanac; ~0.3° for the Moon, plenty at this size) ---------- */
  const astro = (date, lat, lon) => {
    const d = date.getTime() / 864e5 + 2440587.5 - 2451545, T = d / 36525, s = x => Math.sin(x * R), c = x => Math.cos(x * R);
    const eps = 23.439 - 3.6e-7 * d;
    const toEq = (l, b) => { const x = c(b) * c(l), y = c(eps) * c(b) * s(l) - s(eps) * s(b), z = s(eps) * c(b) * s(l) + c(eps) * s(b);
      return { ra: (Math.atan2(y, x) / R + 360) % 360, dec: Math.asin(z) / R }; };
    // sun
    const g = 357.529 + 0.98560028 * d, q = 280.459 + 0.98564736 * d, ls = q + 1.915 * s(g) + 0.02 * s(2 * g);
    const sun = toEq(ls, 0);
    // moon
    const lm = 218.32 + 481267.881 * T + 6.29 * s(135 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T) + .66 * s(235.7 + 890534.22 * T)
      + .21 * s(269.9 + 954397.74 * T) - .19 * s(357.5 + 35999.05 * T) - .11 * s(186.5 + 966404.03 * T);
    const bm = 5.13 * s(93.3 + 483202.02 * T) + .28 * s(228.2 + 960400.89 * T) - .28 * s(318.3 + 6003.15 * T) - .17 * s(217.6 - 407332.21 * T);
    const par = .9508 + .0518 * c(135 + 477198.87 * T) + .0095 * c(259.3 - 413335.36 * T) + .0078 * c(235.7 + 890534.22 * T) + .0028 * c(269.9 + 954397.74 * T);
    const moon = toEq(lm, bm);
    const lst = ((280.46061837 + 360.98564736629 * d + lon) % 360 + 360) % 360;
    const horiz = (ra, dec) => { const H = lst - ra, sa = s(lat) * s(dec) + c(lat) * c(dec) * c(H), alt = Math.asin(sa) / R;
      const az = (Math.atan2(-c(dec) * s(H), s(dec) * c(lat) - c(dec) * c(H) * s(lat)) / R + 360) % 360;
      const pa = Math.atan2(s(H), Math.tan(lat * R) * c(dec) - s(dec) * c(H)) / R;   // parallactic angle
      return { alt, az, pa }; };
    const M = horiz(moon.ra, moon.dec); M.alt -= par * Math.cos(M.alt * R);           // topocentric: the Moon sits lower
    const Sn = horiz(sun.ra, sun.dec);
    // phase angle, illuminated fraction, position angle of the bright limb, and of the lunar axis (≈ the ecliptic pole)
    const cpsi = s(sun.dec) * s(moon.dec) + c(sun.dec) * c(moon.dec) * c(sun.ra - moon.ra), psi = Math.acos(Math.max(-1, Math.min(1, cpsi)));
    const i = Math.atan2(1.496e8 * Math.sin(psi), 384400 - 1.496e8 * Math.cos(psi));
    const pa = (a1, d1, a2, d2) => Math.atan2(c(d2) * s(a2 - a1), s(d2) * c(d1) - c(d2) * s(d1) * c(a2 - a1)) / R;
    return { lst, moon: { ...moon, ...M, i, k: (1 + Math.cos(i)) / 2, chi: pa(moon.ra, moon.dec, sun.ra, sun.dec), axis: pa(moon.ra, moon.dec, 270, 66.56) }, sun: { ...sun, ...Sn },
      horiz };
  };

  /* ---------- assets (night) ---------- */
  const A = { stars: null, mw: null, mwd: null, moon: null, relief: null };
  // every file comes from the head script's early request when it made one (SKY.pre), else it's fetched here
  const blob = f => (SK.pre && SK.pre[f]) || fetch(BASE + f).then(r => r.ok ? r.blob() : Promise.reject());
  const img = f => blob(f).then(b => createImageBitmap(b)).then(bm => {
    const cv = document.createElement("canvas"); cv.width = bm.width; cv.height = bm.height; const x = cv.getContext("2d"); x.drawImage(bm, 0, 0);
    return { w: cv.width, h: cv.height, d: x.getImageData(0, 0, cv.width, cv.height).data }; });
  // the scenes that aren't skies (sky/scenes.js: deep, orbit, greenhouse) bring their own shader, drawing and images
  const SC = (window.SKYSCENES || {})[SK.name] || null, SA = {};
  const PLACED = SK.name === "night" || !!(SC && SC.place);
  // the cap is for a slow network: if every early download has arrived and the page is only busy (its own scripts run
  // first on a slow phone), it keeps waiting for the paint that has everything, up to 6 s
  let net = 0; if (SK.pre) [...Object.values(SK.pre), SK.geo].forEach(p => { if (p) { net++; const d = () => net--; p.then(d, d); } });
  const capCheck = () => { if (!gated) return; if (net > 0 || performance.now() > 6000) ungate(); else setTimeout(capCheck, 250); };
  if (PLACED) { gated = true; setTimeout(capCheck, Math.max(0, GATE_MS - performance.now())); }
  let placeOk = null; const placeP = new Promise(f => { placeOk = f; });
  if (SC && SC.assets) gate(Promise.all(Object.entries(SC.assets).map(([k, f]) => blob(f)
    .then(b => createImageBitmap(b)).then(bm => { SA[k] = bm; }))).then(emit).catch(() => {}));
  if (SC && SC.init) SC.init({ emit, SA, Q });
  if (SK.name === "night" || (SC && SC.stars)) {
    gate(blob("stars.json").then(b => b.text()).then(t => { A.stars = JSON.parse(t).s; emit(); }).catch(() => {}));
    // the Milky Way (owner: "do it proper justice"): ESO's all-sky photograph (S. Brunier, CC BY 4.0), its point stars taken out
    // (the catalogue draws those) and reprojected from galactic to RA/Dec offline (milkyway.jpg, 4096 x 2048). its pixels
    // are read once here (the faint stars follow its density), not on every paint
    if (SK.name === "night") gate(blob("milkyway.jpg").then(b => createImageBitmap(b)).then(bm => {
      const cv = document.createElement("canvas"); cv.width = bm.width; cv.height = bm.height; const x = cv.getContext("2d", { willReadFrequently: true }); x.drawImage(bm, 0, 0);
      A.mwd = x.getImageData(0, 0, cv.width, cv.height).data; A.mw = cv; emit(); }).catch(() => {}));
    gate(Promise.all([img("moon.jpg"), img("moon-relief.jpg")]).then(([m, h]) => { A.moon = m; A.relief = h; emit(); }).catch(() => {}));
  }
  if (PLACED) {
    // the place: the head script's own GeoJS request (SKY.geo, started at the top of the page), or the forecast's
    // (SKYPIC.place), or ?skyplace; a failed lookup gives up at once, no answer gives up after 1.8 s (a guess from the time zone)
    const giveUp = () => { if (!place) { place = { ...guess(), timed: true }; placeOk(place); emit(); } };
    if (place) placeOk(place);
    else { if (SK.geo) SK.geo.then(g => { const la = parseFloat(g.latitude), lo = parseFloat(g.longitude); if (isFinite(la) && isFinite(lo)) setPlace(la, lo); else giveUp(); }, giveUp);
      setTimeout(giveUp, 1800); }
    // a scene can start its place-dependent downloads (orbit's detailed tiles) as soon as the place is known
    gate(placeP.then(pl => SC && SC.prefetch ? SC.prefetch({ place: pl, base: BASE, SA, emit, sky: { astro, now } }) : null).catch(() => {}));
    setInterval(emit, 6e5);   // the sky turns: redrawn every 10 minutes
  }

  /* ---------- the GL painter ---------- */
  const HEAD = `precision highp float;
    uniform vec2 uR; uniform float uK; uniform float uSeed;
    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = .5, s = 0.; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 7; i++) { s += a * noise(p); p = m * p; a *= .5; } return s; }
    float fbm3(vec2 p){ float a = .5, s = 0.; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 3; i++) { s += a * noise(p); p = m * p; a *= .5; } return s; }
    vec3 tone(vec3 c){ c = 1. - exp(-c * 1.15); return c; }
    vec2 px(){ return vec2(gl_FragCoord.x, uR.y * uK - gl_FragCoord.y) / uK; }
    float dith(){ return (hash(gl_FragCoord.xy + uSeed) - .5) / 255. * 1.5; }`;

  const SUNSET = HEAD + `
    uniform vec2 uSun; uniform float uSr, uCov, uCalm;
    // distant ridges: top edge (css px from the top) at x
    float ridge(float x, float base, float amp, float f, float o){ return base - amp * (fbm3(vec2(x * f + o, o)) * 1.25 - .2); }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y;
      float hz = H * .962, deg = 64. / H;
      float e = (hz - p.y) * deg;                               // elevation, degrees
      vec2 d = (p - uSun) * deg; float th = length(d);          // angle to the sun
      float side = exp(-abs(d.x) / 48.);                        // 1 under the sun, 0 across the sky
      float eN = clamp(e / 64., 0., 1.);
      // sky: deep blue overhead, violet, then the horizon: fire under the sun, rose across, ash-mauve away
      vec3 zen = vec3(.035, .06, .19), mid = vec3(.20, .16, .36);
      vec3 hor = mix(vec3(.62, .30, .40), vec3(1.15, .48, .13), side);
      vec3 c = mix(hor, mid, smoothstep(0., .32, eN));
      c = mix(c, zen, smoothstep(.22, 1., eN));
      c += vec3(.55, .22, .30) * exp(-e / 7.) * (1. - side) * .35;        // the rose belt away from the sun
      // glare (forward scattering), strongest low
      float g = 1.6 * exp(-th / 4.5) + .75 * exp(-th / 15.) + .25 * exp(-th / 40.);
      c += vec3(1., .5, .16) * g * (1. - .4 * eN);
      // crepuscular rays: a few broad shafts of light and cloud shadow fanning up from under the horizon
      float ang = atan(d.x, -d.y);
      float ray = fbm3(vec2(ang * 4. + uSeed, 3.1)) - .45;
      c *= 1. + .55 * (1. - .7 * uCalm) * ray * smoothstep(2., 10., th) * exp(-th / 32.) * step(0., e);
      // two cloud decks seen in perspective, lit from below by a sun that's already under the horizon
      if (e > .12) {
        float a = clamp((p.x - W * .5) * deg, -80., 80.);
        float D = 1. / tan(radians(e)), fade = exp(-D / 30.);
        vec2 q = vec2(D * tan(radians(a)) * .75, D * 1.9) + vec2(uSeed * 3.1, uSeed);
        // domain-warped noise: billows with crisp edges, broken into cells
        vec2 w = vec2(fbm(q * .35 + 1.7), fbm(q * .35 + 9.2));
        float f = fbm(q * .6 + w * 1.6) * (1. - .25 * fade) + fbm(q * 2.3 + w) * .25 * fade + .12 * (1. - fade) * 0.;
        float cov = .47 - .05 * side + uCov;
        float cl = smoothstep(cov, cov + .07 + .12 * (1. - fade), f) * smoothstep(.9, 4.5, e) * (1. - exp(-D * 2.5));
        cl *= mix(.55, 1., fade);
        float thick = smoothstep(cov + .04, cov + .26, f);
        float rim = cl * (1. - smoothstep(cov + .01, cov + .1, f));
        // light comes from beyond (the sun under the far horizon): the far side of each billow is the lit one
        float far = fbm(q * .6 + w * 1.6 + vec2(0., .22)) * (1. - .25 * fade) + fbm(q * 2.3 + w + vec2(0., .8)) * .25 * fade;
        float lit = clamp(.55 + (f - far) * 5., 0., 1.);
        // high cirrus: long thin streaks, higher, so they hold the light longest
        float D2 = 3. / tan(radians(e)); vec2 q2 = vec2(D2 * tan(radians(a)) * .3, D2 * .45);
        float f2 = fbm(vec2(q2.x * .5 + q2.y * .3, q2.y * 4.) + 7.3 + uSeed);
        float ci = smoothstep(.6, .82, f2) * smoothstep(8., 26., e) * exp(-D2 / 50.) * .45 * (1. - .4 * uCalm);
        vec3 ciCol = mix(vec3(1.25, .55, .36), vec3(.95, .46, .66), smoothstep(10., 70., th)) * (1.15 - .55 * eN);
        c = mix(c, ciCol + vec3(1., .6, .3) * exp(-th / 12.) * .7, ci);
        // the low deck: undersides on fire away from the sun, dark slate with burning edges toward it
        float near = exp(-th / 18.);
        vec3 fire = mix(vec3(1.35, .38, .09), vec3(1.0, .25, .40), smoothstep(10., 75., th));
        fire = mix(fire, vec3(.55, .22, .42), smoothstep(28., 64., e) * .75) * (1.3 - .7 * eN);
        vec3 shade = mix(vec3(.30, .10, .16), vec3(.16, .09, .20), smoothstep(10., 60., e));
        vec3 cc = mix(shade, fire, lit * (1. - .55 * thick) + .15);
        cc = mix(cc, vec3(.13, .06, .09), near * (.3 + .7 * thick));
        cc += vec3(1.4, .75, .32) * near * rim * 2.4;
        cc = mix(cc, mix(c, cc, .55) + (cc - c) * .0, uCalm * .35);   // calm: the deck sits back into the sky
        c = mix(c, cc, cl * .96 * (1. - .25 * uCalm));
      }
      // haze toward the horizon
      c = mix(c, hor * 1.05 + vec3(1., .55, .2) * g * .5, exp(-max(e, 0.) / 1.6) * .55);
      // the sun: nearly gone, flattened by refraction, red at the foot
      vec2 sd = (p - uSun) / vec2(uSr, uSr * .86); float sr = length(sd);
      vec3 disc = mix(vec3(1.6, .95, .45), vec3(1.5, .45, .12), smoothstep(-.6, .9, sd.y)) * (1. - .25 * sr * sr) * 2.;
      c = mix(c, disc, smoothstep(1., .96, sr));
      // distant ridges: the far one hazy, glowing at its crest under the sun; the near one almost black
      float rf = ridge(p.x / W, hz + H * .008, H * .04, 3.2, 2.7);
      if (p.y > rf) { vec3 fc = mix(hor * .42, vec3(.20, .09, .15), .5) + vec3(1., .5, .2) * exp(-th / 6.) * .5;
        fc = mix(fc, vec3(1.2, .6, .25), exp(-(p.y - rf) / 1.5) * exp(-abs(d.x) / 10.) * .8); c = fc; }
      float rn = ridge(p.x / W, H * 1.0, H * .035, 1.9, 9.4);
      if (p.y > rn) c = vec3(.035, .02, .04) + vec3(.6, .26, .1) * smoothstep(1.6, 0., p.y - rn) * exp(-abs(d.x) / 14.) * .5;
      gl_FragColor = vec4(tone(c) + dith(), 1.);
    }`;

  // smoke (a wildfire's) and bloom (algae spores in the air): one haze sky, two palettes. the sun shows as a disc you could
  // look at, the air in front of it thick enough to colour it
  const HAZE = HEAD + `
    uniform vec2 uSun; uniform float uSr; uniform vec3 uTop, uMid, uLow, uSunC, uGlow, uPl, uBand; uniform float uRing;
    float ridge(float x, float base, float amp, float f, float o){ return base - amp * (fbm3(vec2(x * f + o, o)) * 1.25 - .2); }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y, t = p.y / H;
      vec3 c = mix(uTop, uMid, smoothstep(0., .55, t)); c = mix(c, uLow, smoothstep(.5, 1., t));
      // the haze moves in great slow billows, darker where it's thick; a few long bands lower down
      vec2 q = p / H * vec2(2.2, 3.2) + uSeed;
      vec2 wv = vec2(fbm(q * .7 + 3.1), fbm(q * .7 + 8.3));
      float b = fbm(q + wv * 1.4);
      c *= mix(1., .62 + .7 * b, uPl.x);
      c = mix(c, c * uBand, smoothstep(.55, .75, fbm(vec2(q.x * .35, q.y * 4.) + wv)) * uPl.y * smoothstep(.25, .8, t));
      // plumes: a column of smoke rising off the horizon on the left, its edges lit by the sun
      float px0 = .18 + .06 * sin(uSeed);
      float col = exp(-pow((p.x / W - px0 - (1. - t) * .22) / (.06 + .22 * (1. - t)), 2.));
      float pl = smoothstep(.45, .75, fbm(q * 1.6 + vec2(0., uSeed)) + col * .35) * col * uPl.z;
      c = mix(c, uMid * .42, pl * .8);
      // the sun through it: no white core, a halo that fades into the murk
      float d = length(p - uSun), Rs = uSr;
      c += uGlow * (exp(-d / (Rs * 2.2)) * .7 + exp(-d / (Rs * 9.)) * .35);
      c += uGlow * uRing * .22 * exp(-pow((d / Rs - 9.) / 1.2, 2.));
      float disc = smoothstep(Rs + 1.2, Rs - 1.2, d);
      c = mix(c, uSunC * (1. - .18 * pow(d / Rs, 2.)), disc * (.85 + .15 * b));
      // far ridges in the haze
      float rf = ridge(p.x / W, H * .965, H * .03, 3.4, 5.1);
      if (p.y > rf) c = mix(c, uLow * .55, .75);
      float rn = ridge(p.x / W, H * 1.0, H * .03, 1.7, 1.9);
      if (p.y > rn) c = uLow * .2;
      gl_FragColor = vec4(tone(c) + dith(), 1.);
    }`;
  const HAZES = {
    smoke: { top: [.30, .16, .09], mid: [.92, .44, .16], low: [.98, .62, .30], sun: [1.6, .42, .12], glow: [.9, .32, .08], pl: [.9, .6, 1], band: [.8, .7, .62], ring: 0, at: [.76, .30], r: .028 },
    bloom: { top: [.10, .20, .17], mid: [.46, .62, .38], low: [.82, .86, .52], sun: [1.45, 1.5, 1.05], glow: [.5, .6, .3], pl: [.7, .9, 0], band: [.72, .86, .66], ring: 1, at: [.74, .27], r: .022 },
  };

  /* smoke, round 2 (owner, Dec 6: "a more smoky smoke"): its own shader, so bloom (HAZE, baked) is untouched. the old one
     stays at ?sky=smoke&smoke=0. thick wildfire smoke in layers, back to front: a high stratified pall, billows rolling
     off a plume that rises from a fire behind the far ridge and shears right across the sun, and low smoke drifting along
     the ground. each layer is domain-warped fbm at its own scale and drift; its edges are lit by comparing its density a
     step toward the sun (lit side glows orange, the thick cores stay brown-grey), thin parts near the sun glow with the
     light coming through, low parts take the fire's glow from below. the sun is a dim red coin the layers pass over */
  const SMOKE = HEAD + `
    uniform vec2 uSun; uniform float uSr, uPx; uniform vec4 uQ;
    float ridge(float x, float base, float amp, float f, float o){ return base - amp * (fbm3(vec2(x * f + o, o)) * 1.25 - .2); }
    float fbm5(vec2 p){ float a = .5, s = 0.; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 5; i++) { s += a * noise(p); p = m * p; a *= .5; } return s; }
    // one layer's density at q (q in screen heights), and the same a step toward the light (for the lit edges)
    vec2 dens(vec2 q, vec2 l, float sc, vec2 st, float o){
      vec2 s = q * sc * st + o;
      vec2 w = vec2(fbm3(s * .55 + vec2(1.7, o)), fbm3(s * .55 + vec2(9.2, -o))) - .5;
      s += w * 1.1;
      return vec2(fbm5(s), fbm5(s + l * sc * st * .028));
    }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y, t = p.y / H, xn = p.x / W;
      vec2 q = p / H * mix(1.3, 1., smoothstep(.6, 1.2, W / H));   // a little finer on a tall phone screen
      vec2 toS = uSun - p; float ds = length(toS) / H; vec2 L = toS / max(1., length(toS));
      // behind everything: a smoke-dimmed sky, darker and browner overhead, amber toward the horizon, warmest round the sun
      vec3 c = mix(vec3(.26, .13, .08), vec3(.78, .40, .17), smoothstep(.0, .62, t));
      c = mix(c, vec3(.98, .52, .20), smoothstep(.55, .95, t));
      c += vec3(.9, .38, .10) * (exp(-ds / .07) * .6 + exp(-ds / .30) * .35);
      // the fire below the horizon: a red glow along the bottom, brighter in patches
      float fire = .45 + .9 * fbm3(vec2(xn * 5. + uPx, 2.3));
      c += vec3(1.1, .32, .06) * exp(-(1. - t) / .09) * fire * .9;
      // the sun: a red coin, no white core
      float d = length(p - uSun), Rs = uSr;
      float disc = smoothstep(Rs + 1.2, Rs - 1.2, d);
      // streaks of smoke in front of it take bites out of the disc
      float tr = mix(.15, 1., smoothstep(.36, .62, fbm5(vec2(q.x * 2.4, q.y * 13.) + uPx * .7)));
      c = mix(c, vec3(1.55, .36, .10) * (1. - .3 * pow(d / Rs, 2.)), disc * tr);
      // where the plume stands: rising off the ridge right of centre, widening and bending right with the wind, under a
      // pall that covers the top of the sky, and low smoke along the ground
      float px0 = .52 + .04 * sin(uPx * 1.7), up = 1. - t;
      float pc = px0 + .16 * up * up + .03 * sin(up * 7. + uPx);
      float pw = .045 + .17 * up;
      float plume = exp(-pow((xn - pc) / pw, 2.)) * smoothstep(.0, .15, up);
      float pall = 1. - smoothstep(.06, .40, t);
      float low = smoothstep(.70, .95, t);
      // where the headline sits (uQ: x0, y0, x1, y1 as fractions of the screen) the smoke is thinner, so the dark ink reads
      float quiet = smoothstep(uQ.x - .08, uQ.x + .04, xn) * smoothstep(uQ.z + .1, uQ.z - .06, xn) * smoothstep(uQ.y - .1, uQ.y + .04, t) * smoothstep(uQ.w + .08, uQ.w - .04, t);
      // and the sun shows through: the layers thin out round it, the nearest one can still cross it
      float sunc = smoothstep(Rs * 5., Rs * 1.3, d);
      // layers, far to near: [scale, stretch, offset, base cover, mask weight, darkness]
      for (int i = 0; i < 4; i++) {
        float fi = float(i);
        float sc = i == 0 ? 1.1 : i == 1 ? 1.9 : i == 2 ? 2.8 : 4.2;
        vec2 st = i == 0 ? vec2(.45, 1.6) : i == 1 ? vec2(.8, 1.1) : i == 2 ? vec2(1., 1.) : vec2(.9, 1.15);
        vec2 dr = vec2(i == 1 ? -1.3 : 1.1, i == 3 ? .7 : -.4) * fi;
        float m = i == 0 ? .55 * pall + .25 * low + .18
                : i == 1 ? .75 * pall + .55 * plume + .2 * low
                : i == 2 ? .85 * plume + .45 * pall
                : .7 * plume * smoothstep(.15, .5, t) + .6 * low + .35 * pall * (1. - smoothstep(.0, .2, t));
        vec2 dd = dens(q + dr, L, sc, st, uPx * 3.1 + fi * 17.3);
        float n = dd.x + m * .55 - .62;
        n -= quiet * (i == 0 ? .04 : .12);
        float a = smoothstep(.0, .07, n) * (1. - (i == 3 ? .25 : .7) * sunc);
        float core = smoothstep(.04, .3, n) * (1. - .55 * quiet);
        float lit = clamp((dd.x - dd.y) * 14. + .4, 0., 1.);
        // the light that reaches this layer: the sun, through thin smoke, strongest near it
        float sun = exp(-ds / (.22 + .1 * fi)) ;
        float near = fi / 3.;                                                     // nearer layers: darker, more contrast
        vec3 shade = mix(vec3(.40, .24, .15), vec3(.20, .135, .10), near) * (.85 + .3 * t);   // the thick inside: brown-grey
        vec3 edge = vec3(1.05, .52, .20);                                         // the sun-side edge: orange
        vec3 col = mix(shade, edge * (.55 + .9 * sun), lit * (1. - .6 * core));
        col += vec3(1.3, .55, .18) * sun * (1. - core) * .75;                    // thin smoke near the sun glows
        col += vec3(.9, .25, .05) * exp(-(1. - t) / .14) * fire * (1. - .5 * core) * .7;   // the fire, from below
        col *= .9 + .2 * fbm3(q * 9. + fi);
        c = mix(c, col, a * (i == 0 ? .75 : .92));
      }
      // fine veils between the billows: long thin streaks of smoke drifting across
      float v = fbm5(vec2(q.x * 1.3 + uPx, q.y * 9. + fbm3(q * 2.) * 2.));
      c = mix(c, c * vec3(.86, .80, .76) + vec3(.06, .03, .01), smoothstep(.5, .75, v) * .5);
      // the light that comes through all of it, round the sun
      c += vec3(.55, .2, .05) * exp(-ds / .045) * .35 * (1. - disc);
      // the far ridge in the haze, and a near treeline of burnt snags along the bottom
      float rf = ridge(xn, H * .955, H * .03, 3.4, 5.1 + uPx);
      if (p.y > rf) c = mix(c, vec3(.42, .18, .08) + vec3(.6, .18, .04) * fire * .6, .55 + .2 * fbm3(vec2(xn * 14., t * 30.)));
      float rn = ridge(xn, H * .99, H * .022, 1.7, 1.9);
      rn -= 5. * fbm3(vec2(p.x / 9., 4.2)) + 3. * noise(vec2(p.x / 2.5, 7.7));    // a ragged burnt undergrowth
      // dead trunks standing out of it, a few with a broken branch
      float cw = 13., ci = floor(p.x / cw), h1 = hash(vec2(ci, 3.1)), h2 = hash(vec2(ci, 8.7)), h3 = hash(vec2(ci, 1.3));
      float tx0 = (ci + .2 + .6 * h2) * cw, th = H * (.008 + .026 * h3 * h3) + 5.;
      float tw = (.6 + .9 * h2) * (1. - .7 * clamp((rn - p.y) / th, 0., 1.));
      float snag = (h1 > .66 && abs(p.x - tx0) < tw && p.y > rn - th) ? 1. : 0.;
      if (p.y > rn || snag > 0.) c = vec3(.05, .025, .02) + vec3(.5, .12, .03) * smoothstep(3., 0., p.y - rn) * fire * (1. - snag);
      gl_FragColor = vec4(tone(c) + dith(), 1.);
    }`;
  const SMOKE2 = SK.name === "smoke" && Q.get("smoke") !== "0";

  const NIGHT = HEAD + `
    uniform float uLat, uLst, uS; uniform vec3 uF, uRt, uUp; uniform vec3 uMoon; uniform float uMk; uniform sampler2D uMW; uniform float uMWa;
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y;
      // stereographic view (like a wide lens: shapes stay true), inverse: screen → direction (east, north, up)
      vec2 XY = vec2(p.x - W * .5, H - p.y) / uS; float r2 = dot(XY, XY), z = (4. - r2) / (4. + r2);
      vec3 dv = normalize(uRt * XY.x * (1. + z) * .5 + uUp * XY.y * (1. + z) * .5 + uF * z);
      float alt = degrees(asin(clamp(dv.z, -1., 1.))), az = degrees(atan(dv.x, dv.y));
      float a = radians(max(alt, .05)), A = radians(az), f = radians(uLat);
      float dec = asin(clamp(sin(f) * sin(a) + cos(f) * cos(a) * cos(A), -1., 1.));
      float hh = atan(-sin(A) * cos(a), sin(a) * cos(f) - cos(a) * cos(A) * sin(f));
      float ra = uLst - degrees(hh);
      vec2 uv = vec2(fract(ra / 360. + .5), .5 - degrees(dec) / 180.);
      float ext = exp(-.22 / max(sin(a), .06)); float altc = max(alt, 0.);
      // dark sky: no city left to light it. a faint green-blue airglow low down, fires on the horizon
      vec3 c = mix(vec3(.045, .055, .09), vec3(.012, .017, .042), smoothstep(0., 45., altc));
      c += vec3(.010, .018, .012) * exp(-altc / 12.);
      float fire = .55 + .9 * fbm3(vec2(p.x / W * 6. + uSeed, 1.7));
      c += vec3(.32, .10, .03) * exp(-altc / 4.5) * fire + vec3(.10, .04, .03) * exp(-altc / 14.);
      // moonlight brightens and blues the whole sky, most around the moon (its aureole)
      float dm = length(p - uMoon.xy);
      c += vec3(.018, .03, .07) * uMk * (.5 + .5 * exp(-alt / 40.));
      c += vec3(.55, .58, .66) * uMk * (.22 * exp(-dm / (uMoon.z * 1.1)) + .05 * exp(-dm / (uMoon.z * 5.)));
      // the Milky Way, mottled into dust lanes and star clouds
      vec3 mwc = texture2D(uMW, uv).rgb;
      // the faint arms (owner: the far part needs convincing): the photo is soft there, so a grain of unresolved stars,
      // fixed to the sky, fading out where the band is bright (the approved core stays as the photo has it)
      vec2 gi = floor(uv * vec2(8192., 4096.)); float gh = fract(sin(dot(mod(gi, 251.), vec2(12.9898, 78.233)) + dot(floor(gi / 251.), vec2(3.17, 7.71))) * 43758.5453);
      mwc *= mix((.62 + .85 * gh * gh * gh) / .8325, 1., smoothstep(.1, .3, dot(mwc, vec3(.33))));
      c += pow(mwc, vec3(1.1)) * 1.15 * ext * (1. - .8 * uMk) * uMWa;
      // below the horizon (the wide view's horizon bows up at the sides): dark land, its edge lit by the fires
      if (dv.z < 0.) { float g = -alt; c = vec3(.012, .010, .013) + vec3(.30, .09, .03) * fire * exp(-g / .35) * .6; }
      gl_FragColor = vec4(tone(c * 1.1) + dith(), 1.);
    }`;

  let pg = null;
  const painter = () => {
    if (pg) return pg;
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl", { antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
    if (!gl) return null;
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn("sky shader", gl.getShaderInfoLog(o)); dbg("shader: " + String(gl.getShaderInfoLog(o)).slice(0, 300)); } return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, SC ? HEAD + SC.fs : SK.name === "night" ? NIGHT : SMOKE2 ? SMOKE : HAZES[SK.name] ? HAZE : SUNSET)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { dbg("link failed: " + String(gl.getProgramInfoLog(pr)).slice(0, 200)); return null; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = n => gl.getUniformLocation(pr, n);
    return pg = { cv, gl, u, tex: null };
  };

  /* ---------- the night's stars and moon, drawn over the painted sky ---------- */
  const bvRGB = bv => { const t = Math.max(-.4, Math.min(2, bv));
    const st = [[-.4, [155, 176, 255]], [0, [202, 216, 255]], [.4, [248, 247, 255]], [.65, [255, 244, 234]], [1, [255, 221, 180]], [1.5, [255, 196, 140]], [2, [255, 170, 110]]];
    let k = 1; while (k < st.length - 1 && t > st[k][0]) k++; const [t0, a] = st[k - 1], [t1, b] = st[k], f = (t - t0) / (t1 - t0);
    return a.map((v, j) => Math.round(v + (b[j] - v) * f)); };

  function drawMoon(x, cx, cy, Rp, M, rot, ext) {
    const S = Math.ceil(Rp) + 2, cv = document.createElement("canvas"); cv.width = cv.height = S * 2;
    const g = cv.getContext("2d"), id = g.createImageData(S * 2, S * 2), D = id.data, T = A.moon, Hm = A.relief;
    // screen directions (y up): the bright limb, toward the Sun; lunar north (≈ the ecliptic pole's direction)
    const th = (rot - M.chi) * R, bx = Math.sin(th), by = Math.cos(th);
    const tn = (rot - M.axis) * R, nX = [Math.sin(tn), Math.cos(tn)], eX = [Math.cos(tn), -Math.sin(tn)];
    // in the lunar frame (east, north, toward us): the Sun's direction
    const si = Math.sin(M.i), sv = [si * (bx * eX[0] + by * eX[1]), si * (bx * nX[0] + by * nX[1]), Math.cos(M.i)];
    const tex = (U, V, src, ch) => { const X = ((U % 1 + 1) % 1) * (src.w - 1), Y = Math.max(0, Math.min(1, V)) * (src.h - 1), x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0;
      const at = (i, j) => src.d[((Math.min(j, src.h - 1)) * src.w + ((i + src.w) % src.w)) * 4 + ch];
      return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy; };
    const bump = 1;
    for (let j = 0; j < S * 2; j++) for (let i = 0; i < S * 2; i++) {
      const sx = (i + .5 - S) / Rp, sy = -(j + .5 - S) / Rp, r2 = sx * sx + sy * sy;
      const cov = Math.max(0, Math.min(1, (1 - Math.sqrt(r2)) * Rp + .5)); if (cov <= 0) continue;
      const z = Math.sqrt(Math.max(0, 1 - r2));
      const xl = sx * eX[0] + sy * eX[1], yl = sx * nX[0] + sy * nX[1];
      const lat = Math.asin(Math.max(-1, Math.min(1, yl))), lon = Math.atan2(xl, z);
      const U = .5 + lon / (2 * Math.PI), V = .5 - lat / Math.PI;
      let alb = (tex(U, V, T, 0) * .3 + tex(U, V, T, 1) * .59 + tex(U, V, T, 2) * .11) / 255;
      alb = Math.max(0, .52 + (alb - .52) * 1.15);                          // LRO's normalised albedo: maria about half the highlands, as they are
      // relief: tilt the normal by the slope of the height map, so craters and mountains catch light at the terminator
      // (8-bit heights, ~10 km per map pixel: about 2.5× the real slopes, the way the eye reads the terminator)
      const du = 1.5 / Hm.w, dv = 1.5 / Hm.h;
      const rb = .02 * bump * Math.min(1, z * 2.5);   // relief fades out toward the limb, where the slopes would fold over
      const hx = (tex(U + du, V, Hm, 0) - tex(U - du, V, Hm, 0)) * .5 / 1.5 * rb, hy = (tex(U, V - dv, Hm, 0) - tex(U, V + dv, Hm, 0)) * .5 / 1.5 * rb;
      const cl = Math.cos(lat), sl = Math.sin(lat), co = Math.cos(lon), so = Math.sin(lon);
      const N = [cl * so, sl, cl * co], tE = [co, 0, -so], tN = [-sl * so, cl, -sl * co];
      let n0 = N[0] - tE[0] * hx - tN[0] * hy, n1 = N[1] - tE[1] * hx - tN[1] * hy, n2 = N[2] - tE[2] * hx - tN[2] * hy; const nl = Math.hypot(n0, n1, n2); n0 /= nl; n1 /= nl; n2 /= nl;
      const mu0 = n0 * sv[0] + n1 * sv[1] + n2 * sv[2], mu = Math.max(.02, n2);
      const sm0 = N[0] * sv[0] + N[1] * sv[1] + N[2] * sv[2];                 // the smooth sphere decides day and night (no light leaking past the terminator)
      const day = Math.max(0, Math.min(1, sm0 * 18 + .5));
      let L = mu0 > 0 ? alb * 2 * mu0 / (mu0 + mu) : 0; L *= day;
      L = L * (.9 + .15 * (1 - M.i / Math.PI));                              // a little opposition brightening near full
      L += alb * .034 * Math.pow(1 - M.k, 3) * (1 - day * .9);              // earthshine: strong on a thin crescent, gone by the quarter
      const o = (j * S * 2 + i) * 4, v = 1 - Math.exp(-L * 3.4);
      D[o] = Math.min(255, v * 255 * cov * ext[0]); D[o + 1] = Math.min(255, v * 255 * .975 * cov * ext[1]); D[o + 2] = Math.min(255, v * 255 * .93 * cov * ext[2]); D[o + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    // added to the sky: the unlit part is the sky itself (stars behind the disc are left out), the lit part glows on it
    x.save(); x.globalCompositeOperation = "lighter"; x.drawImage(cv, cx - S, cy - S); x.restore();
  }

  /* ---------- render ---------- */
  let last = null;
  // if the GPU gives up on a heavy scene (context lost: a watchdog on a slow GPU), start a new painter and try again at
  // 1x, then stop trying (the page keeps its gradient). ?skydebug shows what happened, for checking on a real phone
  let lost = 0; const dbg = Q.has("skydebug") ? (() => { const d = document.createElement("div");
    d.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;font:11px/1.4 monospace;color:#fff;background:rgba(0,0,0,.7);padding:6px 8px;border-radius:6px;max-width:90vw;white-space:pre-wrap;pointer-events:none";
    const add = () => document.body && document.body.append(d); document.body ? add() : addEventListener("DOMContentLoaded", add); return t => { d.textContent += t + "\n"; }; })() : () => {};
  /* ---------- the picture, remembered (Dec 6, for speed) ----------
     every scene that depends only on the screen size, the pixel ratio and the visit's seed (all but night and orbit,
     which follow the real time and the visitor's place) is kept in Cache Storage as a lossless PNG once it's painted, and
     a later visit with the same key gets it back instead of running the shader (deep is seconds of GPU on a phone). the
     key: scene + css size + ratio + seed + the query string + a hash of the scene's shader and draw code and of
     render0/finish, so any change to them paints afresh. at most KEEP pictures are kept. the first call can't wait for
     the (async) cache: on Chromium it returns nothing (the .sky layer keeps its CSS gradient for those few ms, as it
     always did before the first paint), on the GL path a tiny gradient of the same first-guess colours stands in */
  const PCN = "pac-sky", PKEEP = 6, PV = "1";
  const phash = str => { let a = 0x811c9dc5, b = 0x01000193; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) ^ (b >>> 15); }
    return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0") + str.length.toString(36); };
  const PCACHE = SK.name !== "night" && !(SC && (SC.assets || SC.place || SC.stars || SC.init)) && !Q.has("skydebug") && !Q.has("skynocache") && !!window.caches;
  const PSRC = PCACHE ? phash([PV, SK.name, SC ? HEAD + SC.fs + String(SC.draw) : SK.name === "sunset" ? SUNSET : SMOKE2 ? SMOKE + String(smokeDraw) : HAZE + JSON.stringify(HAZES[SK.name]), String(render0), String(finish), location.search].join("#")) : "";
  const pmem = new Map(), pmiss = new Set(), pwait = new Map();
  const preq = k => new Request(location.origin + "/__sky/" + k + ".png");
  const pstub = () => { const c = document.createElement("canvas"); c.width = 1; c.height = 64; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 64);
    SK.stops.forEach(([f, c3]) => g.addColorStop(f, `rgb(${c3.join(",")})`)); x.fillStyle = g; x.fillRect(0, 0, 1, 64); return c; };
  /* ---------- baked pictures (Dec 6, owner: the background must be IMMEDIATE) ----------
     deep and bloom depend only on the screen's shape, the pixel ratio and the seed, so a few seeds are painted ahead of
     time by this same code (node dev/bake-skies.js) at a desktop and a phone size and kept in sky/baked/. the SKY head
     script picks one (never the same twice in a row), shows it as .sky's CSS background as soon as it's downloaded
     (html.sky-baked) and hands the same request over as SK.bakeImg; render() cover-fits it into the picture both glass
     paths use, so no shader runs. it's used only while the scene's code still hashes to what was baked (else the live
     render, as before: re-run the bake), the framing class matches (phone below 700 px wide) and the crop keeps at least
     72% of the picture each way (a portrait tablet gets the live render) */
  const BK = SK.baked || null;
  function bakeHash() { return phash([SK.name, HEAD, SC ? SC.fs + String(SC.draw) : HAZE + JSON.stringify(HAZES[SK.name]) + String(hazeDraw)].join("#")); }
  let bimg = null, bfail = !BK;
  if (BK && BK.hash !== bakeHash()) { bfail = true; document.documentElement.classList.remove("sky-baked");
    console.warn("sky: the baked " + SK.name + " is stale (run node dev/bake-skies.js); painting it live"); dbg(SK.name + ": baked picture stale, live render"); }
  if (BK && !bfail) { const im = SK.bakeImg;
    (im && im.decode ? im.decode() : Promise.reject()).then(() => { const was = bimg; bimg = im; if (!was && lastFit !== false) emit(); }, () => { bfail = true; document.documentElement.classList.remove("sky-baked"); dbg(SK.name + ": baked picture failed to load"); emit(); }); }
  let lastFit; const bakeFits = (w, h) => lastFit = (w < 700) === !!BK.phone && Math.min(w / h, BK.w / BK.h) / Math.max(w / h, BK.w / BK.h) >= .72;
  // force (consent given or withdrawn after the first paint): the new place replaces the old one, and a scene refetches what
  // depends on it (orbit's detailed tiles)
  function setPlace(lat, lon, force) { if (place && place.sure && !force) return; if (place && place.lat === lat && place.lon === lon) return;
    place = { lat, lon, sure: true }; placeOk(place);
    if (force && SC && SC.prefetch) SC.prefetch({ place, base: BASE, SA, emit, sky: { astro, now } }).catch(() => {});
    if (PLACED) emit(); }
  function render(w, h, K) {
    if (gated) return document.documentElement.classList.contains("glsk") ? null : pstub();   // night / orbit: held until it can paint once, complete
    if (BK && !bfail && bakeFits(w, h)) {
      if (!bimg && SK.bakeImg.complete && SK.bakeImg.naturalWidth) bimg = SK.bakeImg;   // already here: no need to wait for decode()'s answer
      if (!bimg) return document.documentElement.classList.contains("glsk") ? null : pstub();
      const W = Math.round(w * K), Hh = Math.round(h * K), out = document.createElement("canvas"); out.width = W; out.height = Hh;
      const x = out.getContext("2d"), iw = bimg.naturalWidth, ih = bimg.naturalHeight, s = Math.max(W / iw, Hh / ih);
      x.imageSmoothingQuality = "high"; x.drawImage(bimg, (W - iw * s) / 2, (Hh - ih * s) / 2, iw * s, ih * s);
      const c = Math.max(w / BK.w, h / BK.h), light = BK.l ? { x: BK.l[0] * c + (w - BK.w * c) / 2, y: BK.l[1] * c + (h - BK.h * c) / 2 } : null;
      dbg(`${SK.name}: baked ${BK.f} → ${w}x${h} @${K}`);
      return finish(out, x, light, w, h);
    }
    if (!PCACHE || lost) return render1(w, h, K);
    const key = SK.name + "-" + phash([PSRC, w, h, K, SK.seed || 0].join("|"));
    const m = pmem.get(key); if (m) return finish(m.out, m.out.getContext("2d"), m.light, w, h);
    if (pmiss.has(key)) {
      const r = render1(w, h, K); if (!r || (pg && pg.gl.isContextLost())) return r;
      const light = SK.light; pmem.set(key, { out: r, light });
      // stored when the page is idle; toBlob encodes off the main thread where it can
      const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 1500);
      idle(() => r.toBlob(b => { if (!b) return; caches.open(PCN).then(async c => {
        await c.put(preq(key), new Response(b, { headers: { "content-type": "image/png", "x-light": JSON.stringify(light) } }));
        try { localStorage.setItem("pac-skyseed-" + SK.name, String(SK.seed || 0)); } catch (e) {}   // for SEED_REUSE (index.html's SKY script)
        const ks = await c.keys(); for (const q of ks.slice(0, Math.max(0, ks.length - PKEEP))) await c.delete(q); }).catch(() => {}); }, "image/png"));
      return r;
    }
    if (!pwait.has(key)) pwait.set(key, caches.open(PCN).then(c => c.match(preq(key))).then(async res => {
      if (!res) throw 0;
      const light = JSON.parse(res.headers.get("x-light") || "null"), bm = await createImageBitmap(await res.blob());
      if (bm.width !== Math.round(w * K) || bm.height !== Math.round(h * K)) throw 0;
      const out = document.createElement("canvas"); out.width = bm.width; out.height = bm.height; out.getContext("2d").drawImage(bm, 0, 0); bm.close && bm.close();
      pmem.set(key, { out, light });
    }).catch(() => { pmiss.add(key); }).then(() => { pwait.delete(key); emit(); }));
    return document.documentElement.classList.contains("glsk") ? null : pstub();
  }
  function render1(w, h, K) {
    if (lost) K = 1; if (lost > 2) return null;
    const t0 = performance.now(), r = render0(w, h, K), P = pg;
    if (P && P.gl.isContextLost()) { lost++; pg = null; dbg(`${SK.name}: GPU context lost (try ${lost}), retrying at 1x`); setTimeout(emit, 400); return null; }
    dbg(`${SK.name}: ${w}x${h} @${K} ${r ? "ok" : "no picture"} ${Math.round(performance.now() - t0)} ms`);
    return r;
  }
  function hazeDraw(gl, u, w, h, x, P) {
    const Z = HAZES[SK.name], sun = [w * Z.at[0], h * Z.at[1]], sr = Math.max(12, Math.min(w, h) * Z.r);
    gl.uniform2f(u("uSun"), ...sun); gl.uniform1f(u("uSr"), sr); gl.uniform1f(u("uRing"), Z.ring);
    [["uTop", Z.top], ["uMid", Z.mid], ["uLow", Z.low], ["uSunC", Z.sun], ["uGlow", Z.glow], ["uPl", Z.pl], ["uBand", Z.band]].forEach(([k, v]) => gl.uniform3f(u(k), ...v));
    gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(P.cv, 0, 0);
    return { x: sun[0], y: sun[1] };
  }
  // smoke round 2: the shader, then a few embers and ash flakes drifting up through it (2D, sparse, fixed per seed)
  function smokeDraw(gl, u, w, h, x, P) {
    const sun = [w * .76, h * .30], sr = Math.max(12, Math.min(w, h) * .028), seed = SK.seed || 0;
    gl.uniform2f(u("uSun"), ...sun); gl.uniform1f(u("uSr"), sr); gl.uniform1f(u("uPx"), (seed * 7.31) % 10);
    gl.uniform4f(u("uQ"), ...(w < 700 ? [0, .33, 1, .66] : [.05, .2, .56, .92]));   // the headline's box on the first screen
    gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(P.cv, 0, 0);
    let r = (Math.floor(seed * 1000) % 2147483646) + 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    const K = x.canvas.width / w; x.save(); x.scale(K, K); x.globalCompositeOperation = "lighter";
    const n = Math.round(w * h / 26000);
    for (let i = 0; i < n; i++) {
      const fy = Math.pow(rnd(), .55), ex = rnd() * w, ey = h * fy, ember = rnd() < .55;
      if (ember) {   // a glowing ember: more of them low, near the fire; a short streak where it's rising fast
        const s = (.5 + rnd() * 1.1) * (.5 + fy * .7), a = (.25 + rnd() * .6) * (.3 + .7 * fy), ang = -Math.PI / 2 + (rnd() - .3) * 1.1, len = s * (1 + rnd() * 5);
        const g = x.createRadialGradient(ex, ey, 0, ex, ey, s * 4); g.addColorStop(0, `rgba(255,170,70,${a * .5})`); g.addColorStop(1, "rgba(255,90,20,0)");
        x.fillStyle = g; x.beginPath(); x.arc(ex, ey, s * 4, 0, 7); x.fill();
        x.strokeStyle = `rgba(255,${190 + rnd() * 50 | 0},${110 + rnd() * 60 | 0},${a})`; x.lineWidth = s; x.lineCap = "round";
        x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex + Math.cos(ang) * len, ey + Math.sin(ang) * len); x.stroke();
      }
    }
    x.globalCompositeOperation = "source-over";
    for (let i = 0; i < n * .8; i++) {   // ash: pale grey flakes, a few px, tumbling (drawn as small tilted ellipses)
      const ex = rnd() * w, ey = rnd() * h, s = .6 + rnd() * 1.6, a = .12 + rnd() * .25;
      x.fillStyle = `rgba(${200 + rnd() * 30 | 0},${185 + rnd() * 25 | 0},${170 + rnd() * 20 | 0},${a})`;
      x.beginPath(); x.ellipse(ex, ey, s, s * (.3 + rnd() * .5), rnd() * 3.14, 0, 7); x.fill();
    }
    x.restore();
    return { x: sun[0], y: sun[1] };
  }
  function render0(w, h, K) {
    const P = painter(); if (!P) return null;
    const W = Math.round(w * K), Hh = Math.round(h * K), { gl, u } = P;
    P.cv.width = W; P.cv.height = Hh; gl.viewport(0, 0, W, Hh);
    gl.uniform2f(u("uR"), w, h); gl.uniform1f(u("uK"), K); gl.uniform1f(u("uSeed"), SK.seed || 0);
    const out = document.createElement("canvas"); out.width = W; out.height = Hh; const x = out.getContext("2d");
    let light = null;
    if (SC) {
      light = SC.draw({ gl, u, P, w, h, K, x, A: SA, seed: SK.seed || 0, place: place || guess(), base: BASE, emit,
        sky: { astro, now, stars: A.stars, moonReady: !!(A.moon && A.relief), drawMoon, bvRGB } }) || null;
    } else if (SK.name === "sunset") {
      const sun = [w * (w < 700 ? .74 : .79), h * .962 + Math.max(16, Math.min(34, h * .03)) * .15], sr = Math.max(16, Math.min(34, h * .03));
      gl.uniform2f(u("uSun"), sun[0], sun[1]); gl.uniform1f(u("uSr"), sr); gl.uniform1f(u("uCov"), Q.get("clouds") === "few" ? .13 : Q.get("clouds") === "calm" ? .2 : 0); gl.uniform1f(u("uCalm"), Q.get("clouds") === "calm" ? 1 : 0);   // calm (owner, Dec 6: "give me calmer sunset"): fewer clouds, softer rays, fainter cirrus, the deck less contrasty; few = fewer clouds only
      gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(P.cv, 0, 0);
      light = { x: sun[0], y: sun[1] };
    } else if (SMOKE2) {
      light = smokeDraw(gl, u, w, h, x, P);
    } else if (HAZES[SK.name]) {
      light = hazeDraw(gl, u, w, h, x, P);
    } else {
      const pl = place || { lat: 45, lon: 0 }, t = astro(now(), pl.lat, pl.lon), M = t.moon;
      const ready = !!place;
      const Fv = 80, moonUp = ready && M.alt > -.3 && !!A.moon;
      // face the Moon when it's up (placed right of centre, where the sun was); otherwise face the equator
      // the lens looks level at the horizon, which runs straight along the bottom of the screen; Fv degrees up to the top
      // (more if the moon is higher than that)
      const top = moonUp ? Math.max(Fv, M.alt + 12) : Fv, S = h / (2 * Math.tan(Math.min(top, 150) / 2 * R)), fx = w < 700 ? .79 : .74, altC = 0;
      const A0 = moonUp ? M.az - 2 * Math.atan((fx - .5) * w / S / 2) / R / Math.max(.3, Math.cos(M.alt * R)) : (pl.lat >= 0 ? 180 : 0);
      const dir = (az, alt) => [Math.sin(az * R) * Math.cos(alt * R), Math.cos(az * R) * Math.cos(alt * R), Math.sin(alt * R)];
      const F = dir(A0, altC), Rt = (() => { const v = [F[1], -F[0], 0], l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l, 0]; })();
      const Up = [Rt[1] * F[2] - Rt[2] * F[1], Rt[2] * F[0] - Rt[0] * F[2], Rt[0] * F[1] - Rt[1] * F[0]];
      const scr = (alt, az) => { const d = dir(az, alt), x = d[0] * Rt[0] + d[1] * Rt[1] + d[2] * Rt[2], y = d[0] * Up[0] + d[1] * Up[1] + d[2] * Up[2], z = d[0] * F[0] + d[1] * F[1] + d[2] * F[2];
        if (z < -.6) return [-1e4, -1e4]; const k = 2 / (1 + z); return [w / 2 + k * x * S, h - k * y * S]; };
      const unscr = (sx, sy) => { const X = (sx - w / 2) / S, Y = (h - sy) / S, r2 = X * X + Y * Y, z = (4 - r2) / (4 + r2), a = (1 + z) / 2;
        const d = [0, 1, 2].map(i => Rt[i] * X * a + Up[i] * Y * a + F[i] * z); return [Math.asin(Math.max(-1, Math.min(1, d[2]))) / R, Math.atan2(d[0], d[1]) / R]; };
      const Rp = Math.min(w, h) * .075 > 64 ? 64 : Math.max(34, Math.min(w, h) * .075);   // css px; the real thing at this field of view would be 5 px
      const mxy = moonUp ? scr(M.alt, M.az) : [-999, -999];
      const mk = moonUp ? M.k * Math.max(0, Math.min(1, M.alt / 8 + .2)) : 0;
      gl.uniform1f(u("uLat"), pl.lat); gl.uniform1f(u("uLst"), t.lst); gl.uniform1f(u("uS"), S); gl.uniform3f(u("uF"), ...F); gl.uniform3f(u("uRt"), ...Rt); gl.uniform3f(u("uUp"), ...Up);
      gl.uniform3f(u("uMoon"), mxy[0], mxy[1], Rp); gl.uniform1f(u("uMk"), mk); gl.uniform1f(u("uMWa"), ready && A.mw ? 1 : 0);
      if (A.mw && !P.tex) { P.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, P.tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, A.mw); gl.uniform1i(u("uMW"), 0); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(P.cv, 0, 0);
      x.save(); x.scale(K, K);
      if (ready && A.stars) {
        // stars: magnitude → size and brightness, B−V → colour (mostly white to the eye), dimmed and reddened low down,
        // and drowned by moonlight: a full moon high up hides the faint ones
        const lim = 6.1 - 2.2 * mk, S = A.stars; x.globalCompositeOperation = "lighter";
        for (let k = 0; k < S.length; k += 4) {
          const ra = S[k] / 100, dec = S[k + 1] / 100; let m = S[k + 2] / 100;
          const hz = t.horiz((ra + 360) % 360, dec); if (hz.alt < .3) continue;
          const X = 1 / Math.max(.06, Math.sin(hz.alt * R)); m += .22 * (X - 1); if (m > lim) continue;
          const [sx, sy] = scr(hz.alt, hz.az); if (sx < -4 || sx > w + 4 || sy < -4) continue;
          if (moonUp && Math.hypot(sx - mxy[0], sy - mxy[1]) < Rp + 2) continue;
          const fl = Math.pow(10, -.4 * (m - lim)), a = Math.min(1, .3 + fl * .9);
          let [r, g, b] = bvRGB(S[k + 3] / 100); const de = .45; r = r + (255 - r) * de; g = g + (255 - g) * de; b = b + (255 - b) * de;
          if (X > 2) { g *= .96; b *= .88; }
          const rad = .5 + Math.min(1.7, .34 * Math.max(0, 4.6 - m));
          if (m < 1.6) { const gr = x.createRadialGradient(sx, sy, 0, sx, sy, rad * 5); gr.addColorStop(0, `rgba(${r | 0},${g | 0},${b | 0},${.22 * a})`); gr.addColorStop(1, "rgba(0,0,0,0)");
            x.fillStyle = gr; x.fillRect(sx - rad * 5, sy - rad * 5, rad * 10, rad * 10); }
          x.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${a})`; x.beginPath(); x.arc(sx, sy, rad, 0, 7); x.fill();
        }
        // beyond the catalogue (fainter than 6th magnitude): filled in where the Milky Way says the stars are dense.
        // these are statistical, not real positions; every star brighter than 6 above is a real one
        const mwc = A.mwd, rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
        const nF = mwc ? Math.round(w * h / 140 * (1 - .85 * mk)) : 0;   // (the stars can arrive before the Milky Way picture)
        for (let k = 0; k < nF; k++) {
          const sx = rnd() * w, sy = rnd() * h, [alt, az] = unscr(sx, sy); if (alt < 1) continue;
          const eq = (() => { const a = alt * R, Az = az * R, f = pl.lat * R;
            const dec = Math.asin(Math.sin(f) * Math.sin(a) + Math.cos(f) * Math.cos(a) * Math.cos(Az));
            const hh = Math.atan2(-Math.sin(Az) * Math.cos(a), Math.sin(a) * Math.cos(f) - Math.cos(a) * Math.cos(Az) * Math.sin(f));
            return [((t.lst - hh / R) % 360 + 540) % 360 - 180, dec / R]; })();
          const mx = Math.min(A.mw.width - 1, Math.max(0, Math.round((eq[0] + 180) / 360 * A.mw.width))), my = Math.min(A.mw.height - 1, Math.max(0, Math.round((90 - eq[1]) / 180 * A.mw.height)));
          const dens = .2 + 5 * mwc[(my * A.mw.width + mx) * 4] / 255; if (rnd() * 3.4 > dens) continue;
          const ext = Math.exp(-.3 / Math.max(.08, Math.sin(alt * R)));
          x.fillStyle = `rgba(235,238,255,${(.12 + .3 * rnd() * rnd()) * ext})`; x.fillRect(sx, sy, .9, .9);
        }
        x.globalCompositeOperation = "source-over";
      }
      x.restore();
      if (moonUp) {
        const X = 1 / Math.max(.06, Math.sin(Math.max(.5, M.alt) * R)), ext = [Math.exp(-.06 * (X - 1)), Math.exp(-.13 * (X - 1)), Math.exp(-.26 * (X - 1))];
        drawMoon(x, mxy[0] * K, mxy[1] * K, Rp * K, M, M.pa, ext);
        light = { x: mxy[0], y: mxy[1] };
      }
      SK.moon = moonUp ? { alt: M.alt, az: M.az, illum: M.k, x: mxy[0], y: mxy[1], r: Rp } : null;
    }
    // the page's sky colours (edges, overscroll, theme colour, the "futures." glow) from the picture itself
    return finish(out, x, light, w, h);
  }
  // the page's colours and the light's spot, read from the finished picture (also for a picture from the cache)
  function finish(out, x, light, w, h) {
    const W = out.width, Hh = out.height;
    const col = (fx, fy) => { const d = x.getImageData(Math.min(W - 1, Math.round(fx * W)), Math.min(Hh - 1, Math.round(fy * Hh)), 1, 1).data; return [d[0], d[1], d[2]]; };
    SK.stops = [0, .28, .55, .78, 1].map(f => [f, col(.3, Math.min(.999, f))]);
    const st = document.documentElement.style, hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
    ["--sky-1", "--sky-2", "--sky-3", "--sky-4", "--haze"].forEach((k, i) => st.setProperty(k, hex(SK.stops[i][1])));
    const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = hex(SK.stops[0][1]);
    SK.light = light;
    if (light) { st.setProperty("--sun-x", `${(w - light.x) / w * 100 - 4}vw`); st.setProperty("--sun-y", `${light.y / h * 100 - 4}vh`); }
    return last = out;
  }

  /* ---------- shooting stars (night): one every 15 to 50 s, a second or less, over the sky and under the page ---------- */
  if (SK.name === "night" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const cv = document.createElement("canvas"); cv.className = "meteor"; cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-3;pointer-events:none";
    const go = () => {
      const k = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; cv.width = w * k; cv.height = h * k;
      const x = cv.getContext("2d"); x.scale(k, k);
      const sx = w * (.1 + .8 * Math.random()), sy = h * (.04 + .4 * Math.random()), an = (Math.random() < .5 ? 1 : -1) * (.35 + .7 * Math.random()) + Math.PI / 2 * 0;
      const dir = [Math.cos(an) * (Math.random() < .5 ? 1 : -1), Math.abs(Math.sin(an)) * .55 + .25], dl = Math.hypot(dir[0], dir[1]); dir[0] /= dl; dir[1] /= dl;
      const len = Math.min(w, h) * (.25 + .3 * Math.random()), dur = 450 + 600 * Math.random(), tail = 70 + 90 * Math.random(), bright = .55 + .45 * Math.random();
      const t0 = performance.now();
      const fr = t => { const u = Math.min(1, (t - t0) / dur); x.clearRect(0, 0, w, h);
        const e = u * len, hx = sx + dir[0] * e, hy = sy + dir[1] * e, tl = Math.min(e, tail * (1 - u * .3));
        const a = bright * Math.sin(Math.PI * Math.min(1, u * 1.15)) ;
        const gr = x.createLinearGradient(hx, hy, hx - dir[0] * tl, hy - dir[1] * tl);
        gr.addColorStop(0, `rgba(235,255,240,${a})`); gr.addColorStop(.25, `rgba(200,225,255,${a * .5})`); gr.addColorStop(1, "rgba(160,190,255,0)");
        x.strokeStyle = gr; x.lineWidth = 1.4; x.lineCap = "round"; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - dir[0] * tl, hy - dir[1] * tl); x.stroke();
        x.fillStyle = `rgba(245,255,250,${a})`; x.beginPath(); x.arc(hx, hy, 1.1, 0, 7); x.fill();
        if (u < 1) requestAnimationFrame(fr); else { x.clearRect(0, 0, w, h); next(); } };
      requestAnimationFrame(fr);
    };
    const next = () => setTimeout(() => document.hidden ? next() : go(), (Q.has("meteors") ? 2500 : 15000 + Math.random() * 35000));
    addEventListener("DOMContentLoaded", () => { const s = document.querySelector(".sun"); (s || document.body).after(cv); setTimeout(go, Q.has("meteors") ? 1500 : 5000 + Math.random() * 9000); });
  }

  window.SKYPIC = {
    render, bakeHash, on: f => listeners.push(f), get last() { return last; }, get mw() { return A.mw; },
    place: (lat, lon, force) => setPlace(lat, lon, force),
  };
})();
