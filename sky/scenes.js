/* SKYSCENES (owner, Dec 6: "I don't want just skies"): backgrounds that aren't skies, painted once into the same full-screen
   picture as the skies (sky/sky.js), so both glass paths bend the same pixels. each scene gives sky.js:
     fs      the fragment shader body (sky.js puts its HEAD in front: uR css size, uK pixel ratio, uSeed, hash/noise/fbm,
             tone(), px() = css pixel from the top left, dith())
     draw()  sets its uniforms, draws, then paints anything 2D on top; returns the light's screen spot (for the scratches)
     assets  images it needs (loaded as ImageBitmaps, then the picture is painted again)
   ?sky=deep | orbit | strata | greenhouse */
(() => {
  const S = window.SKYSCENES = {};
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  /* ---------- 1. deep: a drowned metropolis, looking up from the middle of an avenue to the surface ----------
     a real ray cast through a city grid (one tower per block, 80 m blocks, 22 m streets), the water's own light
     (bright straight up, dark toward the horizon), towers fading into it with distance, Snell's window at the surface
     with the dust-orange sky of 2133 in it, the sun broken up by the ripples, shafts of light, caustics on the walls */
  S.deep = {
    fs: `
    uniform vec3 uO, uF, uRt, uUp; uniform float uFov; uniform vec3 uSunD; uniform vec2 uSunS;
    const float C = 80., SURF = 210., BLV = 38.;
    float h1(vec2 c){ return hash(c * 1.37 + uSeed * .113); }
    // a block: a podium, a tower on it (set back), sometimes a mast. one block per 80 m cell, 22 m streets,
    // and a 76 m boulevard down the middle (the camera stands in it)
    void block(vec2 c, out vec4 fp, out float hp, out vec4 ft, out float ht, out vec4 fm, out float hm){
      float a = h1(c), b = h1(c + 17.1), e = h1(c + 41.7), g = h1(c + 23.3);
      float x0 = c.x * C + 11., x1 = c.x * C + C - 11., z0 = c.y * C + 11., z1 = c.y * C + C - 11.;
      if (c.x == 0.) x0 = max(x0, BLV); if (c.x == -1.) x1 = min(x1, -BLV);
      fp = vec4(x0, z0, x1, z1); hp = a < .07 ? 0. : 8. + 30. * h1(c + 5.5);
      float sx = (x1 - x0) * (.12 + .2 * h1(c + 3.3)), sz = (z1 - z0) * (.12 + .2 * h1(c + 8.2));
      ft = vec4(x0 + sx, z0 + sz, x1 - sx * (.6 + .8 * h1(c + 2.6)), z1 - sz * (.6 + .8 * h1(c + 9.9)));
      ht = a < .07 ? 0. : hp + 30. + 230. * pow(b, 1.7) + (e > .9 ? 70. : 0.);
      vec2 mc = (ft.xy + ft.zw) * .5; float mw = 1.2 + 1.5 * g;
      fm = vec4(mc - mw, mc + mw); hm = (g > .55 && ht > 120.) ? ht + 18. + 50. * h1(c + 31.) : 0.;
    }
    // ray vs box; returns entry distance (or -1) and the face normal
    float box(vec3 o, vec3 d, vec3 b0, vec3 b1, out vec3 n){
      vec3 ta = (b0 - o) / d, tb = (b1 - o) / d, t0 = min(ta, tb), t1 = max(ta, tb);
      float tn = max(max(t0.x, t0.y), t0.z), tf = min(min(t1.x, t1.y), t1.z);
      if (tn >= tf || tn <= 0.) return -1.;
      n = tn == t0.x ? vec3(-sign(d.x), 0., 0.) : tn == t0.z ? vec3(0., 0., -sign(d.z)) : vec3(0., -sign(d.y), 0.);
      return tn;
    }
    // the water's own light along a direction: bright toward the surface, dark sideways and below
    vec3 medium(vec3 d){
      vec3 deep = vec3(.003, .022, .036), mid = vec3(.016, .12, .15), hi = vec3(.12, .40, .42);
      vec3 c = mix(deep, mid, smoothstep(-.25, .35, d.y));
      c = mix(c, hi, pow(smoothstep(.3, 1., d.y), 1.4));
      float s = max(dot(d, uSunD), 0.);
      c += vec3(.55, .6, .45) * (pow(s, 5.) * .18 + pow(s, 30.) * .3 + pow(s, 200.) * .4);
      return c;
    }
    // the surface from below: soft bright lines where the waves focus the light
    float ripples(vec2 p){
      vec2 q = p * .03; q += vec2(fbm3(q * 1.1 + 2.), fbm3(q * 1.1 + 7.)) * 1.3;
      vec2 i = floor(q), f = fract(q); float m1 = 9., m2 = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(hash(i + g), hash(i + g + 9.1));
        float dd = length(g + o - f); if (dd < m1) { m2 = m1; m1 = dd; } else if (dd < m2) m2 = dd; }
      return exp(-(m2 - m1) * 3.2) * .8;
    }
    float caust(vec3 p){
      vec2 q = p.xz * .07 + p.y * vec2(.025, .04) + uSeed;
      q += vec2(noise(q * 2.), noise(q * 2. + 5.)) * .4;
      vec2 i = floor(q), f = fract(q); float m1 = 9., m2 = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(hash(i + g), hash(i + g + 3.7));
        float dd = length(g + o - f); if (dd < m1) { m2 = m1; m1 = dd; } else if (dd < m2) m2 = dd; }
      return exp(-(m2 - m1) * 6.);
    }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y;
      vec2 s = vec2(p.x - W * .5, H * .5 - p.y) / (H * .5) * tan(uFov * .5);
      vec3 d = normalize(uF + uRt * s.x + uUp * s.y), o = uO;
      // march the city's cells (2D DDA over x/z), testing each block's podium, tower and mast
      vec2 cell = floor(o.xz / C), sg = sign(d.xz); vec2 dz = abs(d.xz) + 1e-5;
      vec2 tD = C / dz, nx = (cell + max(sg, 0.)) * C, tM = abs((nx - o.xz) / dz);
      float tHit = -1.; vec3 nH = vec3(0.); vec2 cH = vec2(0.); float part = 0., topH = 0.;
      for (int i = 0; i < 64; i++) {
        vec4 fp, ft, fm; float hp, ht, hm; block(cell, fp, hp, ft, ht, fm, hm);
        float best = 1e9; vec3 n;
        if (hp > 0.) { float t = box(o, d, vec3(fp.x, -5., fp.y), vec3(fp.z, hp, fp.w), n); if (t > 0. && t < best) { best = t; nH = n; part = 0.; topH = hp; } }
        if (ht > 0.) { float t = box(o, d, vec3(ft.x, -5., ft.y), vec3(ft.z, ht, ft.w), n); if (t > 0. && t < best) { best = t; nH = n; part = 1.; topH = ht; } }
        if (hm > 0.) { float t = box(o, d, vec3(fm.x, ht - 1., fm.y), vec3(fm.z, hm, fm.w), n); if (t > 0. && t < best) { best = t; nH = n; part = 2.; topH = hm; } }
        if (best < 1e8) { tHit = best; cH = cell; break; }
        float tc = min(tM.x, tM.y);
        if (o.y + d.y * tc > 360. || tc > 3200.) break;
        if (tM.x < tM.y) { tM.x += tD.x; cell.x += sg.x; } else { tM.y += tD.y; cell.y += sg.y; }
      }
      // the floor of the boulevard: silt over the old road
      float tF = d.y < 0. ? -o.y / d.y : 1e9;
      if (tF < 1e8 && (tHit < 0. || tF < tHit)) { tHit = tF; nH = vec3(0., 1., 0.); part = 3.; }
      vec3 med = medium(d), c;
      float tS = d.y > 0. ? (SURF - o.y) / d.y : 1e9;
      float sig = .0062 * (1. - .55 * smoothstep(.05, .95, d.y));       // the murk is thickest sideways; the light comes from above
      float depthTop = 1.;
      if (tHit > 0. && (o.y + d.y * tHit) < SURF) {
        vec3 hp = o + d * tHit, n = nH; float y = hp.y;
        vec3 alb;
        if (part > 2.5) {
          float sr = noise(hp.xz * vec2(.9, .25)) * .6 + fbm3(hp.xz * .05) * .8;
          alb = vec3(.20, .21, .17) * (.7 + .5 * sr);
        } else {
          // the facade: floors and bays. glass curtain walls, concrete grids, stone podiums; drowned rooms behind
          float sty = part < .5 ? 2. : h1(cH + 9.4) > .5 ? 1. : 0.;
          float u = n.x != 0. ? hp.z : hp.x;
          float fl = sty == 1. ? 3.7 : 4.2, bay = sty == 1. ? 1.5 : sty == 2. ? 5. : 3.2;
          vec2 gi = floor(vec2(u / bay, y / fl)), g = fract(vec2(u / bay, y / fl));
          float win = sty == 1. ? step(.05, g.x) * step(g.x, .95) * step(.08, g.y) * step(g.y, .94)
                     : sty == 2. ? step(.2, g.x) * step(g.x, .8) * step(.2, g.y) * step(g.y, .8)
                                 : step(.15, g.x) * step(g.x, .85) * step(.3, g.y) * step(g.y, .88);
          float gone = step(.84, hash(gi + cH * 3.1));                                  // panes gone: black holes into the floors
          vec3 wall = sty == 2. ? vec3(.36, .34, .3) : mix(vec3(.32, .33, .31), vec3(.24, .27, .29), h1(cH + 7.)) * (.8 + .4 * hash(cH + 1.3));
          vec3 glass = mix(vec3(.10, .22, .24), vec3(.02, .04, .05), gone) * (.8 + .4 * hash(gi + 4.));
          alb = mix(wall, glass, win);
          if (part > 1.5) alb = vec3(.25, .26, .25);
          // what grows on it: weed and silt thick low down, thinning up; streaks hanging off the ledges
          float gr = fbm(vec2(u, y) * .06 + cH) * 1.3 - smoothstep(5., 140., y) * .85 + .25;
          float streak = smoothstep(.5, .85, fbm(vec2(u * .45, y * .015) + cH * 2.));
          alb = mix(alb, vec3(.11, .15, .07), clamp(gr, 0., 1.) * .8);
          alb = mix(alb, alb * .55, streak * .6);
          alb *= 1. - .35 * smoothstep(topH - 3., topH, y) * 0.;
        }
        // light from above, fading with depth; caustics where the walls face the sun; dark in the street canyons
        float dl = exp(-(SURF - y) * .0075);
        vec3 sh = normalize(vec3(uSunD.x, 0., uSunD.z));
        float lit = part > 2.5 ? 1. : max(dot(n, sh), 0.) * .8 + .2 * max(n.y, 0.);
        float sky = part > 2.5 ? 1. : .55 + .45 * smoothstep(-.2, 1., n.y);
        float ca = caust(hp);
        float ao = part > 2.5 ? 1. : .4 + .6 * smoothstep(0., 60., y);
        c = alb * (sky * dl * vec3(.22, .55, .58) + lit * dl * vec3(.55, .85, .78) * (.3 + 1.7 * ca)) * ao * 1.6;
        float f = exp(-tHit * sig);
        c = mix(med, c, f);
      } else if (d.y > 0.) {
        // the surface from below: inside Snell's window (48.6° from straight up) the sky, outside it the water mirrored
        vec3 sp = o + d * tS; float ct = d.y;
        float win = smoothstep(.6, .72, ct);
        float rip = ripples(sp.xz), rip2 = ripples(sp.xz * 2.7 + 11.);
        vec3 sky = mix(vec3(.95, .5, .26), vec3(1.05, .78, .52), smoothstep(.69, 1., ct));    // 2133's dust sky above the water
        float sn = max(dot(d, uSunD), 0.);
        sky += vec3(2.4, 1.9, 1.3) * pow(sn, 300.) * (.6 + 1.2 * rip) + vec3(1., .7, .4) * pow(sn, 25.) * .55;
        vec3 cs = mix(medium(reflect(d, vec3(0., -1., 0.))) * .6, sky * (.65 + .35 * rip + .2 * rip2), win);
        cs += vec3(.7, .6, .45) * smoothstep(.6, .655, ct) * (1. - smoothstep(.655, .7, ct)) * .3;   // the window's bright rim
        if (tHit > 0.) cs = mix(cs, vec3(.03, .06, .07) * (.7 + .6 * rip), .8);                  // a tower out of the water, broken by the ripples
        c = mix(med, cs, exp(-tS * sig * .9));
      } else c = med;
      // shafts of light falling from the surface, fanning from the sun's spot; stronger through more water
      vec2 v = p - uSunS; float an = atan(v.x, v.y), r = length(v) / H;
      float sh = smoothstep(.5, .95, fbm3(vec2(an * 6. + uSeed, 1.3)) * .55 + fbm3(vec2(an * 19. + uSeed * 1.7, 4.2)) * .6);
      float tt = tHit > 0. ? tHit : min(tS, 700.);
      c += vec3(.14, .3, .27) * sh * (1. - exp(-tt * .005)) * exp(-r * 1.3) * .8;
      gl_FragColor = vec4(tone(c * 1.3) + dith(), 1.);
    }`,
    draw({ gl, u, w, h, K, x, seed }) {
      // the camera: in the boulevard, 20 m up, looking down it and up toward the surface
      const phone = w < 700, pitch = (phone ? 17 : 24) * Math.PI / 180, yaw = (phone ? 4 : 7) * Math.PI / 180, fov = (phone ? 76 : 66) * Math.PI / 180;
      const F = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
      const Rt = [Math.cos(yaw), 0, -Math.sin(yaw)], Up = [F[1] * Rt[2] - F[2] * Rt[1], F[2] * Rt[0] - F[0] * Rt[2], F[0] * Rt[1] - F[1] * Rt[0]];
      // the sun at 55° in the air, ahead and to the right; under water it's bent toward straight up
      const ea = 55 * Math.PI / 180, za = Math.asin(Math.cos(ea) / 1.333), az = yaw + .5;
      const sd = [Math.sin(za) * Math.sin(az), Math.cos(za), Math.sin(za) * Math.cos(az)];
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], tf = Math.tan(fov / 2);
      const sz = dot(sd, F), ss = [w / 2 + dot(sd, Rt) / sz / tf * h / 2, h / 2 - dot(sd, Up) / sz / tf * h / 2];
      gl.uniform3f(u("uO"), -6, 20, 40 + (Math.round(seed) % 9) * 80); gl.uniform3f(u("uF"), ...F); gl.uniform3f(u("uRt"), ...Rt); gl.uniform3f(u("uUp"), ...Up);
      gl.uniform1f(u("uFov"), fov); gl.uniform3f(u("uSunD"), ...sd); gl.uniform2f(u("uSunS"), ...ss);
      gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(gl.canvas, 0, 0);
      // marine snow: specks drifting in the water, a few near ones soft and big
      x.save(); x.scale(K, K); const r = rng(1 + Math.round(seed * 100));
      for (let i = 0; i < w * h / 1600; i++) {
        const sx = r() * w, sy = r() * h, near = Math.pow(r(), 6), rad = .6 + near * 3, a = (.05 + .2 * r()) * (1 - .5 * near);
        const g = x.createRadialGradient(sx, sy, 0, sx, sy, rad); g.addColorStop(0, `rgba(190,235,225,${a})`); g.addColorStop(1, "rgba(190,235,225,0)");
        x.fillStyle = g; x.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
      }
      x.restore();
      return { x: ss[0], y: ss[1] };
    }
  };

  /* ---------- 2. orbit: Earth at night from 420 km, looking north over the visitor's part of the world ----------
     NASA's Black Marble (VIIRS, 2012) for the night side, the "LARGEST" Earth (SVS) for the clouds and the dawn coming
     round the right limb; a thin blue limb, the green airglow line, patches of the lights already gone dark.
     satellites: one derelict up close catching the sun, a debris field of glints, and a few crawling across (animated) */
  const tex = (gl, unit, bm) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bm); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  let orbitTex = null;
  // the camera in the planet's frame (units: Earth radii): above lat0/lon0, heading north, pitched down
  const orbitCam = (w, h, place) => {
    const R = Math.PI / 180, Re = 6371, alt = 1900 / Re, phone = w < 700, fov = (phone ? 70 : 58) * R;
    const lat0 = Math.max(-75, Math.min(75, place.lat - 16)) * R, lon0 = place.lon * R;
    const up = [Math.cos(lat0) * Math.cos(lon0), Math.cos(lat0) * Math.sin(lon0), Math.sin(lat0)];
    const east = [-Math.sin(lon0), Math.cos(lon0), 0], north = [-Math.sin(lat0) * Math.cos(lon0), -Math.sin(lat0) * Math.sin(lon0), Math.cos(lat0)];
    const dip = Math.acos(1 / (1 + alt)), hz = phone ? .5 : .54;       // the horizon sits this far down the screen
    const pitch = dip - Math.atan((hz - .5) * 2 * Math.tan(fov / 2)), yaw = (phone ? 6 : 12) * R;
    const fh = [north[0] * Math.cos(yaw) + east[0] * Math.sin(yaw), north[1] * Math.cos(yaw) + east[1] * Math.sin(yaw), north[2] * Math.cos(yaw) + east[2] * Math.sin(yaw)];
    const F = fh.map((v, i) => v * Math.cos(pitch) - up[i] * Math.sin(pitch));
    const Rt = [F[1] * up[2] - F[2] * up[1], F[2] * up[0] - F[0] * up[2], F[0] * up[1] - F[1] * up[0]], rl = Math.hypot(...Rt); Rt.forEach((v, i) => Rt[i] = v / rl);
    const Up = [Rt[1] * F[2] - Rt[2] * F[1], Rt[2] * F[0] - Rt[0] * F[2], Rt[0] * F[1] - Rt[1] * F[0]];
    const O = up.map(v => v * (1 + alt));
    // the sun: below this horizon, off to the north-east, so dawn is just coming round the right-hand limb
    const sAz = 72 * R, sEl = -27 * R, sh = [north[0] * Math.cos(sAz) + east[0] * Math.sin(sAz), north[1] * Math.cos(sAz) + east[1] * Math.sin(sAz), north[2] * Math.cos(sAz) + east[2] * Math.sin(sAz)];
    const sun = sh.map((v, i) => v * Math.cos(sEl) + up[i] * Math.sin(sEl));
    const dir = (sx, sy) => { const a = (sx - w / 2) / (h / 2) * Math.tan(fov / 2), b = (h / 2 - sy) / (h / 2) * Math.tan(fov / 2);
      const d = F.map((v, i) => v + Rt[i] * a + Up[i] * b), l = Math.hypot(...d); return d.map(v => v / l); };
    const hits = d => { const b = O[0] * d[0] + O[1] * d[1] + O[2] * d[2], c = O[0] * O[0] + O[1] * O[1] + O[2] * O[2] - 1.012; return b * b - c > 0 && b < 0; };
    return { fov, O, F, Rt, Up, sun, dir, hits };
  };
  S.orbit = {
    assets: { night: "earth-night.jpg", day: "earth-day.jpg" }, place: 1,
    fs: `
    uniform vec3 uO, uF, uRt, uUp, uSun; uniform float uFov; uniform sampler2D uNight, uDay; uniform float uTex;
    const float RE = 6371.;
    vec2 ll(vec3 n){ return vec2(atan(n.y, n.x), asin(clamp(n.z, -1., 1.))); }
    vec2 uvOf(vec2 l){ return vec2(fract(l.x / 6.2831853 + .5), .5 - l.y / 3.1415927); }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y;
      vec2 s = vec2(p.x - W * .5, H * .5 - p.y) / (H * .5) * tan(uFov * .5);
      vec3 d = normalize(uF + uRt * s.x + uUp * s.y), o = uO;
      float b = dot(o, d), cc = dot(o, o) - 1., disc = b * b - cc;
      // the closest the ray comes to the planet (km above the ground), and where
      float tc = max(-b, 0.); vec3 pc = o + d * tc; float aC = (length(pc) - 1.) * RE;
      vec3 c = vec3(0.);
      float sunAtC = dot(normalize(pc), uSun);
      if (disc > 0. && b < 0.) {
        float t = -b - sqrt(disc); vec3 n = normalize(o + d * t);
        vec2 l = ll(n), uv = uvOf(l);
        vec3 nt = uTex > .5 ? texture2D(uNight, uv).rgb : vec3(.02, .03, .07);
        vec3 dy = uTex > .5 ? texture2D(uDay, uv).rgb : vec3(.2, .3, .4);
        // the lights are the warm part of the night picture; the blue is moonlit land. some of them are gone already:
        // whole regions dark, the rest dimmer than now
        float li = max(nt.r - nt.b * .9, 0.);
        vec3 base = nt - li * vec3(1., .82, .4);
        float off = smoothstep(.48, .62, fbm3(l * vec2(9., 11.) + uSeed));
        float fine = .35 + 1.5 * pow(noise(l * 5200.), 2.) * noise(l * 1500. + 3.);
        float cloud = smoothstep(.55, .9, dot(dy, vec3(.33))) * smoothstep(.18, .04, max(max(dy.r, dy.g), dy.b) - min(min(dy.r, dy.g), dy.b));
        vec3 lights = li * vec3(1.15, .86, .5) * (1. - .9 * off) * mix(1., fine, .6) * (1. - .75 * cloud) * 1.35;
        vec3 night = base * .3 + lights + vec3(.012, .016, .03) * cloud;
        // day: the dawn creeping round the limb, red at the terminator, the clouds catching it first
        float mu = dot(n, uSun);
        float dayK = smoothstep(-.02, .12, mu);
        vec3 day = dy * vec3(1.05, .97, .92) * pow(max(mu, 0.), .7) * 2.4;
        day *= mix(vec3(1.6, .55, .25), vec3(1.), smoothstep(.0, .25, mu));
        vec3 g = mix(night, day, dayK) + vec3(.9, .32, .1) * exp(-abs(mu - .02) / .045) * .1 * (.4 + cloud);
        // the air seen edge-on toward the limb: a haze, blue where the sun reaches it, deep blue-black where it doesn't
        float vz = max(dot(n, -d), 0.), path = 1. / max(vz, .06);
        float haze = 1. - exp(-path * .035);
        vec3 hz = mix(vec3(.01, .02, .05), vec3(.25, .45, .85), smoothstep(-.12, .2, mu));
        c = mix(g, hz, haze * .8);
        c += vec3(.05, .25, .1) * exp(-pow((vz - .06) / .05, 2.)) * .25;          // airglow seen down through
      } else {
        // above the limb: the atmosphere edge-on. blue scattering where the sun lights it, red and orange at the terminator,
        // and the thin green airglow line about 95 km up, all round
        float a = max(aC, 0.);
        float lit = smoothstep(-.25, .15, sunAtC), twi = exp(-pow((sunAtC + .02) / .09, 2.));
        vec3 ray = mix(vec3(.015, .035, .12), vec3(.35, .62, 1.3), lit) * exp(-a / 13.) + vec3(1.4, .5, .18) * twi * exp(-a / 6.);
        vec3 air = vec3(.12, .55, .22) * exp(-pow((a - 95.) / 5., 2.)) * .16 + vec3(.25, .06, .04) * exp(-pow((a - 230.) / 60., 2.)) * .05;
        c = ray * 1.3 + air;
        // the sun's glare behind the planet, just round the right-hand limb
        float sg = max(dot(d, uSun), 0.);
        c += vec3(1., .7, .4) * pow(sg, 60.) * .5 * exp(-a / 60.);
      }
      gl_FragColor = vec4(tone(c) + dith(), 1.);
    }`,
    draw({ gl, u, w, h, K, x, A, seed, place }) {
      const cam = orbitCam(w, h, place);
      if (!orbitTex && A.night && A.day) orbitTex = [tex(gl, 0, A.night), tex(gl, 1, A.day)];
      gl.uniform1i(u("uNight"), 0); gl.uniform1i(u("uDay"), 1); gl.uniform1f(u("uTex"), orbitTex ? 1 : 0);
      gl.uniform3f(u("uO"), ...cam.O); gl.uniform3f(u("uF"), ...cam.F); gl.uniform3f(u("uRt"), ...cam.Rt); gl.uniform3f(u("uUp"), ...cam.Up);
      gl.uniform3f(u("uSun"), ...cam.sun); gl.uniform1f(u("uFov"), cam.fov);
      gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(gl.canvas, 0, 0);
      x.save(); x.scale(K, K); const r = rng(11 + Math.round(seed * 100));
      // stars: only where the ray misses the planet
      x.globalCompositeOperation = "lighter";
      for (let i = 0; i < w * h / 1100; i++) {
        const sx = r() * w, sy = r() * h, m = Math.pow(r(), 3.2); if (cam.hits(cam.dir(sx, sy))) continue;
        const a = .12 + .85 * m, rad = .45 + 1.2 * m * m, tint = r();
        x.fillStyle = tint < .2 ? `rgba(255,214,180,${a})` : tint > .8 ? `rgba(190,210,255,${a})` : `rgba(240,242,255,${a})`;
        x.beginPath(); x.arc(sx, sy, rad, 0, 7); x.fill();
      }
      // the debris field: dead satellites and fragments still in sunlight high above the dark side
      for (let i = 0; i < w * h / 9000; i++) {
        const sx = r() * w, sy = r() * h * .62; if (cam.hits(cam.dir(sx, sy))) continue;
        const a = .25 + .6 * r(), gr = x.createRadialGradient(sx, sy, 0, sx, sy, 2.2);
        gr.addColorStop(0, `rgba(255,236,210,${a})`); gr.addColorStop(1, "rgba(255,236,210,0)"); x.fillStyle = gr; x.fillRect(sx - 2.2, sy - 2.2, 4.4, 4.4);
      }
      x.globalCompositeOperation = "source-over";
      // one derelict up close, its foil and panels catching the sun from the right
      const phone = w < 700, sx = w * (phone ? .72 : .52), sy = h * (phone ? .25 : .16), sc = (phone ? .42 : .72) * Math.min(1.25, Math.max(.8, w / 1440 * 1.1));
      satellite(x, sx, sy, sc, r);
      x.restore();
      return { x: w * .98, y: h * .5 };
    },
    init({ Q }) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // a few satellites crawling across, each a sunlit dot that flares now and then as it tumbles
      addEventListener("DOMContentLoaded", () => {
        const cv = document.createElement("canvas"); cv.className = "meteor"; cv.setAttribute("aria-hidden", "true");
        cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-3;pointer-events:none";
        (document.querySelector(".sun") || document.body).after(cv);
        let sats = [], k = 1, W = 0, H = 0, cam = null;
        const size = () => { k = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * k; cv.height = H * k; };
        const spawn = () => { const y = H * (.04 + .45 * Math.random()), dir = Math.random() < .5 ? 1 : -1;
          return { x: dir > 0 ? -10 : W + 10, y, vx: dir * (6 + 14 * Math.random()), vy: (Math.random() - .5) * 4, a: .45 + .5 * Math.random(), ph: Math.random() * 9, fl: 2 + 5 * Math.random() }; };
        size(); addEventListener("resize", size);
        for (let i = 0; i < 4; i++) { const s = spawn(); s.x = Math.random() * W; sats.push(s); }
        let t0 = performance.now();
        const fr = t => { const dt = Math.min(.1, (t - t0) / 1000); t0 = t; const x = cv.getContext("2d"); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
          if (!cam || cam.w !== W || cam.h !== H) { cam = orbitCam(W, H, (window.SKYPIC && SKYPIC.place && window.__orbitPlace) || { lat: 42, lon: 23 }); cam.w = W; cam.h = H; }
          sats.forEach((s, i) => { s.x += s.vx * dt; s.y += s.vy * dt; s.ph += dt;
            if (s.x < -20 || s.x > W + 20) sats[i] = spawn();
            if (cam.hits(cam.dir(s.x, s.y))) return;                         // behind the planet: hidden
            const fl = Math.pow(Math.max(0, Math.sin(s.ph * 6.2832 / s.fl)), 40) * 2.5, a = Math.min(1, s.a * (.55 + fl)), rad = 1.1 + fl * 1.6;
            const g = x.createRadialGradient(s.x, s.y, 0, s.x, s.y, rad * 2.5); g.addColorStop(0, `rgba(255,244,228,${a})`); g.addColorStop(.35, `rgba(255,236,210,${a * .45})`); g.addColorStop(1, "rgba(255,236,210,0)");
            x.fillStyle = g; x.fillRect(s.x - rad * 2.5, s.y - rad * 2.5, rad * 5, rad * 5); });
          requestAnimationFrame(fr); };
        requestAnimationFrame(fr);
      });
    }
  };

  // a derelict satellite seen from a little above, lit from the right: a foil-wrapped bus, two solar wings (one snapped
  // and drifting off), a dish, a boom. drawn in 2D in its own little 3D frame so the faces foreshorten properly
  function satellite(x, cx, cy, sc, r) {
    const yaw = -.5, pit = .35, rol = .18, cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), cr = Math.cos(rol), sr = Math.sin(rol);
    const P = ([X, Y, Z]) => { let a = X * cy_ + Z * sy_, z = -X * sy_ + Z * cy_, b = Y * cp - z * sp; z = Y * sp + z * cp;
      const u = a * cr - b * sr, v = a * sr + b * cr, f = 900 / (900 + z * sc); return [cx + u * sc * f, cy - v * sc * f, z]; };
    const L = [.75, .35, -.55], ll = Math.hypot(...L); L.forEach((v, i) => L[i] = v / ll);
    const shade = nrm => { let [X, Y, Z] = nrm; let a = X * cy_ + Z * sy_, z = -X * sy_ + Z * cy_, b = Y * cp - z * sp; z = Y * sp + z * cp;
      return { lit: Math.max(0, a * cr - b * sr) * L[0] + Math.max(-1, (a * sr + b * cr)) * L[1] * 0 + (a * L[0] + b * L[1] + z * L[2]), facing: z }; };
    const quad = (pts, fill) => { x.beginPath(); pts.forEach((q, i) => { const [u, v] = P(q); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); x.fillStyle = fill; x.fill(); };
    const rgb = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(",")})`;
    // solar wing: a frame of cells on a boom, the cells deep blue-black with a sheen where they face the sun
    const wing = (x0, x1, y0, y1, z, broken) => {
      const n = [0, 0, -1], s = shade(n), k = .25 + .75 * Math.max(0, s.lit);
      quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], rgb([120, 118, 112], .18 + k * .35));
      const cols = 6, rows = 3;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        if (broken && i === cols - 1 && j === 0) continue;
        const a0 = x0 + (x1 - x0) * (i + .06) / cols, a1 = x0 + (x1 - x0) * (i + .94) / cols, b0 = y0 + (y1 - y0) * (j + .08) / rows, b1 = y0 + (y1 - y0) * (j + .92) / rows;
        const sh = .8 + .5 * r() + .9 * Math.max(0, s.lit) * (i / cols);
        quad([[a0, b0, z - .2], [a1, b0, z - .2], [a1, b1, z - .2], [a0, b1, z - .2]], rgb([10, 13, 24], sh));
      }
      // the sun's streak across the cells
      const [p0u, p0v] = P([x0, (y0 + y1) / 2, z]), [p1u, p1v] = P([x1, (y0 + y1) / 2, z]);
      const g = x.createLinearGradient(p0u, p0v, p1u, p1v); g.addColorStop(0, "rgba(160,190,255,0)"); g.addColorStop(.7, "rgba(150,170,220,.12)"); g.addColorStop(1, "rgba(255,240,220,.05)");
      x.save(); x.globalCompositeOperation = "lighter"; quad([[x0, y0, z - .3], [x1, y0, z - .3], [x1, y1, z - .3], [x0, y1, z - .3]], g); x.restore();
    };
    // the far wing first (behind the bus), then the bus, then the near wing (snapped: a gap, then its last panel tumbling away)
    x.lineWidth = 1.2 * sc / .9; x.strokeStyle = "rgba(170,170,165,.9)";
    const line = (a, b) => { const [u0, v0] = P(a), [u1, v1] = P(b); x.beginPath(); x.moveTo(u0, v0); x.lineTo(u1, v1); x.stroke(); };
    line([-14, 0, 0], [-34, 0, 0]); wing(-34, -120, -20, 20, 0, false);
    // the bus: a box wrapped in gold foil, crinkled
    const B = [[-14, -16, -14], [14, 16, 14]];
    const faces = [
      { n: [0, 0, -1], q: [[-14, -16, -14], [14, -16, -14], [14, 16, -14], [-14, 16, -14]] },
      { n: [1, 0, 0], q: [[14, -16, -14], [14, -16, 14], [14, 16, 14], [14, 16, -14]] },
      { n: [0, 1, 0], q: [[-14, 16, -14], [14, 16, -14], [14, 16, 14], [-14, 16, 14]] },
      { n: [-1, 0, 0], q: [[-14, -16, -14], [-14, -16, 14], [-14, 16, 14], [-14, 16, -14]] },
      { n: [0, -1, 0], q: [[-14, -16, -14], [14, -16, -14], [14, -16, 14], [-14, -16, 14]] },
    ];
    faces.map(f => ({ ...f, s: shade(f.n) })).filter(f => f.s.facing < .05).sort((a, b) => b.s.facing - a.s.facing).forEach(f => {
      const k = .12 + .9 * Math.max(0, f.s.lit);
      quad(f.q, rgb([170, 122, 46], k));
      // crumpled foil: soft dark folds and a few hard bright glints where a crease faces the sun
      x.save(); x.beginPath(); f.q.forEach((q, i) => { const [u, v] = P(q); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); x.clip();
      const [a0, b0] = P(f.q[0]), [a1, b1] = P(f.q[2]);
      for (let i = 0; i < 26; i++) { const u = a0 + (a1 - a0) * r(), v = b0 + (b1 - b0) * r(), rr = (2 + 6 * r()) * sc;
        const g = x.createRadialGradient(u, v, 0, u, v, rr); const lit = r() < .35 * (.3 + k);
        g.addColorStop(0, lit ? `rgba(255,232,160,${.35 + .5 * r()})` : `rgba(40,22,4,${.25 + .3 * r()})`); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.fillRect(u - rr, v - rr, rr * 2, rr * 2); }
      x.restore();
    });
    // the dish on top, facing up and toward us; a thin antenna boom
    const [du, dv] = P([0, 24, -2]), dr = 11 * sc;
    x.strokeStyle = "rgba(190,188,180,.9)"; line([0, 16, 0], [0, 24, -2]);
    const dg = x.createRadialGradient(du + dr * .3, dv - dr * .1, 1, du, dv, dr); dg.addColorStop(0, "#f2efe6"); dg.addColorStop(.7, "#9a978e"); dg.addColorStop(1, "#4a4844");
    x.fillStyle = dg; x.beginPath(); x.ellipse(du, dv, dr, dr * .45, -.25, 0, 7); x.fill();
    x.strokeStyle = "rgba(200,198,190,.8)"; line([2, -16, 6], [10, -46, 18]);
    // the near wing: its root, a torn gap, and the last panel tumbling away on its own
    x.strokeStyle = "rgba(170,170,165,.9)"; line([14, 0, 0], [34, 0, 0]); wing(34, 95, -20, 20, 0, true);
    x.save(); const [tu, tv] = P([120, 14, -8]); x.translate(tu, tv); x.rotate(.7); x.fillStyle = "rgb(30,40,74)"; x.fillRect(-9 * sc, -12 * sc, 18 * sc, 24 * sc);
    x.strokeStyle = "rgba(240,236,220,.55)"; x.lineWidth = .8; x.strokeRect(-9 * sc, -12 * sc, 18 * sc, 24 * sc);
    x.globalCompositeOperation = "lighter"; x.fillStyle = "rgba(255,236,210,.35)"; x.fillRect(-9 * sc, -12 * sc, 18 * sc, 3 * sc); x.restore();
    // a few flakes of foil drifting off it
    for (let i = 0; i < 7; i++) { const [u, v] = P([20 + 90 * r(), -30 + 60 * r(), -20 * r()]); x.fillStyle = `rgba(230,190,110,${.4 + .5 * r()})`; x.fillRect(u, v, 1.2 + r() * 1.6, 1 + r()); }
  }

  /* ---------- 4. strata: a cut through the ground, seen straight on, lit from the upper left ----------
     from the top: the crust of 2133, dark topsoil with roots, the Anthropocene (rubble fill: concrete, brick, rebar,
     plastic, bottle caps, a can, a bone), a thin ash line, Holocene clays laid down year on year, a river gravel,
     cross-bedded sand, and bedrock. a survey scale down the right edge */
  const LAY = phone => phone ? [0, .035, .085, .4, .412, .6, .7, .83, 1.01] : [0, .03, .08, .36, .372, .58, .68, .82, 1.01];
  S.strata = {
    fs: `
    uniform float uB[9];
    float bnd(int i, float x){
      float b = 0.;
      for (int k = 0; k < 9; k++) if (k == i) b = uB[k];
      float H = uR.y, W = uR.x;
      float amp = i == 1 ? .008 : i == 2 ? .02 : i == 3 ? .016 : i == 4 ? .016 : i >= 5 ? .03 : 0.;
      float dip = i >= 5 ? .03 * (x / W - .5) : 0.;
      return (b + dip) * H + amp * H * (fbm3(vec2(x / W * (3. + float(i)), float(i) * 7.1 + uSeed)) * 2. - 1.) * 1.6;
    }
    // voronoi: F1 distance, the edge distance (F2 − F1, for angular chunks) and the nearest cell's id
    vec4 vor(vec2 q){
      vec2 i = floor(q), f = fract(q); float m1 = 9., m2 = 9.; vec2 id = vec2(0.);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(hash(i + g), hash(i + g + 5.3)) * .9 + .05;
        vec2 r = g + o - f; float d = length(r); if (d < m1) { m2 = m1; m1 = d; id = i + g; } else if (d < m2) m2 = d; }
      return vec4(m1, m2 - m1, id);
    }
    float layer(vec2 p){ float L = 0.; for (int i = 1; i < 9; i++) if (p.y > bnd(i, p.x)) L = float(i); return L; }
    // the face at a point: colour and height. everything muted, smeared by the spade, as a real cut looks
    vec4 face(vec2 p, float L){
      float n = fbm(p * .06), g = noise(p * 1.1), m = fbm3(p * .012), hgt = n * 1.6 + g * .5; vec3 c;
      // the spade's scrape: faint horizontal streaks over everything
      float scr = noise(vec2(p.x * .01, p.y * .7)) * .6 + noise(vec2(p.x * .03, p.y * 1.9)) * .4;
      if (L < .5) {                     // the crust of 2133: compacted, pale, cemented
        c = vec3(.40, .36, .31) * (.82 + .3 * n); hgt += smoothstep(.62, .8, noise(p * vec2(.05, .2))) * 1.5;
      } else if (L < 1.5) {             // topsoil: dark, crumbly, organic
        vec4 v = vor(p * .25); c = vec3(.14, .10, .075) * (.75 + .5 * n); hgt += smoothstep(0., .25, v.y) * 1.5;
      } else if (L < 2.5) {             // the Anthropocene: made ground. angular concrete and brick, sparse, in a dark sooty matrix
        vec3 mat = vec3(.19, .165, .14) * (.75 + .5 * n) * (.9 + .2 * m);
        vec4 v = vor(p * vec2(.045, .055)); float k = hash(v.zw), pick = hash(v.zw + 9.), sz = .5 + .5 * hash(v.zw + 4.);
        float chunk = smoothstep(.03, .2, v.y * (1.2 - .5 * sz)) * step(pick, .34) * smoothstep(.7, .4, v.x + .25 * (n - .5));
        vec3 cl = k < .55 ? vec3(.47, .46, .43) * (.82 + .3 * hash(v.zw + 1.)) : k < .8 ? vec3(.42, .24, .17) * (.8 + .35 * hash(v.zw + 2.)) : vec3(.24, .23, .22);
        cl *= .85 + .3 * g; cl = mix(cl, mat, .25 * smoothstep(.4, .9, n));       // soil smeared over the chunks
        c = mix(mat, cl, chunk); hgt += chunk * (1.4 + 1.6 * smoothstep(0., .35, v.y));
        vec4 v2 = vor(p * .35); float grit = smoothstep(.06, .12, v2.y) * step(hash(v2.zw), .3) * (1. - chunk);
        c = mix(c, vec3(.34, .31, .27) * (.8 + .4 * hash(v2.zw)), grit * .7); hgt += grit * .7;
      } else if (L < 3.5) {             // ash: a thin black line, the fires
        c = vec3(.07, .065, .06) * (.8 + .5 * n);
      } else if (L < 4.5) {             // Holocene clays: faint laminations, grey and tan, iron-stained mottles and old root channels
        float w = p.y + fbm3(p * vec2(.006, .03)) * 22.;
        float lam = smoothstep(.2, .8, noise(vec2(p.x * .004, w * .35))) * .6 + .4 * noise(vec2(p.x * .01, w * 1.3));
        c = mix(vec3(.40, .35, .29), vec3(.33, .31, .28), lam) * (.88 + .2 * n);
        float mot = smoothstep(.6, .85, fbm(p * .03 + 7.)); c = mix(c, vec3(.5, .34, .2), mot * .35);
        float rc = smoothstep(.97, 1., noise(vec2(p.x * .12, p.y * .012))); c = mix(c, vec3(.5, .4, .3), rc * .5);
        hgt = n * 1.1 + lam * .5;
      } else if (L < 5.5) {             // river gravel: rounded pebbles packed in sand
        vec4 v = vor(p * .085); float sz = smoothstep(.5, .28, v.x), k = hash(v.zw);
        vec3 peb = mix(mix(vec3(.47, .44, .4), vec3(.31, .3, .3), k), vec3(.5, .4, .3), step(.78, k)) * (.85 + .3 * n);
        c = mix(vec3(.42, .36, .27) * (.85 + .3 * g), peb, sz); hgt += sz * 3.6 * sqrt(max(0., 1. - v.x * v.x * 3.6));
      } else if (L < 6.5) {             // sand: cross-bedded, but only faintly
        float set = floor((p.y + fbm3(p * .008) * 40.) / 60.), dir = hash(vec2(set, 3.)) < .5 ? -1. : 1.;
        float lam = noise(vec2((p.y + p.x * .3 * dir) * .45, set * 3.)) ;
        c = mix(vec3(.55, .45, .32), vec3(.48, .39, .27), lam) * (.9 + .16 * g) * (.92 + .15 * m); hgt = g * .8 + lam * .3;
      } else {                          // bedrock: weathered limestone, beds and the odd joint
        float bed = fract((p.y + fbm3(p * .01) * 30.) / 70.);
        float jt = smoothstep(.012, .0, .5 - abs(fract(p.x / 210. + hash(vec2(floor((p.y + fbm3(p * .01) * 30.) / 70.), 2.)) + fbm3(p * .02) * .08) - .5));
        c = vec3(.50, .47, .41) * (.8 + .35 * n) * (1. - .35 * smoothstep(.05, .0, bed)) * (1. - .6 * jt);
        hgt = n * 2.2 - 1.2 * smoothstep(.06, .0, bed);
      }
      c *= .93 + .12 * scr;
      return vec4(c, hgt);
    }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y;
      float L = layer(p + vec2(0., (noise(p * .12) - .5) * 3.));
      vec4 f0 = face(p, L), fx = face(p + vec2(1.2, 0.), L), fy = face(p + vec2(0., 1.2), L);
      vec3 nrm = normalize(vec3(f0.a - fx.a, f0.a - fy.a, 2.6));
      vec3 Ld = normalize(vec3(-.55, -.6, .58));                  // light from the upper left (y down on screen)
      float dif = max(dot(nrm, Ld), 0.), amb = .5;
      vec3 c = f0.rgb * (amb + dif * .75);
      // boundaries: a darker seam where layers meet; the cut face damper and darker toward the bottom
      float seam = 1e3; for (int i = 1; i < 9; i++) seam = min(seam, abs(p.y - bnd(i, p.x)));
      c *= .9 + .1 * smoothstep(0., 2.5, seam);
      c *= 1. - .25 * smoothstep(.55, 1., p.y / H);
      c *= .92 + .16 * smoothstep(0., .5, fbm3(p * .004 + 2.));
      // light falling off toward the edges, like a lamp on a trench wall
      vec2 q = p / uR - vec2(.42, .3); c *= 1. - .35 * dot(q, q);
      gl_FragColor = vec4(tone(c * 1.15) + dith(), 1.);
    }`,
    draw({ gl, u, w, h, K, x, seed }) {
      const phone = w < 700, B = LAY(phone);
      gl.uniform1fv(u("uB"), new Float32Array(B));
      gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(gl.canvas, 0, 0);
      x.save(); x.scale(K, K); const r = rng(5 + Math.round(seed * 100));
      // roots from the topsoil down into the fill, thinning and fading
      x.lineCap = "round";
      for (let i = 0; i < w / 18; i++) {
        let px = r() * w, py = h * (B[1] + .01), wd = .6 + 1.6 * r(), an = Math.PI / 2 + (r() - .5) * .8; const len = h * (.05 + .22 * Math.pow(r(), 1.5));
        x.beginPath(); x.moveTo(px, py); let l = 0;
        while (l < len) { an += (r() - .5) * .5; an = Math.PI / 2 + (an - Math.PI / 2) * .9; const st = 4 + 4 * r(); px += Math.cos(an) * st; py += Math.sin(an) * st; l += st; x.lineTo(px, py); }
        x.strokeStyle = `rgba(74,54,36,${.5 + .3 * r()})`; x.lineWidth = wd; x.stroke();
        x.strokeStyle = "rgba(160,130,95,.18)"; x.lineWidth = wd * .4; x.stroke();
      }
      // what we left in the fill
      const y0 = h * B[2], y1 = h * B[3];
      for (let i = 0; i < (phone ? 9 : 16); i++) junk(x, r() * w, y0 + (y1 - y0) * (.1 + .8 * r()), r, phone ? .8 : 1);
      // the survey scale down the right edge: depth ticks and the names of the layers
      const font = (px, wgt) => `${wgt || 500} ${px}px "Chakra Petch", ui-monospace, monospace`;
      const X = w - (phone ? 10 : 22);
      x.strokeStyle = "rgba(240,230,215,.35)"; x.fillStyle = "rgba(240,230,215,.55)"; x.lineWidth = 1;
      x.beginPath(); x.moveTo(X, h * .02); x.lineTo(X, h); x.stroke();
      for (let m = 0; m <= 12; m++) { const yy = h * .02 + (h * .98) * m / 12; x.beginPath(); x.moveTo(X, yy); x.lineTo(X - (m % 2 ? 4 : 8), yy); x.stroke();
        }
      const names = [["2133", 0], ["TOPSOIL", 1], ["ANTHROPOCENE · 1950–2133", 2], ["ASH", 3], ["HOLOCENE · 11 700 YRS", 4], ["PLEISTOCENE GRAVEL", 5], ["SAND", 6], ["BEDROCK", 7]];
      x.font = font(phone ? 8 : 9.5, 600); x.textAlign = "right"; x.fillStyle = "rgba(245,236,222,.62)";
      // names run down beside the scale (vertical), so they stay clear of the page's panels
      names.forEach(([t, i]) => { const y0 = h * B[i] + 6, room = h * ((B[i + 1] || 1) - B[i]) - 10; if (i === 3 || y0 > h - 20) return;
        const label = phone ? t.split(" ·")[0] : t; if (x.measureText(label).width > room) return;
        x.save(); x.translate(X - (phone ? 6 : 10), y0); x.rotate(Math.PI / 2); x.textAlign = "left"; x.fillText(label, 0, 0); x.restore(); });
      x.restore();
      return { x: w * .1, y: -h * .2 };
    },
    init({ emit }) { if (document.fonts) document.fonts.ready.then(() => setTimeout(emit, 50)); }
  };

  // one piece of junk in the fill, partly buried: rebar, plastic, a cap, a can, a bone, a cable, a phone, a bottle neck
  function junk(x, cx, cy, r, k) {
    const t = Math.floor(r() * 8), an = (r() - .5) * 2.2;
    x.save(); x.translate(cx, cy); x.rotate(an); x.scale(k, k);
    x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 3; x.shadowOffsetX = 1.5; x.shadowOffsetY = 2;
    const lin = (c0, c1, y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };
    if (t === 0) {        // rebar, rusted, ribbed, bent
      const L = 40 + 70 * r(), bend = (r() - .5) * .9;
      x.strokeStyle = lin("#a0603a", "#4a2a18", -3, 3); x.lineWidth = 5; x.lineCap = "round";
      x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, L * bend * .3, L / 2, 0); x.stroke(); x.shadowColor = "transparent";
      x.strokeStyle = "rgba(40,20,10,.6)"; x.lineWidth = 1; for (let i = -L / 2 + 3; i < L / 2; i += 4) { const yy = (1 - Math.pow(2 * i / L, 2)) * L * bend * .15; x.beginPath(); x.moveTo(i, yy - 2.5); x.lineTo(i + 1.5, yy + 2.5); x.stroke(); }
      x.fillStyle = "rgba(190,110,60,.5)"; for (let i = 0; i < 6; i++) x.fillRect(-L / 2 + L * r(), -1.5 + r() * 3, 2, 1.5);
    } else if (t === 1) { // a shard of plastic, sun-bleached colour
      const col = [["#5a7c98", "#2c3e4e"], ["#a2544a", "#5a2c24"], ["#c9c4b4", "#7d796c"], ["#5e8468", "#334a39"], ["#b89a52", "#6a5628"]][Math.floor(r() * 5)];
      x.fillStyle = lin(col[0], col[1], -8, 8); x.beginPath(); const n = 5 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) { const a = i / n * 6.28, rr = 6 + 9 * r(); i ? x.lineTo(Math.cos(a) * rr * 1.5, Math.sin(a) * rr * .6) : x.moveTo(Math.cos(a) * rr * 1.5, Math.sin(a) * rr * .6); }
      x.closePath(); x.fill(); x.shadowColor = "transparent"; x.strokeStyle = "rgba(255,255,255,.25)"; x.lineWidth = .7; x.stroke();
    } else if (t === 2) { // bottle cap, crimped, seen edge-on
      x.fillStyle = lin("#d8d2c0", "#7c766a", -4, 4); x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(-8 + i * .8, -4 + (i % 2) * 1.2); x.lineTo(8, 4); x.lineTo(-8, 4); x.closePath(); x.fill();
      x.shadowColor = "transparent"; x.fillStyle = "rgba(170,40,30,.8)"; x.fillRect(-7, -1, 14, 2.5);
    } else if (t === 3) { // a crushed can
      x.fillStyle = lin("#d9d6cf", "#6e6b66", -7, 7); x.beginPath(); x.moveTo(-14, -6); x.lineTo(-4, -8); x.lineTo(3, -3); x.lineTo(12, -6); x.lineTo(14, 5); x.lineTo(2, 7); x.lineTo(-6, 3); x.lineTo(-14, 6); x.closePath(); x.fill();
      x.shadowColor = "transparent"; x.fillStyle = "rgba(180,30,40,.75)"; x.beginPath(); x.moveTo(-12, -2); x.lineTo(-3, -4); x.lineTo(3, 0); x.lineTo(11, -2); x.lineTo(12, 2); x.lineTo(2, 4); x.lineTo(-5, 1); x.lineTo(-12, 3); x.fill();
      x.strokeStyle = "rgba(255,255,255,.4)"; x.lineWidth = .8; x.beginPath(); x.moveTo(-4, -8); x.lineTo(3, -3); x.stroke();
    } else if (t === 4) { // a bone: a chicken's, the Anthropocene's own fossil
      x.fillStyle = lin("#efe6cf", "#9c917a", -3, 3); x.beginPath(); x.moveTo(-14, -1.6); x.lineTo(14, -1.4); x.arc(15, -2.5, 2.6, Math.PI * .8, Math.PI * 2.3); x.arc(15, 2.3, 2.4, -Math.PI * .3, Math.PI * 1.1);
      x.lineTo(-14, 1.6); x.arc(-15, 2.4, 2.6, -Math.PI * .1, Math.PI * 1.3); x.arc(-15, -2.4, 2.4, Math.PI * .7, Math.PI * 2.1); x.closePath(); x.fill();
    } else if (t === 5) { // a cable, insulation split, copper showing
      const L = 50 + 60 * r(); x.lineCap = "round"; x.strokeStyle = "#1c1c1e"; x.lineWidth = 3.5;
      x.beginPath(); x.moveTo(-L / 2, 0); x.bezierCurveTo(-L / 6, -14 * r(), L / 6, 14 * r(), L / 2, (r() - .5) * 10); x.stroke(); x.shadowColor = "transparent";
      x.strokeStyle = "#c8783a"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(L / 2 - 1, 0); x.lineTo(L / 2 + 6, 2); x.moveTo(L / 2 - 1, 0); x.lineTo(L / 2 + 5, -2); x.stroke();
      x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = .8; x.beginPath(); x.moveTo(-L / 2, -1); x.bezierCurveTo(-L / 6, -14 * r() - 1, L / 6, 14 * r() - 1, L / 2, -1); x.stroke();
    } else if (t === 6) { // a phone, screen cracked
      x.fillStyle = "#111214"; x.beginPath(); x.roundRect ? x.roundRect(-8, -15, 16, 30, 3) : x.rect(-8, -15, 16, 30); x.fill(); x.shadowColor = "transparent";
      x.fillStyle = lin("#2a3340", "#0c0f14", -14, 14); x.fillRect(-7, -13, 14, 26);
      x.strokeStyle = "rgba(220,230,240,.45)"; x.lineWidth = .6; x.beginPath(); x.moveTo(-3, -4); x.lineTo(-7, -9); x.moveTo(-3, -4); x.lineTo(6, -11); x.moveTo(-3, -4); x.lineTo(2, 12); x.moveTo(-3, -4); x.lineTo(-7, 6); x.stroke();
    } else {              // the neck of a brown bottle, broken off
      x.fillStyle = lin("rgba(120,60,20,.9)", "rgba(50,22,8,.95)", -6, 6); x.beginPath(); x.moveTo(-14, -6); x.lineTo(2, -5); x.lineTo(6, -3); x.lineTo(16, -3); x.lineTo(16, 3); x.lineTo(6, 3); x.lineTo(2, 5); x.lineTo(-12, 7); x.lineTo(-10, 1); x.lineTo(-15, -1); x.closePath(); x.fill();
      x.shadowColor = "transparent"; x.strokeStyle = "rgba(255,210,160,.5)"; x.lineWidth = .9; x.beginPath(); x.moveTo(-10, -4); x.lineTo(14, -2); x.stroke();
    }
    x.restore();
    // half-buried: crumbs of the fill over its edges
    x.save(); x.fillStyle = "rgba(38,32,26,.85)";
    for (let i = 0; i < 10; i++) { const a = r() * 6.28, d = 6 + 10 * r(); x.beginPath(); x.arc(cx + Math.cos(a) * d * 1.4 * k, cy + Math.sin(a) * d * .6 * k, (1 + 2.4 * r()) * k, 0, 7); x.fill(); }
    x.restore();
  }

  /* ---------- 6. greenhouse: lying on the floor of a Victorian palm house, looking straight up into its dome ----------
     the dome's iron ribs run out from a lantern off to the upper right, rings and glazing bars between them; the panes
     are grimy, cracked, green with algae, some gone (clean sky through the hole); 2133's dust sky above; vines up the
     ribs and palm fronds over the edges of the frame, all lit from behind */
  S.greenhouse = {
    fs: `
    uniform vec3 uO, uF, uRt, uUp, uSunD; uniform float uFov;
    const float RV = 15., AX = 11., PI = 3.1415927;
    // the sky beyond the glass: 2133's dust, the sun a pale disc in it
    vec3 skyAt(vec3 d){
      float e = clamp(d.y, -.2, 1.);
      vec3 c = mix(vec3(.95, .55, .3), vec3(1.05, .82, .58), smoothstep(-.1, .7, e));
      float s = max(dot(d, uSunD), 0.);
      return c + vec3(1., .85, .6) * (pow(s, 8.) * .35 + pow(s, 400.) * 1.2);
    }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y;
      float tf = tan(uFov * .5);
      vec2 s = vec2(p.x - W * .5, H * .5 - p.y) / (H * .5) * tf;
      vec3 d = normalize(uF + uRt * s.x + uUp * s.y), o = uO;
      float pxw = 2. * tf / H;                      // world size of one pixel per metre of distance
      // the house: glass walls at x = ±RV up to AX, a half-cylinder vault above (axis along z), the floor at 0
      float t = 1e9, u = 0.; float onWall = 0.;
      float tw = d.x > 0. ? (RV - o.x) / d.x : d.x < 0. ? (-RV - o.x) / d.x : 1e9;
      vec3 hw = o + d * tw;
      if (tw > 0. && hw.y < AX && hw.y > 0.) { t = tw; onWall = 1.; u = hw.y; }
      else {
        // vault: (x)^2 + (y-AX)^2 = RV^2 from inside
        vec2 oc = vec2(o.x, o.y - AX), dc = vec2(d.x, d.y); float a = dot(dc, dc), b = dot(oc, dc), c = dot(oc, oc) - RV * RV;
        float tv = (-b + sqrt(max(b * b - a * c, 0.))) / a; vec3 hv = o + d * tv;
        if (hv.y >= AX) { t = tv; u = AX + RV * atan(abs(hv.x), hv.y - AX) * -1. + RV * PI * .5; }   // arc length from the eaves
      }
      vec3 c;
      if (t < 1e8) {
        vec3 hp = o + d * t; float fp = t * pxw;      // this pixel's footprint on the glass, metres
        float z = hp.z;
        // what's behind each pane: the sky, or a pane gone, or grime and algae on it
        vec2 cell = vec2(floor(z / .62), floor((u + (hp.x < 0. ? 100. : 0.)) / 2.2));
        float h0 = hash(cell + uSeed), h1 = hash(cell + 3.7), h2 = hash(cell + 8.9);
        vec3 sk = skyAt(d);
        float grime = (.1 + .08 * h1) * (.5 + 1. * fbm(hp.zy * .18 + 2.));
        vec3 gl = sk * (1. - grime) * (.985 + .03 * h0);
        gl = mix(gl, gl * vec3(.6, .8, .5), smoothstep(.6, .9, fbm(hp.zy * .25 + 3.)) * .5);
        gl = mix(gl, sk * 1.05, step(.94, h0));
        // the iron: arched ribs every 6 m (deep), glazing bars every .62 m along, purlins every .9 m round; antialiased
        // by the pixel's footprint so they thin out into the distance instead of shimmering
        float rib = abs(fract(z / 6.) - .5) * 6., wr = .16;
        float bar = abs(fract(z / .62) - .5) * .62, wb = .025;
        float pur = abs(fract(u / 2.2) - .5) * 2.2, wp = .03;
        float aa = fp * 1.2;
        float ir = smoothstep(wr + aa, wr, 3. - rib) , ib = smoothstep(wb + aa, wb, .31 - bar) * min(1., wb * 2. / max(aa, wb * 2.)) , ip = smoothstep(wp + aa, wp, 1.1 - pur) * min(1., wp * 2. / max(aa, wp * 2.));
        float iron = max(ir, max(ib * .55, ip * .5));
        vec3 ic = vec3(.13, .15, .13) * (.8 + .4 * fbm(hp.zy * 2.));
        c = mix(gl, ic, iron);
        // the eaves: a heavier beam where the wall meets the vault, and a low brick plinth
        c = mix(c, ic, smoothstep(.12 + aa, .12, abs(u - AX)) * (1. - onWall * 0.));
        if (onWall > .5 && u < 1.1) c = vec3(.32, .2, .14) * (.75 + .4 * fbm(hp.zy * 3.));
        // the warm wet air between: things go misty with distance
        c = mix(c, vec3(.86, .64, .44), 1. - exp(-t * .012));
      } else c = vec3(.86, .64, .44);
      // the floor (below the walls) never shows: the palms stand in front of it
      c *= .9 + .1 * smoothstep(1.2, 0., abs(s.x));
      gl_FragColor = vec4(tone(c * 1.05) + dith(), 1.);
    }`,
    draw({ gl, u, w, h, K, x, seed }) {
      const phone = w < 700, pitch = (phone ? 38 : 30) * Math.PI / 180, yaw = (phone ? -8 : -14) * Math.PI / 180, fov = (phone ? 82 : 70) * Math.PI / 180;
      const F = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
      const Rt = [Math.cos(yaw), 0, -Math.sin(yaw)], Up = [F[1] * Rt[2] - F[2] * Rt[1], F[2] * Rt[0] - F[0] * Rt[2], F[0] * Rt[1] - F[1] * Rt[0]];
      const sd = (() => { const e = 48 * Math.PI / 180, a = yaw + .35; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; })();
      gl.uniform3f(u("uO"), 4, 1.7, 0); gl.uniform3f(u("uF"), ...F); gl.uniform3f(u("uRt"), ...Rt); gl.uniform3f(u("uUp"), ...Up);
      gl.uniform1f(u("uFov"), fov); gl.uniform3f(u("uSunD"), ...sd);
      gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(gl.canvas, 0, 0);
      x.save(); x.scale(K, K); const r = rng(9 + Math.round(seed * 100));
      // what took the house back: vines hanging off the arches, and a bank of big leaves along the bottom, dark against the light
      const leaf = (cx, cy, an, L, Wd, tone) => { x.save(); x.translate(cx, cy); x.rotate(an);
        const g = x.createLinearGradient(0, -Wd, 0, Wd); g.addColorStop(0, `rgba(${34 + tone * 40 | 0},${48 + tone * 50 | 0},${22 + tone * 14 | 0},.97)`); g.addColorStop(.5, `rgba(${50 + tone * 60 | 0},${70 + tone * 64 | 0},${28 + tone * 18 | 0},.97)`); g.addColorStop(1, `rgba(${26 + tone * 30 | 0},${38 + tone * 40 | 0},${18 + tone * 10 | 0},.97)`);
        x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * .25, -Wd, L * .75, -Wd * .9, L, 0); x.bezierCurveTo(L * .75, Wd * .9, L * .25, Wd, 0, 0); x.fill();
        x.strokeStyle = `rgba(${140 + tone * 60 | 0},${160 + tone * 50 | 0},80,.22)`; x.lineWidth = .9; x.beginPath(); x.moveTo(0, 0); x.lineTo(L * .96, 0);
        for (let i = 1; i < 6; i++) { const t = i / 6.5; x.moveTo(L * t, 0); x.quadraticCurveTo(L * (t + .06), -Wd * .45, L * (t + .14), -Wd * .7 * (1 - t * .5)); x.moveTo(L * t, 0); x.quadraticCurveTo(L * (t + .06), Wd * .45, L * (t + .14), Wd * .7 * (1 - t * .5)); }
        x.stroke(); x.restore(); };
      // the bank: banana and elephant-ear leaves, overlapping, darkest at the bottom
      const bankY = h * (phone ? .86 : .8);
      for (let i = 0; i < (phone ? 26 : 46); i++) {
        const cx = r() * w * 1.1 - w * .05, cy = bankY + (h - bankY) * (.2 + .9 * r()) + 20, L = (phone ? 70 : 110) * (.6 + .8 * r()), an = -Math.PI / 2 + (r() - .5) * 2.2;
        leaf(cx, cy, an, L, L * (.22 + .2 * r()), r() * .7 * (1 - (cy - bankY) / (h - bankY + 40)));
      }
      // vines down from the vault: a stem in a slow curve, leaves turned toward the light
      for (let k = 0; k < (phone ? 4 : 7); k++) {
        let px = w * (.05 + .9 * r()), py = -10; const len = h * (.15 + .35 * r()), dx = (r() - .5) * .5;
        x.strokeStyle = "rgba(30,36,20,.9)"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py);
        const pts = []; for (let l = 0; l < len; l += 6) { px += dx * 6 + Math.sin(l * .03 + k) * 1.5; py += 6; x.lineTo(px, py); pts.push([px, py]); }
        x.stroke();
        pts.forEach(([a, b], i) => { if (i % 3 === 0 && r() < .9) { const sz = (phone ? 12 : 16) * (.6 + .7 * r()); leaf(a, b, Math.PI / 2 + (i % 2 ? .9 : -.9) + (r() - .5) * .5, sz, sz * .45, .4 + .5 * r()); } });
      }
      x.restore();
      return { x: w * .6, y: h * .1 };
    }
  };
  // a heart-shaped leaf seen from below against the light: bright where it's thin, darker at the veins' shoulders and the rim
  function leafHeart(x, px, py, an, sz, r) {
    x.save(); x.translate(px, py); x.rotate(an);
    const g = x.createRadialGradient(sz * .45, 0, sz * .05, sz * .5, 0, sz * .7);
    g.addColorStop(0, `rgba(${150 + 40 * r() | 0},${170 + 30 * r() | 0},60,.95)`); g.addColorStop(.75, "rgba(70,100,30,.95)"); g.addColorStop(1, "rgba(30,48,16,.95)");
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(sz * .2, -sz * .55, sz * .9, -sz * .45, sz, 0); x.bezierCurveTo(sz * .9, sz * .45, sz * .2, sz * .55, 0, 0); x.fill();
    x.strokeStyle = "rgba(210,220,120,.35)"; x.lineWidth = .8; x.beginPath(); x.moveTo(0, 0); x.lineTo(sz * .95, 0);
    for (let i = 1; i < 4; i++) { const t = i / 4; x.moveTo(sz * t, 0); x.lineTo(sz * (t + .15), -sz * .25 * (1 - t * .6)); x.moveTo(sz * t, 0); x.lineTo(sz * (t + .15), sz * .25 * (1 - t * .6)); }
    x.stroke(); x.restore();
  }
  // a palm frond: a curved rachis with long leaflets both sides, drooping, translucent where single, dark where they overlap
  function frond(x, bx, by, an, L, r) {
    const n = 34, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = an + t * .55 * Math.sin(an * 3) + t * t * .5; const d = L * t;
      pts.push([bx + Math.cos(a) * d, by + Math.sin(a) * d, a]); }
    x.lineCap = "round";
    for (let i = 2; i < n; i++) {
      const [qx, qy, a] = pts[i], t = i / n, ll = L * (.42 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + .08) * (.85 + .3 * r());
      for (const sd of [-1, 1]) {
        const la = a + sd * (1.05 - .35 * t) + (r() - .5) * .15, droop = sd * .35;
        const ex = qx + Math.cos(la) * ll, ey = qy + Math.sin(la) * ll, mx = qx + Math.cos(la + droop * .4) * ll * .55, my = qy + Math.sin(la + droop * .4) * ll * .55;
        const wd = ll * .085;
        const g = x.createLinearGradient(qx, qy, ex, ey); g.addColorStop(0, "rgba(26,36,14,.96)"); g.addColorStop(.55, `rgba(${70 + 40 * r() | 0},${96 + 34 * r() | 0},30,.92)`); g.addColorStop(1, "rgba(40,58,20,.9)");
        x.fillStyle = g; x.beginPath(); x.moveTo(qx, qy);
        x.quadraticCurveTo(mx + Math.cos(la + Math.PI / 2) * wd, my + Math.sin(la + Math.PI / 2) * wd, ex, ey);
        x.quadraticCurveTo(mx - Math.cos(la + Math.PI / 2) * wd, my - Math.sin(la + Math.PI / 2) * wd, qx, qy); x.fill();
        x.strokeStyle = "rgba(200,210,110,.28)"; x.lineWidth = .8; x.beginPath(); x.moveTo(qx, qy); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
        if (r() < .25) { x.fillStyle = "rgba(120,80,30,.5)"; x.beginPath(); x.arc(ex - Math.cos(la) * ll * .1, ey - Math.sin(la) * ll * .1, wd * .8, 0, 7); x.fill(); }   // a dead tip
      }
    }
    x.strokeStyle = "rgba(30,40,16,.95)"; x.lineWidth = Math.max(2, L * .012); x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke();
  }
})();
