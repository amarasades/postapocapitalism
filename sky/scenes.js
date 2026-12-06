/* SKYSCENES (owner, Dec 6: "I don't want just skies"): backgrounds that aren't skies, painted once into the same full-screen
   picture as the skies (sky/sky.js), so both glass paths bend the same pixels. each scene gives sky.js:
     fs      the fragment shader body (sky.js puts its HEAD in front: uR css size, uK pixel ratio, uSeed, hash/noise/fbm,
             tone(), px() = css pixel from the top left, dith())
     draw()  sets its uniforms, draws, then paints anything 2D on top; returns the light's screen spot (for the scratches)
     assets  images it needs (loaded as ImageBitmaps, then the picture is painted again)
   ?sky=deep | orbit | greenhouse */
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
      // what was left in the road: cars and a bus or two, silted over, some on their sides
      float carT = 1e9; vec3 carN = vec3(0.);
      for (int i = 0; i < 18; i++) {
        float fi = float(i), zc = floor(o.z / 22.) * 22. + 20. + fi * 22., hc = hash(vec2(fi + floor(o.z / 22.), 4.4 + uSeed));
        if (hc < .25) continue;
        float xc = (hash(vec2(fi, 9.1 + floor(o.z / 22.))) - .5) * 60., bus = step(.9, hc), side = step(.8, hc) * (1. - bus);
        vec3 sz = bus > .5 ? vec3(2.6, 3.2, 12.) : vec3(1.9, 1.5, 4.6); if (side > .5) sz = vec3(1.5, 1.9, 4.6);
        if (hash(vec2(fi, 2.2)) > .6) sz = sz.zyx;                                       // turned across the road
        vec3 nn; float tc = box(o, d, vec3(xc, -.3, zc) - vec3(sz.x, 0., sz.z) * .5, vec3(xc, -.3, zc) + vec3(sz.x * .5, sz.y, sz.z * .5), nn);
        if (tc > 0. && tc < carT) { carT = tc; carN = nn; }
      }
      if (carT < 1e8 && (tHit < 0. || carT < tHit)) { tHit = carT; nH = carN; part = 4.; }
      // the floor of the boulevard: silt over the old road
      float tF = d.y < 0. ? -o.y / d.y : 1e9;
      if (tF < 1e8 && (tHit < 0. || tF < tHit) && part < 3.5) { tHit = tF; nH = vec3(0., 1., 0.); part = 3.; }
      vec3 med = medium(d), c;
      float tS = d.y > 0. ? (SURF - o.y) / d.y : 1e9;
      float sig = .0062 * (1. - .55 * smoothstep(.05, .95, d.y));       // the murk is thickest sideways; the light comes from above
      float depthTop = 1.;
      if (tHit > 0. && (o.y + d.y * tHit) < SURF) {
        vec3 hp = o + d * tHit, n = nH; float y = hp.y;
        vec3 alb;
        if (part > 3.5) {
          // a car under silt: dark body, silt lying on whatever faces up, a few windows
          alb = mix(vec3(.12, .13, .12), vec3(.26, .26, .2), smoothstep(.3, .9, n.y + fbm3(hp.xz * .8) * .4));
        } else if (part > 2.5) {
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
          float brk = step(.55, h1(cH + 61.)) * smoothstep(topH - 45., topH - 5., y);       // the top floors of some towers broken open
          float gone = step(.84 - .62 * brk, hash(gi + cH * 3.1));                       // panes gone: black holes into the floors
          vec3 wall = sty == 2. ? vec3(.36, .34, .3) : mix(vec3(.32, .33, .31), vec3(.24, .27, .29), h1(cH + 7.)) * (.8 + .4 * hash(cH + 1.3));
          vec3 glass = mix(vec3(.10, .22, .24), vec3(.02, .04, .05), gone) * (.8 + .4 * hash(gi + 4.));
          alb = mix(wall, glass, win);
          if (sty == 0.) { alb = mix(alb, wall * 1.35, step(g.y, .07)); alb = mix(alb, alb * .45, step(.07, g.y) * step(g.y, .14) * (1. - win)); }   // floor ledges and their shadows
          alb *= 1. - .6 * brk * step(.5, hash(gi + 7.7 + cH));                         // floors open to the water, dark inside
          if (part > 1.5) alb = vec3(.25, .26, .25);
          // what grows on it: weed and silt thick low down, thinning up; streaks hanging off the ledges
          float gr = fbm(vec2(u, y) * .06 + cH) * 1.3 - smoothstep(5., 140., y) * .85 + .25;
          float streak = smoothstep(.5, .85, fbm(vec2(u * .45, y * .015) + cH * 2.));
          alb = mix(alb, vec3(.11, .15, .07), clamp(gr, 0., 1.) * .8);
          float cor = smoothstep(.72, .8, noise(vec2(u, y) * 1.6 + cH)) * clamp(gr * 1.4, 0., 1.);
          alb = mix(alb, mix(vec3(.55, .3, .24), vec3(.62, .55, .4), hash(floor(vec2(u, y) * 1.6))), cor * .7);     // coral and sponge on the low walls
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
        // the glass reflects (owner: the realism is in the buildings' glass): each pane tilted a hair differently, so the
        // curtain wall breaks the reflection up pane by pane; what it mirrors is the water's light, bright from the surface
        // above, the sun's shafts glancing off; a film of silt and growth dulls it low down; panes gone reflect nothing
        if (part < 2.5 && part > -1.) {
          float sty = part < .5 ? 2. : h1(cH + 9.4) > .5 ? 1. : 0.;
          float u = n.x != 0. ? hp.z : hp.x, fl = sty == 1. ? 3.7 : 4.2, bay = sty == 1. ? 1.5 : sty == 2. ? 5. : 3.2;
          vec2 gi = floor(vec2(u / bay, y / fl)), g = fract(vec2(u / bay, y / fl));
          float win = sty == 1. ? step(.05, g.x) * step(g.x, .95) * step(.08, g.y) * step(g.y, .94)
                     : sty == 2. ? step(.2, g.x) * step(g.x, .8) * step(.2, g.y) * step(g.y, .8)
                                 : step(.15, g.x) * step(g.x, .85) * step(.3, g.y) * step(g.y, .88);
          float brk = step(.55, h1(cH + 61.)) * smoothstep(topH - 45., topH - 5., y);
          float gone = step(.84 - .62 * brk, hash(gi + cH * 3.1));
          vec3 tg = n.x != 0. ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
          float jt = smoothstep(260., 90., tHit); vec3 pn = normalize(n + (tg * (hash(gi + 2.2) - .5) * .09 + vec3(0., 1., 0.) * (hash(gi + 5.5) - .5) * .06) * jt);
          vec3 rd = reflect(d, pn); float cs = max(dot(-d, pn), 0.);
          float fres = .04 + .96 * pow(1. - cs, 5.);
          float film = clamp(fbm3(vec2(u, y) * .3 + cH) * 1.2 - smoothstep(10., 120., y) * .7, 0., 1.);
          vec3 rc = medium(rd) * (1. + 2.5 * smoothstep(.55, .95, rd.y));
          rc += vec3(.6, .75, .6) * pow(max(dot(rd, uSunD), 0.), 60.) * 2.5 * dl;
          // a crack across a few panes: a bright line where it catches the light
          vec2 pc = g - .5; float ca2 = hash(gi + 9.9) * 6.28;
          float crk = step(.9, hash(gi + 4.4)) * smoothstep(.02, .0, abs(dot(pc, vec2(cos(ca2), sin(ca2))) + .03 * sin(dot(pc, vec2(-sin(ca2), cos(ca2))) * 30.)));
          c += win * (1. - gone) * (1. - film * .6) * (fres * rc * 4. + (1. - fres) * vec3(.02, .07, .08) * dl + crk * vec3(.25, .4, .38) * dl) * ao;
          c = mix(c, vec3(.004, .012, .016), win * gone * .7);   // a black hole into the drowned floor
        }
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
  let orbitTex = null, orbitPatch = {}, orbitMoon = null;
  // the camera in the planet's frame (units: Earth radii): above lat0/lon0, heading north, pitched down
  const orbitCam = (w, h, place) => {
    const R = Math.PI / 180, Re = 6371, alt = 1900 / Re, phone = w < 700, fov = (phone ? 70 : 58) * R;
    const lat0 = Math.max(-75, Math.min(75, place.lat - 16)) * R, lon0 = place.lon * R;
    const up = [Math.cos(lat0) * Math.cos(lon0), Math.cos(lat0) * Math.sin(lon0), Math.sin(lat0)];
    const east = [-Math.sin(lon0), Math.cos(lon0), 0], north = [-Math.sin(lat0) * Math.cos(lon0), -Math.sin(lat0) * Math.sin(lon0), Math.cos(lat0)];
    const dip = Math.acos(1 / (1 + alt)), hz = phone ? .5 : .54;       // the horizon sits this far down the screen
    // a stereographic view (owner: "the Earth doesn't look completely circular"): a plain perspective draws the planet's
    // limb as an ellipse once it's off the middle of the screen; stereographic keeps every circle a circle
    const tq = Math.tan(fov / 4), pitch = dip - 2 * Math.atan((hz - .5) * 2 * tq), yaw = (phone ? 6 : 12) * R;
    const fh = [north[0] * Math.cos(yaw) + east[0] * Math.sin(yaw), north[1] * Math.cos(yaw) + east[1] * Math.sin(yaw), north[2] * Math.cos(yaw) + east[2] * Math.sin(yaw)];
    const F = fh.map((v, i) => v * Math.cos(pitch) - up[i] * Math.sin(pitch));
    const Rt = [F[1] * up[2] - F[2] * up[1], F[2] * up[0] - F[0] * up[2], F[0] * up[1] - F[1] * up[0]], rl = Math.hypot(...Rt); Rt.forEach((v, i) => Rt[i] = v / rl);
    const Up = [Rt[1] * F[2] - Rt[2] * F[1], Rt[2] * F[0] - Rt[0] * F[2], Rt[0] * F[1] - Rt[1] * F[0]];
    const O = up.map(v => v * (1 + alt));
    // the sun: below this horizon, off to the north-east, so dawn is just coming round the right-hand limb
    const sAz = 72 * R, sEl = -27 * R, sh = [north[0] * Math.cos(sAz) + east[0] * Math.sin(sAz), north[1] * Math.cos(sAz) + east[1] * Math.sin(sAz), north[2] * Math.cos(sAz) + east[2] * Math.sin(sAz)];
    const sun = sh.map((v, i) => v * Math.cos(sEl) + up[i] * Math.sin(sEl));
    const dir = (sx, sy) => { const a = (sx - w / 2) / (h / 2), b = (h / 2 - sy) / (h / 2), r = Math.hypot(a, b), th = 2 * Math.atan(r * tq);
      if (r < 1e-9) return F.slice(); const sn = Math.sin(th) / r; return F.map((v, i) => v * Math.cos(th) + (Rt[i] * a + Up[i] * b) * sn); };
    // and back: a direction to a screen point (null if behind)
    const proj = v => { const z = v[0] * F[0] + v[1] * F[1] + v[2] * F[2], X = v[0] * Rt[0] + v[1] * Rt[1] + v[2] * Rt[2], Y = v[0] * Up[0] + v[1] * Up[1] + v[2] * Up[2];
      const hy = Math.hypot(X, Y); if (z < -.9) return null; const r = Math.tan(Math.atan2(hy, z) / 2) / tq; return hy < 1e-9 ? [w / 2, h / 2] : [w / 2 + X / hy * r * h / 2, h / 2 - Y / hy * r * h / 2]; };
    const hits = d => { const b = O[0] * d[0] + O[1] * d[1] + O[2] * d[2], c = O[0] * O[0] + O[1] * O[1] + O[2] * O[2] - 1.012; return b * b - c > 0 && b < 0; };
    return { fov, O, F, Rt, Up, sun, dir, proj, hits, tq };
  };
  S.orbit = {
    assets: { night: "earth-night.jpg", day: "earth-day.jpg" }, place: 1, stars: 1,
    fs: `
    uniform vec3 uO, uF, uRt, uUp, uSun; uniform float uFov; uniform sampler2D uNight, uDay, uPatch; uniform float uTex, uHasP; uniform vec4 uPB;
    const float RE = 6371.;
    vec2 ll(vec3 n){ return vec2(atan(n.y, n.x), asin(clamp(n.z, -1., 1.))); }
    vec2 uvOf(vec2 l){ return vec2(fract(l.x / 6.2831853 + .5), .5 - l.y / 3.1415927); }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y;
      vec2 s = vec2(p.x - W * .5, H * .5 - p.y) / (H * .5); float sr = length(s), th = 2. * atan(sr * tan(uFov * .25));
      vec3 d = sr < 1e-6 ? uF : normalize(uF * cos(th) + (uRt * s.x + uUp * s.y) / sr * sin(th)), o = uO;
      float b = dot(o, d), cc = dot(o, o) - 1., disc = b * b - cc;
      // the closest the ray comes to the planet (km above the ground), and where
      float tc = max(-b, 0.); vec3 pc = o + d * tc; float aC = (length(pc) - 1.) * RE;
      vec3 c = vec3(0.);
      float sunAtC = dot(normalize(pc), uSun);
      if (disc > 0. && b < 0.) {
        float t = -b - sqrt(disc); vec3 n = normalize(o + d * t);
        vec2 l = ll(n), uv = uvOf(l);
        vec3 nt = uTex > .5 ? texture2D(uNight, uv).rgb : vec3(.02, .03, .07);
        // the visitor's part of the world at four times the detail (750 m Black Marble, 1.5 km a pixel), faded in at its edges
        if (uHasP > .5) { vec2 pu = vec2(mod(l.x - uPB.x + 6.2831853, 6.2831853) / uPB.z, (uPB.y - l.y) / uPB.w);
          float pe = smoothstep(0., .04, pu.x) * smoothstep(1., .96, pu.x) * smoothstep(0., .04, pu.y) * smoothstep(1., .96, pu.y);
          if (pe > 0.) nt = mix(nt, texture2D(uPatch, pu).rgb, pe); }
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
    draw({ gl, u, w, h, K, x, A, seed, place, base, emit, sky }) {
      const cam = orbitCam(w, h, place);
      if (!orbitTex && A.night && A.day) orbitTex = [tex(gl, 0, A.night), tex(gl, 1, A.day)];
      gl.uniform1i(u("uNight"), 0); gl.uniform1i(u("uDay"), 1); gl.uniform1i(u("uPatch"), 2); gl.uniform1f(u("uTex"), orbitTex ? 1 : 0);
      // the detailed patch: the 2x2 block of 30° Black Marble tiles round the visitor, fetched once, put together, uploaded
      const pl = place, ci = Math.floor((pl.lon + 180) / 30 - .5), rj = Math.max(0, Math.min(4, Math.floor((90 - (pl.lat - 6)) / 30 - .5))), key = ci + "," + rj;
      if (orbitPatch.key !== key && !orbitPatch.busy) {
        orbitPatch.busy = true;
        const ts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => { const i = ((ci + a) % 12 + 12) % 12, j = rj + b;
          return fetch(base + "earth/n" + j + String(i).padStart(2, "0") + ".jpg").then(r => r.ok ? r.blob() : Promise.reject()).then(b2 => createImageBitmap(b2)); });
        Promise.all(ts).then(bm => { const cv = document.createElement("canvas"); cv.width = cv.height = 4096; const c2 = cv.getContext("2d");
          bm.forEach((m, k) => c2.drawImage(m, (k % 2) * 2048, (k >> 1) * 2048, 2048, 2048));
          orbitPatch = { key, cv, b: [(ci * 30 - 180) * Math.PI / 180, (90 - rj * 30) * Math.PI / 180, Math.PI / 3, Math.PI / 3], up: false }; emit(); })
          .catch(() => { orbitPatch.busy = false; orbitPatch.key = key; });
      }
      if (orbitPatch.cv && !orbitPatch.up) { tex(gl, 2, orbitPatch.cv); orbitPatch.up = true; }
      gl.uniform1f(u("uHasP"), orbitPatch.up ? 1 : 0); if (orbitPatch.b) gl.uniform4f(u("uPB"), ...orbitPatch.b);
      gl.uniform3f(u("uO"), ...cam.O); gl.uniform3f(u("uF"), ...cam.F); gl.uniform3f(u("uRt"), ...cam.Rt); gl.uniform3f(u("uUp"), ...cam.Up);
      gl.uniform3f(u("uSun"), ...cam.sun); gl.uniform1f(u("uFov"), cam.fov);
      gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(gl.canvas, 0, 0);
      x.save(); x.scale(K, K); const r = rng(11 + Math.round(seed * 100));
      // the stars where they really are right now, seen from over the visitor's region (Hipparcos to magnitude 6), only where
      // the planet doesn't hide them; Earth turns under them, so the frame is turned by sidereal time
      x.globalCompositeOperation = "lighter";
      const t = sky && sky.astro(sky.now(), 0, 0), gm = t ? t.lst * Math.PI / 180 : 0;
      const ecef = (ra, dec) => { const a = ra * Math.PI / 180 - gm, d = dec * Math.PI / 180; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };
      if (sky && sky.stars) {
        const S = sky.stars;
        for (let k = 0; k < S.length; k += 4) {
          const v = ecef(S[k] / 100, S[k + 1] / 100), q = cam.proj(v); if (!q || q[0] < -4 || q[0] > w + 4 || q[1] < -4 || q[1] > h + 4) continue;
          if (cam.hits(v)) continue;
          const m = S[k + 2] / 100, a = Math.min(1, .25 + Math.pow(10, -.4 * (m - 4.2)) * .8), rad = .45 + Math.min(1.6, .32 * Math.max(0, 5.2 - m));
          let [rr, gg, bb] = sky.bvRGB(S[k + 3] / 100); rr += (255 - rr) * .4; gg += (255 - gg) * .4; bb += (255 - bb) * .4;
          if (m < 1.5) { const gr = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], rad * 5); gr.addColorStop(0, `rgba(${rr | 0},${gg | 0},${bb | 0},${.25 * a})`); gr.addColorStop(1, "rgba(0,0,0,0)");
            x.fillStyle = gr; x.fillRect(q[0] - rad * 5, q[1] - rad * 5, rad * 10, rad * 10); }
          x.fillStyle = `rgba(${rr | 0},${gg | 0},${bb | 0},${a})`; x.beginPath(); x.arc(q[0], q[1], rad, 0, 7); x.fill();
        }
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
      // the Moon where it really is, if it's in this view and not behind the planet: real phase, bright limb toward the real Sun
      // (drawn three times its true size: at this field of view a real one is ~8 px). the dawn on the limb is staged, the Moon isn't
      if (t && sky.moonReady) {
        const M = t.moon, dist = 1 / Math.sin(.9508 * Math.PI / 180) , g = ecef(M.ra, M.dec).map((v, i) => v * dist - cam.O[i]), gl2 = Math.hypot(...g), v = g.map(c => c / gl2);
        const q = cam.proj(v), Rp = .25 * Math.PI / 180 / (2 * cam.tq) * h / 2 * 3 * 2;
        if (q && q[0] > -Rp && q[0] < w + Rp && q[1] > -Rp && q[1] < h + Rp && !cam.hits(v)) {
          const nq = cam.proj(ecef(M.ra, Math.min(89.9, M.dec + .5)).map((c, i) => c * dist - cam.O[i]));
          const rot = nq ? Math.atan2(nq[0] - q[0], -(nq[1] - q[1])) * 180 / Math.PI : 0;
          x.restore(); sky.drawMoon(x, q[0] * K, q[1] * K, Rp * K, M, -rot, [1, 1, 1]); x.save(); x.scale(K, K);
          orbitMoon = window.__orbitMoon = { x: q[0], y: q[1], r: Rp };
        } else orbitMoon = null;
      }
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

  /* ---------- 6. greenhouse (try 1 of 2; owner, Dec 6: walls, floor, everything covered in vines and flowers, detail where the sun is) ----------
     standing in the main aisle of an abandoned Victorian palm house, looking along it and up into the barrel vault. all ray cast:
     the tiled aisle, three banks of planting each side (low border, middle, tall), the glass walls and vault with vines climbing
     the glass and the ribs and flowering in it. every leaf and flower is a shape in the shader (three layers of scattered leaves
     per surface: backlit on the glass, sunlit on the banks and the floor). the sun is traced: its light through the glass is
     stopped by the iron and the vines, which throws the bars' shadows and the dapples on the banks and the floor, and the same
     test summed along the view ray makes the shafts in the damp air. round the sun: glare, grime and drops on the panes lit
     from behind, cracks flaring, the bars' edges catching it, glossy leaves glinting */
  S.greenhouse = {
    fs: `
    uniform vec3 uO, uF, uRt, uUp, uSunD; uniform float uFov;
    const float RV = 12., AX = 7., PI = 3.1415927, AE = 1.5;
    vec3 skyAt(vec3 d){
      float e = clamp(d.y, -.2, 1.), s = max(dot(d, uSunD), 0.);
      vec3 c = mix(vec3(.95, .46, .22), vec3(1.08, .7, .42), smoothstep(-.1, .8, e));
      return c + vec3(1., .86, .62) * (pow(s, 6.) * .5 + pow(s, 60.) * 1.4 + pow(s, 1500.) * 8.);
    }
    // where a ray from inside leaves the house: x = t, y = u, the distance up the glass from the floor (walls, then the vault's arc)
    vec2 shell(vec3 o, vec3 d){
      float tw = d.x > 0. ? (RV - o.x) / d.x : d.x < 0. ? (-RV - o.x) / d.x : 1e9;
      float yw = o.y + d.y * tw;
      if (yw < AX) return vec2(tw, yw);
      vec2 oc = vec2(o.x, o.y - AX), dc = d.xy; float a = max(dot(dc, dc), 1e-6), b = dot(oc, dc), c = dot(oc, oc) - RV * RV;
      float tv = (-b + sqrt(max(b * b - a * c, 0.))) / a; vec3 hv = o + d * tv;
      return vec2(tv, AX + RV * (PI * .5 - atan(abs(hv.x), max(hv.y - AX, 0.))));
    }
    // the ironwork: arched ribs every 5 m, glazing bars every .6 m, purlins every 1.8 m round, the eaves beam. antialiased by footprint
    float iron(float z, float u, float fp){
      float aa = fp * 1.2 + .002;
      float ir = 1. - smoothstep(.09, .09 + aa, abs(fract(z / 5.) - .5) * 5.);
      float ib = (1. - smoothstep(.018, .018 + aa, abs(fract(z / .6) - .5) * .6)) * min(1., .036 / max(aa, .036));
      float ip = (1. - smoothstep(.022, .022 + aa, abs(fract(u / 1.8) - .5) * 1.8)) * min(1., .044 / max(aa, .044));
      float ea = 1. - smoothstep(.15, .15 + aa, abs(u - AX));
      return max(max(ir, ea), max(ib * .8, ip * .7));
    }
    // how thick the vines are on the glass: full on the walls, thinning up the vault, thicker along the ribs they climb
    float gdens(float z, float u, float side){
      // owner: thick and sporadic, on the outer edges (the walls and the low vault), the crown mostly clear glass
      float up = u < AX ? 1.25 - u / AX * .15 : 1.15 - (u - AX) / 5.;
      float rib = abs(fract(z / 5.) - .5) * 5.;
      float clump = smoothstep(.35, .7, fbm3(vec2(z * .045, u * .07) + side * 7.));
      float g = up * (.15 + 1.1 * clump) + (fbm3(vec2(z * .2, u * .25) + 3.) - .5) * .5 + smoothstep(1.4, .2, rib) * .3 * step(u, AX + 2.5);
      return clamp(smoothstep(.3, .75, g) * 1.15, 0., 1.15);
    }
    // the sun through the roof at a point: 1 in the open, less behind iron and vines
    float trans(vec3 p){
      vec2 sh = shell(p, uSunD); vec3 q = p + uSunD * sh.x;
      float ir = iron(q.z, sh.y, .16) * .8;
      float g = gdens(q.z, sh.y, (q.x < 0. && sh.y < AX) ? 1. : 0.);
      float oc = smoothstep(.3, .85, g + (noise(vec2(q.z, sh.y) * 2.3) - .5) * .6);
      return (1. - ir * .92) * (1. - oc * .93);
    }
    // scattered leaves and flowers on a surface, three layers deep. p in metres on the surface (y = up), dens 0-1.2, sc leaf
    // size, fp footprint of a pixel there, lit = the light on it, back 1 = seen against the light (on the glass). premultiplied
    vec4 leaves(vec2 p, float dens, float sc, float fp, float lit, float back, float sd){
      vec4 acc = vec4(0.);
      for (int i = 0; i < 3; i++) {
        float fl = float(2 - i), s = sc * (1. + .3 * fl);
        vec2 q = p / s + fl * vec2(3.7, 1.9) + sd;
        vec2 ci = floor(q), cf = fract(q);
        float aa = fp / s * 1.3 + .004, bz = -1.; vec4 bc = vec4(0.);
        float deep = 1. - fl * .3;
        for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
          vec2 g = vec2(float(k), float(j)), id = ci + g + fl * 31.;
          float h = hash(id * 1.31 + sd);
          if (h > dens * .95) continue;
          vec2 rel = cf - g - vec2(hash(id + .37), hash(id + .71));
          float h2 = hash(id + 2.3), h3 = hash(id + 4.1), h4 = hash(id + 6.7), hv = hash(id + 9.7);
          float cov = 0.; vec3 col = vec3(0.);
          if (h3 < 0.) {
            // a flower: five or six petals round a centre
            float rr = length(rel), fr = .2 + .13 * h2, an = atan(rel.y, rel.x) + h4 * 6.28, np = h4 > .5 ? 5. : 6.;
            float pe = pow(abs(cos(an * np * .5)), .7);
            cov = smoothstep(aa, -aa, rr - fr * (.5 + .5 * pe));
            if (cov <= 0.) continue;
            float pk = hash(id + 13.3);
            vec3 pc = pk < .25 ? vec3(.9, .12, .42) : pk < .45 ? vec3(.97, .93, .86) : pk < .62 ? vec3(1., .42, .1) : pk < .76 ? vec3(1., .58, .68) : pk < .88 ? vec3(.52, .24, .72) : vec3(1., .8, .16);
            col = pc * mix(.3 + lit * 1.2, .5 + lit * 1.3, back) * (.7 + .3 * pe) * (.75 + .25 * smoothstep(0., fr, rr));
            col = mix(col, vec3(.95, .75, .2) * (.3 + lit), smoothstep(fr * .2, fr * .12, rr));
            col += vec3(1., .95, .85) * lit * (1. - back) * pow(pe, 6.) * smoothstep(fr * .9, fr * .4, rr) * .25;
          } else {
            // a leaf: base at the cell point, pointed tip, widest a third of the way along
            float a = -1.5708 + (h4 - .5) * 2.6 + (h4 > .8 ? 3.1416 : 0.);
            vec2 r = vec2(cos(a), sin(a));
            vec2 lc = vec2(dot(rel, r), dot(rel, vec2(-r.y, r.x)));
            float L = .3 + .75 * h2 * h2 + .1 * hv, t = lc.x / L, ay = abs(lc.y) / L;
            // a short stalk behind the blade
            if (t > -.16 && t <= 0.) { cov = smoothstep(.014 + aa / L, .008, ay) * .9; if (cov <= 0.) continue;
              col = mix(vec3(.12, .16, .05) * (.2 + lit), vec3(.06, .08, .02) * lit, back); if (h > bz) { bz = h; bc = vec4(col * deep, cov); } continue; }
            if (t <= 0. || t >= 1.) continue;
            // three kinds: ivy-like hearts with shallow lobes and a notch at the stalk, broad ovals, long lances; toothed edges
            float kind = hash(id + 8.9), w;
            if (kind < .4) w = L * .44 * sin(PI * pow(t, .55)) * (1. + .13 * sin(t * 3. * PI + .6)) - L * .12 * smoothstep(.13, 0., t) * smoothstep(.1, .0, ay);
            else if (kind < .8) w = L * .3 * pow(sin(PI * pow(t, .72)), .85);
            else w = L * .13 * pow(sin(PI * pow(t, .6)), .7);
            float e = w - abs(lc.y) - L * .009 * abs(fract(t * (kind < .4 ? 14. : 24.)) - .5);
            cov = smoothstep(-aa, aa, e);
            if (cov <= 0.) continue;
            float kk = clamp(e / max(w, 1e-3), 0., 1.);
            vec3 gc = mix(vec3(.13, .28, .05), vec3(.3, .46, .08), hv);
            if (hv > .86) gc = mix(vec3(.42, .3, .1), vec3(.3, .24, .14), hash(id + 1.9));     // a quarter of them dying, brown and dry
            else if (hv > .74) gc = mix(gc, vec3(.4, .38, .1), .4);                                // yellowing
            gc *= .82 + .36 * noise(lc / L * 9. + id);                                            // blotchy, never one flat colour
            float vein = smoothstep(.035, .0, ay) * (1. - t * .5);
            float side = smoothstep(.1, .0, abs(fract(t * 6. - ay * 4.) - .5)) * step(.025, ay) * smoothstep(.0, .3, kk);
            // seen against the light: bright where it's thin, veins and rim darker
            vec3 cb = gc * lit * (1.5 + .8 * kk) * (1. - side * .35) * (1. - vein * .4) * (.5 + .5 * smoothstep(0., .3, kk));
            // in the sun: each leaf turned its own way, the midrib paler, a gloss on some
            float nl = .55 + .45 * hash(id + 3.3);
            float fold = lc.y > 0. ? 1.1 : .8;                                                    // folded a little along the midrib: one half catches more light
            vec3 cf2 = gc * (.16 + lit * nl * 1.5 * fold) * (1. + vein * .5) * (.7 + .3 * smoothstep(0., .4, kk)) * (1. - side * .12);
            float sh2 = pow(max(0., 1. - abs(t - .35 - .4 * hash(id + 12.1)) * 2.5), 3.) * smoothstep(.1, .6, kk) * step(0., lc.y);
            cf2 += vec3(.9, .95, .8) * lit * sh2 * .35 * (1. - vein) * (hv > .74 ? .3 : 1.);
            col = mix(cf2, cb, back);
          }
          if (h > bz) { bz = h; bc = vec4(col * deep, cov); }
        }
        // too small to draw leaf by leaf: the average of the layer instead
        float far = smoothstep(3.5, 1.2, s / max(fp, 1e-4));
        vec3 avg = mix(vec3(.26, .4, .08) * (.16 + lit * .9), vec3(.26, .4, .08) * lit * 1.6, back) * deep;
        bc = mix(bc, vec4(avg, clamp(dens * .8, 0., .9)), far);
        acc.rgb = bc.rgb * bc.a + acc.rgb * (1. - bc.a); acc.a = bc.a + acc.a * (1. - bc.a);
      }
      return acc;
    }
    // the aisle (owner: no tiles): packed dirt, darker where it's damp, grit and pebbles, moss, fallen leaves; the grass is in the slices
    vec3 floorCol(vec3 hp, float fp, float tr){
      vec2 q = hp.xz;
      vec3 tc = mix(vec3(.24, .18, .12), vec3(.36, .29, .2), fbm3(q * 1.6));
      tc *= .8 + .4 * fbm3(q * 6. + 2.);
      tc = mix(tc, vec3(.13, .1, .07), smoothstep(.55, .8, fbm3(q * .5 + 4.)) * .55);                 // damp patches
      tc *= .85 + .3 * noise(q * 40.) * smoothstep(.02, .005, fp);                                        // grit
      vec2 pq = q / .06, pi = floor(pq); float ph = hash(pi + 2.7);
      float peb = step(.93, ph) * smoothstep(.42, .25, length(fract(pq) - .5 - (vec2(hash(pi), hash(pi + 1.)) - .5) * .3));
      tc = mix(tc, vec3(.42, .38, .32) * (.7 + .5 * hash(pi + 5.)), peb * smoothstep(.03, .01, fp));
      float moss = smoothstep(.72, .95, fbm3(q * .7) + abs(hp.x) / AE * .3) * .8;
      tc = mix(tc, vec3(.16, .26, .06) * (.7 + .6 * noise(q * 25.)), moss);
      float lit = .7 * tr * max(uSunD.y, 0.) * 1.6;
      vec3 c = tc * (.26 + lit * 1.4);
      vec2 sq = q / .05, si = floor(sq); float sh = hash(si + 9.1);
      c += vec3(1., .95, .85) * step(.99, sh) * smoothstep(.35, .1, length(fract(sq) - .5)) * lit * 3. * smoothstep(.02, .005, fp);   // a shard of glass
      vec4 lv = leaves(hp.zx, smoothstep(.6, 1.45, abs(hp.x)) * 1.1 + .25 * smoothstep(.5, .8, fbm3(q * .4 + 7.)), .12, fp, lit, 0., 3. + fract(uSeed * .013) * 40.);
      return lv.rgb + c * (1. - lv.a);
    }
    // grass in the aisle, drawn in the slices so the blades stand up: tufts where the dirt lets them, thin blades bending over
    vec4 grass(vec3 hp, float n, float fp, float lit){
      if (hp.y > .45) return vec4(0.);
      float patch = smoothstep(.42, .66, fbm3(vec2(hp.x * 1.4, n * .11 * 1.4) + 11.)) * .9 + smoothstep(AE - .9, AE - .2, abs(hp.x)) * .7;
      if (patch <= 0.) return vec4(0.);
      float cw = .022, ci = floor(hp.x / cw); vec4 acc = vec4(0.);
      for (int m = -2; m <= 2; m++) {
        float id = ci + float(m), hb = hash(vec2(id, n + 3.3));
        if (hb > patch * .85) continue;
        float ht = (.05 + .22 * pow(hash(vec2(id, n + 1.7)), 1.5)) * min(1., patch), x0 = (id + .5) * cw, bend = (hash(vec2(id, n + 8.)) - .5) * .5;
        float t = hp.y / ht; if (t > 1.) continue;
        float bx = x0 + bend * ht * t * t, wd = .0035 * (1. - t) + .0008;
        float cov = smoothstep(wd + fp, wd, abs(hp.x - bx));
        if (cov <= 0.) continue;
        vec3 gcol = mix(vec3(.14, .24, .05) * (.8 + .4 * hash(vec2(id, n + 6.1))), vec3(.36, .31, .16), step(.72, hash(vec2(id, n + 4.4))));      // green, or dry straw
        vec3 col = gcol * (.12 + lit * (.3 + .7 * t)) * (.5 + .5 * t);
        acc = vec4(col * cov, cov) + acc * (1. - cov);
      }
      return acc;
    }
    vec4 bank(vec3 hp, int k, float sg, float fp){
      float H = k == 0 ? .55 + .7 * fbm3(vec2(hp.z * .3, sg * 3.)) : k == 1 ? 1.2 + 1.8 * fbm3(vec2(hp.z * .17, sg * 5. + 9.)) : 2.6 + 3.5 * fbm3(vec2(hp.z * .1, sg * 7. + 4.));
      // shrubs: a rounded mound every couple of metres, some much taller (a tree fern, a banana)
      float cw = k == 0 ? 1.1 : k == 1 ? 2.2 : 3.6, ci = floor(hp.z / cw);
      for (int m = -1; m <= 1; m++) { float id = ci + float(m), hh = hash(vec2(id, float(k) * 7. + sg));
        float c = (id + .5 + (hash(vec2(id, 3.1 + sg)) - .5) * .6) * cw, rr = cw * (.45 + .5 * hash(vec2(id, 5.3))), q = (hp.z - c) / rr;
        if (abs(q) < 1.) H = max(H, (k == 0 ? .6 : k == 1 ? 1.4 : 2.8) * (.5 + hh * 1.3) * sqrt(1. - q * q) + (k == 0 ? .5 : 1.)); }
      H += (noise(vec2(hp.z * 2.5, float(k) + sg)) - .5) * (k == 0 ? .25 : .6);
      float dens = clamp((H - hp.y) / .9 + .3, 0., 1.25);
      if (dens <= 0.) return vec4(0.);
      float tr = trans(hp);
      float lit = tr * (.45 + .55 * max(dot(vec3(-sg, 0., 0.), uSunD), 0.)) * (.3 + .7 * smoothstep(H - 2.2, H, hp.y)) * 1.3;
      float sc = k == 0 ? .13 : k == 1 ? .27 : .5;
      vec4 lv = leaves(vec2(hp.z, hp.y), dens, sc, fp, lit, 0., float(k) * 13. + sg * 5. + fract(uSeed * .013) * 40.);
      // the dark inside of the bank, between the leaves
      float inn = smoothstep(.55, 1.05, dens) * .97;
      vec3 ic = vec3(.04, .055, .02) * (1. + lit);
      return vec4(lv.rgb + ic * inn * (1. - lv.a), lv.a + inn * (1. - lv.a));
    }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y, tf = tan(uFov * .5);
      vec2 s = vec2(p.x - W * .5, H * .5 - p.y) / (H * .5) * tf;
      vec3 d = normalize(uF + uRt * s.x + uUp * s.y), o = uO;
      float pxw = 2. * tf / H, sg = d.x >= 0. ? 1. : -1., sd = max(dot(d, uSunD), 0.);
      vec3 mist = vec3(.86, .6, .38);
      vec4 acc = vec4(0.); float tHit = 60.;
      // 1. the aisle floor, if this ray comes down on it
      float t0 = 1e9; vec3 fh = vec3(0.);
      if (d.y < 0.) { float tt = -o.y / d.y; fh = o + d * tt; if (abs(fh.x) < AE) t0 = tt; }
      vec2 shl = shell(o, d);
      // 2. the beds either side, as slices facing the camera every .55 m down the house: each a cross-section of the planting
      // (low at the aisle, climbing toward the walls, tall clumps of tree fern and banana), so the leaves face us and stack in depth
      // 2a. the aisle's grass and weeds, in close slices so the tufts don't line up in rows
      if (d.y < -.02 && t0 < 1e8) {
        float gz = .11, g0 = (floor(o.z / gz) + 1.) * gz;
        for (int n = 0; n < 90; n++) {
          if (acc.a > .985) break;
          float zn = g0 + float(n) * gz, tb = (zn - o.z) / d.z;
          if (tb > t0 || tb > 14.) break;
          vec3 hp = o + d * tb;
          if (hp.y > .45 || abs(hp.x) > AE + .15) continue;
          vec4 gv = grass(hp, floor(zn / gz), tb * pxw, trans(hp) * 1.2); gv.rgb = mix(gv.rgb, mist * gv.a, 1. - exp(-tb * .012));
          acc.rgb += gv.rgb * (1. - acc.a); acc.a += gv.a * (1. - acc.a);
        }
      }
      float lim = min(min(t0, shl.x), 36.), dz = .55, z0 = (floor(o.z / dz) + 1.) * dz, so = fract(uSeed * .013) * 40.;
      for (int n = 0; n < 64; n++) {
        if (acc.a > .985) break;
        float zn = z0 + float(n) * dz, tb = (zn - o.z) / d.z;
        if (tb > lim) break;
        vec3 hp = o + d * tb; float ax = abs(hp.x);
        if (ax < AE - .35) {
          continue;
        }
        if (hp.y < 0.) {
          // down between the plants: the bed itself, dark soil and undergrowth
          float tg = -o.y / d.y; vec3 gp = o + d * tg; float fpg = tg * pxw / max(-d.y, .12);
          vec4 lv = leaves(gp.zx, .9, .15, fpg, trans(gp) * .3, 0., 17.);
          vec3 gc = lv.rgb + vec3(.04, .035, .022) * (.7 + .6 * noise(gp.xz * 6.)) * (1. - lv.a);
          acc.rgb += mix(gc, mist, 1. - exp(-tg * .012)) * (1. - acc.a); acc.a = 1.; if (tHit > 59.) tHit = tg; break;
        }
        float e = ax - AE;
        float Hb = (.75 + e * .55) * (.5 + .9 * fbm3(vec2(ax * .22 + 3., zn * .18 + sg * 5.)));
        Hb += 3.2 * smoothstep(.5, .8, noise(vec2(ax * .2, zn * .13 + sg * 9.) + 7.)) * smoothstep(1.9, 4.8, ax);
        Hb = min(Hb, 9.) * smoothstep(AE - .35, AE + .25, ax);
        float dens = clamp((Hb - hp.y) / .8 + .3, 0., 1.25);
        if (dens <= 0.) continue;
        float lit = trans(hp) * (.35 + .65 * smoothstep(Hb - 2.2, Hb, hp.y)) * 1.35;
        vec4 lv = leaves(vec2(hp.x, hp.y), dens, ax < AE + 1. ? .13 : .24, tb * pxw, lit, 0., float(n) * 7.31 + sg * 3. + so);
        float inn = smoothstep(.75, 1.2, dens) * .85;
        vec3 ic = vec3(.035, .05, .018) * (1. + lit);
        vec4 b = vec4(lv.rgb + ic * inn * (1. - lv.a), lv.a + inn * (1. - lv.a));
        b.rgb = mix(b.rgb, mist * b.a, 1. - exp(-tb * .012));
        acc.rgb += b.rgb * (1. - acc.a); acc.a += b.a * (1. - acc.a);
        if (acc.a > .9 && tHit > 59.) tHit = tb;
      }
      // the aisle: old encaustic tiles, moss, things creeping in from the beds
      if (acc.a < .999 && t0 < 1e8) {
        vec3 fc = floorCol(fh, t0 * pxw / max(-d.y, .12), trans(fh));
        acc.rgb += mix(fc, mist, 1. - exp(-t0 * .012)) * (1. - acc.a); acc.a = 1.; if (tHit > 59.) tHit = t0;
      }
      // 3. the glass, the iron and the vines on it
      if (acc.a < .999) {
        vec2 sh = shl; vec3 hp = o + d * sh.x; float u = sh.y, z = hp.z, fp = sh.x * pxw * 1.3, side = (hp.x < 0. && u < AX) ? 1. : 0.;
        vec3 sk = skyAt(d);
        vec2 cell = vec2(floor(z / .6), floor(u / 1.8) + side * 100.);
        float h0 = hash(cell + uSeed), h1 = hash(cell + 3.7);
        // grime and algae on the panes, lit up from behind when the sun is near
        float grime = (.25 + .2 * h1) * (.4 + 1.3 * fbm3(vec2(z, u) * .2 + 2.));
        vec3 gl = sk * (1. - grime) * (.97 + .06 * h0) + vec3(1., .82, .55) * grime * pow(sd, 3.) * 2.2;
        gl = mix(gl, gl * vec3(.55, .8, .45), smoothstep(.55, .85, fbm3(vec2(z, u) * .3 + 3.)) * .45);
        if (h0 > .86) {
          // a pane gone: clean sky through it, with jagged shards still stuck in the frame round the edge
          vec2 pq = vec2(fract(z / .6), fract(u / 1.8)); float ed = min(min(pq.x, 1. - pq.x) * .6, min(pq.y, 1. - pq.y) * 1.8);
          float jag = .04 + .14 * noise(vec2(atan(pq.y - .5, pq.x - .5) * 3., h0 * 40.)) * (1. + 2. * step(.93, h0));
          gl = mix(sk * 1.06, gl, smoothstep(jag, jag - .01, ed));
        }
        // condensation drops, catching the sun
        vec2 dq = vec2(z, u) / .045, di = floor(dq); vec2 dfr = fract(dq) - .5 - (vec2(hash(di + .3), hash(di + .9)) - .5) * .5;
        float dr = .1 + .16 * hash(di + 1.7);
        float drop = smoothstep(dr, dr * .4, length(dfr)) * step(.5, hash(di + 4.4)) * smoothstep(.05, .012, fp);
        gl += vec3(1., .92, .75) * drop * (pow(sd, 5.) * 3. + .04);
        // a crack across some panes: a hairline that flares toward the sun
        vec2 pl = vec2(fract(z / .6) * .6, fract(u / 1.8) * 1.8);
        if (h1 > .9) { float ca = h0 * 6.28; vec2 cn = vec2(cos(ca), sin(ca));
          float cdst = abs(dot(pl - vec2(.3, .9), cn) + .01 * sin(dot(pl, cn.yx) * 23.));
          float cr = smoothstep(fp * 1.2 + .002, 0., cdst) * pow(sd, 10.);
          gl = mix(gl, gl * .75, cr * .4) + vec3(1., .9, .7) * cr * pow(sd, 3.) * 3.; }
        float ir = iron(z, u, fp) * (1. - step(.9, hash(vec2(floor(z / .6), 7.))) * step(.5, fract(u / 3.6)));   // some glazing bars gone
        // rust run down the glass under the iron
        gl = mix(gl, gl * vec3(.75, .55, .4), smoothstep(.55, .9, fbm3(vec2(z * 3., u * .4))) * .5);
        vec3 ic = mix(vec3(.09, .1, .08), vec3(.28, .13, .06), smoothstep(.4, .75, fbm3(vec2(z, u) * 1.3))) * (.8 + .4 * fbm3(vec2(z, u) * 2.)) + vec3(.9, .55, .3) * pow(sd, 4.) * .2;   // flaking paint and rust
        vec3 gc = mix(gl, ic, ir);
        gc += vec3(1., .85, .6) * ir * (1. - ir) * 4. * pow(sd, 8.) * 2.;   // the bars' edges catching the light
        // the vines: stems up the glass, then leaves and flowers against the light
        float gd = gdens(z, u, side);
        // stems: thick old woody vines, a few, wandering up and branching
        float sx = z * .28 + (fbm3(vec2(z * .15, u * .2) + side * 5.) - .5) * 2.6, sx2 = z * .7 + (fbm3(vec2(z * .4, u * .5) + side * 9.) - .5) * 3.;
        float sw = .07 + .05 * noise(vec2(z, u) * .8);
        float stem = max(smoothstep(sw + fp, sw, abs(fract(sx) - .5) / .28) * step(.3, gd), smoothstep(.03 + fp, .03, abs(fract(sx2) - .5) / .7) * step(.45, gd));
        float lum = dot(sk, vec3(.3, .55, .15));
        gc = mix(gc, vec3(.07, .055, .03) * lum, stem * .9);
        vec4 lv = leaves(vec2(z, u), gd, .3, fp, lum, 1., side * 21. + fract(uSeed * .013) * 40.);
        gc = lv.rgb + gc * (1. - lv.a);
        gc = mix(gc, mist, (1. - exp(-sh.x * .012)) * (1. - pow(sd, 40.)));
        acc.rgb += gc * (1. - acc.a); acc.a = 1.;
        if (tHit > 59.) tHit = sh.x;
      }
      vec3 c = acc.rgb;
      // shafts: the same sun test summed along the view through the damp air
      float tm = min(tHit, 40.), sum = 0., j = hash(gl_FragCoord.xy + uSeed);
      for (int i = 0; i < 12; i++) sum += trans(o + d * (tm * (float(i) + j) / 12.));
      float ph = .2 + 2.4 * pow(sd, 8.);
      c += vec3(1., .8, .55) * (sum / 12.) * ph * (1. - exp(-tm * .035)) * .8;
      // round the sun: glare over everything and a six-point star
      vec3 dd = d - uSunD * dot(d, uSunD); float rr = length(dd), an = atan(dot(dd, uUp), dot(dd, uRt));
      c += vec3(1., .85, .62) * (pow(sd, 30.) * 1.1 + pow(sd, 6.) * .1);
      c += vec3(1., .9, .75) * pow(abs(cos(an * 3.)), 400.) * exp(-rr * 9.) * 1.2;
      gl_FragColor = vec4(tone(c * 1.02) + dith(), 1.);
    }`,
    draw({ gl, u, w, h, K, x, seed }) {
      const D = Math.PI / 180, phone = w < 700, pitch = (phone ? 21 : 15) * D, yaw = (phone ? 3 : 6) * D, fov = (phone ? 80 : 68) * D;
      const F = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
      const Rt = [Math.cos(yaw), 0, -Math.sin(yaw)], Up = [F[1] * Rt[2] - F[2] * Rt[1], F[2] * Rt[0] - F[0] * Rt[2], F[0] * Rt[1] - F[1] * Rt[0]];
      // the sun is placed on the screen (above the forecast on desktop, top right on phones) and turned into a direction
      const sx = w * (phone ? .7 : .6), sy = h * (phone ? .1 : .12), tf = Math.tan(fov / 2);
      const a = (sx - w / 2) / (h / 2) * tf, b = (h / 2 - sy) / (h / 2) * tf;
      let sd = [F[0] + Rt[0] * a + Up[0] * b, F[1] + Rt[1] * a + Up[1] * b, F[2] + Rt[2] * a + Up[2] * b]; const n = Math.hypot(...sd); sd = sd.map(v => v / n);
      gl.uniform3f(u("uO"), -.35, 1.55, (seed % 7) * 5); gl.uniform3f(u("uF"), ...F); gl.uniform3f(u("uRt"), ...Rt); gl.uniform3f(u("uUp"), ...Up);
      gl.uniform1f(u("uFov"), fov); gl.uniform3f(u("uSunD"), ...sd);
      gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(gl.canvas, 0, 0);
      // motes in the light, thickest near the sun
      x.save(); x.scale(K, K); const r = rng(9 + Math.round(seed * 100));
      for (let i = 0; i < (phone ? 180 : 340); i++) {
        const px = r() * w, py = r() * h, dist = Math.hypot(px - sx, py - sy) / h, al = .55 * Math.exp(-dist * 2.6) * r();
        if (al < .03) continue;
        x.fillStyle = `rgba(255,242,215,${al.toFixed(3)})`; x.beginPath(); x.arc(px, py, .5 + r() * 1.1, 0, 7); x.fill();
      }
      x.restore();
      return { x: sx, y: sy };
    }
  };
})();
