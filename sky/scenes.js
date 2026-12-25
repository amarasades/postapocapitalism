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
    uniform vec3 uO, uF, uRt, uUp; uniform float uFov; uniform vec3 uSunD; uniform vec2 uSunS; uniform float uVar;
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
    float sdB(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
    // a facade with real relief around a box (centre bc, half size bh): windows cut back into the wall (rd deep), the floor
    // slabs standing proud (sl), piers or mullions between the bays (fn proud, fw wide). amp fades the relief out with distance.
    // returns the distance, and in .y: 0 wall, 1 the glass at the back of a window, 2 a slab, 3 a pier
    vec2 facade(vec3 p, vec3 bc, vec3 bh, float bay, float fl, vec2 wf, float rd, float sl, float fn, float fw, float amp){
      vec3 q = p - bc; float d = sdB(q, bh);
      if (amp <= .01 || d > 3.) return vec2(d, 0.);
      vec3 aq = abs(q) - bh; float onX = step(aq.z, aq.x);
      float u = onX > .5 ? q.z : q.x, uh = onX > .5 ? bh.z : bh.x, dep = onX > .5 ? aq.x : aq.z;
      // the window: a box cut into the face
      float lu = mod(u + 500. * bay, bay) - bay * .5, ly = mod(p.y, fl) - fl * .56;
      float rec = sdB(vec3(lu, ly, dep), vec3(bay * wf.x * .5, fl * wf.y * .5, rd * amp));
      float m = 0.;
      if (-rec > d) { d = -rec; m = dep < -rd * amp * .55 ? 1. : 0.; }
      // the slab edge at every floor
      float sb = max(max(dep - sl * amp, -dep - 1.), max(abs(mod(p.y + .22, fl) - .22) - .22, abs(u) - uh - sl * amp));
      if (uVar == 2.) { vec2 bk = vec2(u * .4, p.y / fl); sb += amp * .6 * step(.68, hash(floor(bk) + vec2(0., floor(bk.x * 2.7)))) * step(.15, fract(bk.x)); }   // slab edges broken off in places (a hash per stretch: noise here cost a third of the frame)   // slab edges broken off in places
      if (sb < d) { d = sb; m = 2.; }
      // piers between the bays
      float pr = max(max(dep - fn * amp, -dep - 1.), max(abs(mod(u + 500. * bay + bay * .5, bay) - bay * .5) - fw, abs(u) - uh - fn * amp));
      if (uVar == 2.) pr += amp * .3 * step(.75, hash(floor(vec2(u / bay + .5, p.y / (fl * 2.))) + 7.));
      if (pr < d) { d = pr; m = 3.; }
      return vec2(d, m);
    }
    // everything in one block as a distance field. .y = material (see facade), 4 = mast, 5 = podium stone; z = style
    vec3 bmap(vec3 p, vec2 c, float amp){
      vec4 fp, ft, fm; float hp, ht, hm; block(c, fp, hp, ft, ht, fm, hm);
      float sty = h1(c + 9.4) > .5 ? 1. : 0.;              // 1 glass curtain wall, 0 concrete frame
      vec2 r = vec2(1e9, 0.);
      if (hp > 0.) {
        vec3 bc = vec3((fp.x + fp.z) * .5, (hp - 5.) * .5, (fp.y + fp.w) * .5), bh = vec3((fp.z - fp.x) * .5, (hp + 5.) * .5, (fp.w - fp.y) * .5);
        vec2 f = facade(p, bc, bh, 5., 4.6, vec2(.62, .58), .9, .0, .35, .55, amp); f.y = f.y == 0. ? 5. : f.y;
        r = f;
      }
      if (ht > 0.) {
        // the tower in two or three tiers, each set back from the one below
        float nt = h1(c + 77.) > .45 ? 3. : 2., H0 = hp, Ht = ht - hp;
        for (int k = 0; k < 3; k++) {
          float fk = float(k); if (fk >= nt) break;
          float ya = H0 + Ht * (fk == 0. ? 0. : fk == 1. ? (nt == 3. ? .5 : .62) : .8), yb = H0 + Ht * (fk == nt - 1. ? 1. : fk == 0. ? (nt == 3. ? .5 : .62) : .8);
          float ins = fk * (3. + 4. * h1(c + 51. + fk));
          vec3 bc = vec3((ft.x + ft.z) * .5, (ya + yb) * .5 - 2.5, (ft.y + ft.w) * .5), bh = vec3((ft.z - ft.x) * .5 - ins, (yb - ya) * .5 + 2.5, (ft.w - ft.y) * .5 - ins);
          if (fk == nt - 1. && h1(c + 61.) <= .55) {
            vec2 rc = bc.xz + (vec2(h1(c + 71.), h1(c + 72.)) - .5) * bh.xz * .8; float rt = bc.y + bh.y;
            float pr = sdB(p - vec3(rc.x, rt + 2., rc.y), vec3(3. + 4. * h1(c + 73.), 2., 2.5 + 3. * h1(c + 74.)));     // plant room
            vec2 tc = bc.xz - (vec2(h1(c + 75.), h1(c + 76.)) - .5) * bh.xz * .9; vec3 tq = p - vec3(tc.x, rt + 4.2, tc.y);
            float tk = max(length(tq.xz) - 2.4, abs(tq.y) - 1.8);                                                    // water tank
            vec3 lq = p - vec3(tc.x, rt + 1.2, tc.y); lq.xz = abs(lq.xz) - 1.6; float lg = sdB(lq, vec3(.15, 1.2, .15)); // on legs
            vec3 aq = p - vec3(rc.x + 2., rt + 9., rc.y); float an = min(sdB(aq, vec3(.12, 7., .12)), sdB(aq - vec3(0., 3., 0.), vec3(1.4, .06, .06)));  // antennas
            float roof = min(min(pr, tk), min(lg, an)); if (roof < r.x) r = vec2(roof, 2.);
          }
          vec2 f = sty > .5 ? facade(p, bc, bh, 1.5, 3.7, vec2(.9, .7), .14, .18, .32, .07, amp)
                            : facade(p, bc, bh, 3.2, 4.2, vec2(.66, .56), .6, .32, .15, .22, amp);
          if (f.x < r.x) r = f;
        }
        // ?deep=b: a corner of the tower sheared off a few floors up, the floor plates left sticking out of the break
        if (uVar == 2. && h1(c + 95.) > .35 && amp > .01) {
          float cx = h1(c + 96.) > .5 ? ft.z : ft.x, cz = h1(c + 97.) > .5 ? ft.w : ft.y, y0 = hp + 12. + 60. * h1(c + 98.), sz = 7. + 9. * h1(c + 99.);
          vec3 cq = p - vec3(cx, y0 + sz * 1.4, cz);
          float bite = sdB(cq, vec3(sz, sz * 1.4, sz));
          if (bite < 3.) {                                                     // (the noise only near the break)
          bite += 1.4 * fbm3(p.xz * .4 + p.y * .3);
          vec2 ed = abs(cq.xz) - sz * .8; float sag = .9 * smoothstep(-6., 1., max(ed.x, ed.y));           // the plates droop toward the break
          float fi = floor((p.y + sag + .3) / 4.2);
          float plates = max(abs(mod(p.y + sag + .3, 4.2) - .3) - .38, sdB(cq, vec3(sz * .8, sz * 1.4, sz * .8)) + .8 * noise(p.xz * 1.3) + 3.5 * hash(vec2(fi, c.x + c.y)));
          r.x = max(r.x, -bite); if (plates < r.x && bite < 0.) r = vec2(plates, 2.);
          }
        }
        // broken tops: the last floors torn away along a ragged line, the floors inside left open
        if (h1(c + 61.) > .55) { float cut = ht - 8. - 34. * fbm3(p.xz * .045 + c * 3.) - 10. * noise(p.xz * .3); r.x = max(r.x, p.y - cut); }
        // a few whole floors blown open on one face, the room behind showing
        if (h1(c + 88.) > .4) {
          float fy = floor(hp / 4.2 + 4. + 20. * h1(c + 89.)) * 4.2; vec3 oc = vec3((ft.x + ft.z) * .5 + (h1(c + 90.) - .5) * 20., fy + 2.3, ft.y);
          r.x = max(r.x, -sdB(p - oc, vec3(9. + 8. * h1(c + 91.), 1.8 + 2.4 * step(.5, h1(c + 92.)), 4.)));
        }
      }
      if (hm > 0.) { float d = sdB(p - vec3((fm.x + fm.z) * .5, (ht + hm) * .5, (fm.y + fm.w) * .5), vec3((fm.z - fm.x) * .5, (hm - ht) * .5, (fm.w - fm.y) * .5)); if (d < r.x) r = vec2(d, 4.); }
      return vec3(r, sty);
    }
    // ray vs box: entry and exit (tn > tf: missed)
    vec2 slab(vec3 o, vec3 d, vec3 b0, vec3 b1){
      vec3 ta = (b0 - o) / d, tb = (b1 - o) / d, t0 = min(ta, tb), t1 = max(ta, tb);
      return vec2(max(max(t0.x, t0.y), t0.z), min(min(t1.x, t1.y), t1.z));
    }
    float box(vec3 o, vec3 d, vec3 b0, vec3 b1, out vec3 n){
      vec3 ta = (b0 - o) / d, tb = (b1 - o) / d, t0 = min(ta, tb), t1 = max(ta, tb);
      float tn = max(max(t0.x, t0.y), t0.z), tf = min(min(t1.x, t1.y), t1.z);
      if (tn >= tf || tn <= 0.) return -1.;
      n = tn == t0.x ? vec3(-sign(d.x), 0., 0.) : tn == t0.z ? vec3(0., 0., -sign(d.z)) : vec3(0., -sign(d.y), 0.);
      return tn;
    }
    // march the city: a 2D DDA over the blocks, and inside each block's bounds a sphere trace of its distance field
    float city(vec3 o, vec3 d, float lim, out vec2 cH){
      vec2 cell = floor(o.xz / C), sg = sign(d.xz); vec2 dz = abs(d.xz) + 1e-5;
      vec2 tD = C / dz, nx = (cell + max(sg, 0.)) * C, tM = abs((nx - o.xz) / dz);
      cH = vec2(0.); int budget = 0;
      for (int i = 0; i < 48; i++) {
        if (float(i) > lim) break;
        vec4 fp, ft, fm; float hp, ht, hm; block(cell, fp, hp, ft, ht, fm, hm);
        float top = max(max(hp, ht), hm);
        if (top > 0.) {
          vec2 tb = slab(o, d, vec3(fp.x - 1.5, -5., fp.y - 1.5), vec3(fp.z + 1.5, top + 1., fp.w + 1.5));
          if (tb.x < tb.y && tb.y > 0.) {
            float t = max(tb.x, 0.), amp = smoothstep(520., 200., t);
            for (int j = 0; j < 80; j++) {
              float hd = bmap(o + d * t, cell, amp).x;
              if (hd < .004 * t + .01) { cH = cell; return t; }
              t += hd * .8;
              if (t > tb.y) break;
            }
          }
        }
        float tc = min(tM.x, tM.y);
        if (o.y + d.y * tc > 360. || tc > 3200.) break;
        if (tM.x < tM.y) { tM.x += tD.x; cell.x += sg.x; } else { tM.y += tD.y; cell.y += sg.y; }
      }
      return -1.;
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
    // a drowned room behind a window, ray cast as a box (interior mapping); r = the ray in the facade's frame (along, up, in)
    vec3 room(float u, float y, vec3 r, float RW, float fl, float D, vec2 id, float dl){
      float u0 = floor(u / RW) * RW, y0 = floor(y / fl) * fl; y = clamp(y, y0 + .06, y0 + fl - .46);
      float tu = r.x > 0. ? (u0 + RW - u) / r.x : (u0 - u) / min(r.x, -1e-4);
      float ty = r.y > 0. ? (y0 + fl - .45 - y) / r.y : (y0 + .05 - y) / min(r.y, -1e-4);
      float tw = D / max(r.z, 1e-3), t = max(min(min(tu, ty), tw), 0.);
      vec3 q = vec3(u, y, 0.) + r * t; float hs = hash(id + 3.3); vec3 col;
      if (t == tw) { vec2 bq = vec2(q.x - u0, q.y - y0); col = vec3(.2, .23, .21) * (.7 + .5 * noise(bq * 2. + id));
        col *= 1. - .85 * step(abs(bq.x - RW * (.3 + .4 * hs)), .55) * step(bq.y, 2.2); }
      else if (t == ty && r.y < 0.) { col = vec3(.36, .36, .29) * (.7 + .45 * fbm3(vec2(q.x, q.z) * .8 + id)); col *= 1. - .6 * smoothstep(.55, .7, noise(vec2(q.x, q.z) * 1.3 + id * 5.)); }
      else if (t == ty) col = vec3(.07, .09, .08) * (.7 + .6 * noise(vec2(q.x, q.z) * 3. + id));
      else col = vec3(.16, .18, .17) * (.7 + .4 * noise(vec2(q.z, q.y) * 1.5 + id));
      float li = dl * (exp(-q.z * .25) * .9 + .1) * (t == ty && r.y < 0. ? 1.3 : 1.);
      return mix(col * vec3(.3, .62, .62) * li * 2.6, vec3(.004, .02, .026) * dl, 1. - exp(-t * .1));
    }
    // the seabed over the old road (owner: bumpy, not just the caustics on it): silt banked in low mounds, sand ripples
    // combed by the current (the silted lumps read as holes: owner, removed)
    float bed(vec2 q){
      float h = fbm3(q * .07) * 1.1 + fbm3(q * .45 + 3.) * .38 + fbm3(q * 2.2 + 9.) * .05;
      h += .09 * sin(dot(q, vec2(.95, .3)) * 2.4 + fbm3(q * .25) * 5.) * (.5 + .5 * noise(q * .1));
      return h;
    }
    // ---- what lies on the floor (the live deep, uVar 2; ?deep=0 keeps the earlier boxes) as a distance field, one group per
    // 14 m cell: a piece of facade, rubble, rebar, silt drifted against them. .y: 1 glass/void, 2 concrete, 4 bare steel, 5 silt
    mat2 R2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    float sdRB(vec3 p, vec3 b, float r){ return sdB(p, b - r) - r; }
    vec2 junk(vec3 p){
      vec2 r = vec2(1e9, 2.);
      vec2 ci = floor(p.xz / 14.), cc = (ci + .5) * 14.; float a = hash(ci + 3.1 + uSeed), b = hash(ci + 7.7), e = hash(ci + 12.4);
      vec3 q = p - vec3(cc.x + (b - .5) * 4., 0., cc.y + (e - .5) * 4.); q.xz = R2(a * 31.4) * q.xz;
      float inRoad = step(abs(cc.x), BLV - 4.);
      {
        // the collapse: pieces of facade with their windows still in them, rubble round them, a few bars of rebar
        float k = hash(ci + 23.);
        vec3 fq = q; fq.yz = R2((k - .5) * .5) * fq.yz; fq.xy = R2((e - .5) * .35) * fq.xy;
        vec3 sz = vec3(3. + 3. * b, .35, 2. + 2.5 * e);
        float pc = sdB(fq - vec3(0., .5 + .5 * k, 0.), sz) + .15 * fbm3(fq.xz * 2.);
        float win = sdB(vec3(mod(fq.x + 50., 2.2) - 1.1, fq.y - .5 - .5 * k, mod(fq.z + 50., 2.6) - 1.3), vec3(.65, 1., .8));
        if (a > .35) pc = max(pc, -win);
        r = vec2(pc, 2.);
        for (int i = 0; i < 4; i++) {                            // the rubble
          float fi = float(i); vec3 rq = q - vec3((hash(ci + fi * 1.7) - .5) * 9., 0., (hash(ci + fi * 2.9 + 1.) - .5) * 9.);
          rq.xz = R2(fi * 2.1 + a * 7.) * rq.xz; rq.xy = R2(fi) * rq.xy;
          float sc = .35 + .9 * hash(ci + fi * 4.1);
          float ru = sdRB(rq - vec3(0., sc * .3, 0.), vec3(sc, sc * .6, sc * .8), .06) + .08 * noise(rq.xz * 4.);
          if (ru < r.x) r = vec2(ru, 2.);
        }
        vec3 bq = fq - vec3(sz.x, .5 + .5 * k, 0.); float bi = floor(bq.z / .6); bq.z = mod(bq.z + 60., .6) - .3;
        bq.xy = R2((hash(ci + bi) - .5) * .9) * bq.xy; float bl = .3 + 1.6 * hash(ci + bi + 3.);
        float rb = max(length(bq.yz) - .03, abs(bq.x - bl) - bl); if (hash(ci + bi + 7.) < .5 || abs(fq.z) > sz.z) rb = 1e9;   // rebar out of the broken edge
        if (rb < r.x) r = vec2(rb, 4.);
        r.x += .07 * (noise(p.xz * 3.1 + p.y * 2.) - .5) * (r.y == 2. ? 1. : 0.);   // chipped, pitted concrete
        // silt drifted up against everything: a soft fillet between each piece and the bed, only near the pieces
        float sl = max(p.y + .12, r.x - 1.6), fh = clamp(.5 + .5 * (sl - r.x) / .9, 0., 1.), fd = mix(sl, r.x, fh) - .9 * fh * (1. - fh);
        if (fd < r.x - .005 && fh < .5) r.y = 5.; r.x = min(r.x, fd);
      }
      return r;
    }
    float traceJunk(vec3 o, vec3 d, float tmax, out float jm){
      float top = uVar == 2. ? 5. : 4.; jm = 0.;
      float t0 = 0., t1 = tmax;
      if (o.y > top) { if (d.y >= 0.) return -1.; t0 = (o.y - top) / -d.y; }
      if (d.y > 0.) t1 = min(t1, (top - o.y) / d.y);
      float t = t0;
      for (int i = 0; i < 110; i++) {
        if (t > t1) break;
        vec3 q = o + d * t; vec2 h = junk(q);
        if (h.x < .003 * t + .01) { jm = h.y; return t; }
        vec2 cf = fract(q.xz / 14.) * 14., ex = vec2(d.x > 0. ? 14. - cf.x : cf.x, d.z > 0. ? 14. - cf.y : cf.y) / max(abs(d.xz), 1e-4);
        float st = min(ex.x, ex.y);
        t += min(h.x * .9, st + .03);
      }
      return -1.;
    }
    void main(){
      vec2 p = px(); float W = uR.x, H = uR.y;
      vec2 s = vec2(p.x - W * .5, H * .5 - p.y) / (H * .5) * tan(uFov * .5);
      vec3 d = normalize(uF + uRt * s.x + uUp * s.y), o = uO; float pxw = 2. * tan(uFov * .5) / H;
      vec2 cH; float tHit = city(o, d, 47., cH); float part = tHit > 0. ? 1. : 0.;
      // what was left in the road: cars and a bus or two, silted over, some on their sides
      float carT = 1e9; vec3 carN = vec3(0.); float jm = -1.;
      if (uVar > .5) {
        float tj = traceJunk(o, d, tHit > 0. ? tHit : 600., jm);
        if (tj > 0.) { vec3 jp = o + d * tj; float e = .01 + tj * .001;
          carT = tj; carN = normalize(vec3(junk(jp + vec3(e, 0., 0.)).x - junk(jp - vec3(e, 0., 0.)).x, junk(jp + vec3(0., e, 0.)).x - junk(jp - vec3(0., e, 0.)).x,
                                           junk(jp + vec3(0., 0., e)).x - junk(jp - vec3(0., 0., e)).x)); }
      } else
      for (int i = 0; i < 18; i++) {
        float fi = float(i), zc = floor(o.z / 22.) * 22. + 20. + fi * 22., hc = hash(vec2(fi + floor(o.z / 22.), 4.4 + uSeed));
        if (hc < .25) continue;
        float xc = (hash(vec2(fi, 9.1 + floor(o.z / 22.))) - .5) * 60., bus = step(.9, hc), side = step(.8, hc) * (1. - bus);
        vec3 sz = bus > .5 ? vec3(2.6, 3.2, 12.) : vec3(1.9, 1.5, 4.6); if (side > .5) sz = vec3(1.5, 1.9, 4.6);
        if (hash(vec2(fi, 2.2)) > .6) sz = sz.zyx;
        vec3 nn; float tc = box(o, d, vec3(xc, -.3, zc) - vec3(sz.x, 0., sz.z) * .5, vec3(xc, -.3, zc) + vec3(sz.x * .5, sz.y, sz.z * .5), nn);
        if (tc > 0. && tc < carT) { carT = tc; carN = nn; }
      }
      vec3 nH = vec3(0.);
      if (carT < 1e8 && (tHit < 0. || carT < tHit)) { tHit = carT; nH = carN; part = 4.; }
      float tF = d.y < 0. ? -o.y / d.y : 1e9;
      if (tF < 1e8 && (tHit < 0. || tF < tHit)) { tHit = tF; nH = vec3(0., 1., 0.); part = 3.; }
      vec3 med = medium(d), c;
      float tS = d.y > 0. ? (SURF - o.y) / d.y : 1e9;
      float sig = .0062 * (1. - .55 * smoothstep(.05, .95, d.y));
      if (tHit > 0. && (o.y + d.y * tHit) < SURF) {
        vec3 hp = o + d * tHit, n = nH; float y = hp.y;
        float dl = exp(-(SURF - y) * .0075), ca = caust(hp);
        vec3 alb; float sh = 1., ao = 1., mat = 0., sty = 0.; vec3 L = normalize(vec3(uSunD.x * 2.4, uSunD.y, uSunD.z * 2.4));
        if (part > 3.5 && jm >= 0.) {
          // the things on the floor: paint gone dull under a crust, glass dark, concrete pale, rubber black; silt on every top
          vec3 jc = jm == 5. ? vec3(.22, .23, .18) * (.75 + .5 * noise(hp.xz * .9)) : jm == 1. ? vec3(.015, .03, .035) : jm == 2. ? vec3(.36, .35, .31) : jm == 3. ? vec3(.06, .06, .06) : jm == 4. ? vec3(.2, .19, .17)
                  : mix(vec3(.3, .14, .1), vec3(.18, .24, .26), hash(floor(hp.xz / 14.) + 5.));
          jc *= .7 + .5 * noise(hp.xz * 6. + hp.y * 3.);
          jc = mix(jc, vec3(.13, .17, .1), smoothstep(.55, .8, fbm3(hp.xz * 1.5 + hp.y)) * .6 * (1. - step(.5, jm) * step(jm, 1.5)));   // weed and crust
          alb = mix(jc, vec3(.4, .4, .33) * (.8 + .4 * noise(hp.xz * 5.)), smoothstep(.55, .9, n.y) * .9);
          ao = .55 + .45 * smoothstep(0., 1.2, hp.y); alb *= 1.5;      // dark where it sits in the silt
        }
        else if (part > 3.5) alb = mix(vec3(.12, .13, .12), vec3(.26, .26, .2), smoothstep(.3, .9, n.y + fbm3(hp.xz * .8) * .4));
        else if (part > 2.5) { float sr = noise(hp.xz * vec2(.9, .25)) * .6 + fbm3(hp.xz * .05) * .8; alb = vec3(.20, .21, .17) * (.7 + .5 * sr);
          float eb = .06 + tHit * .002, b0 = bed(hp.xz);
          n = normalize(vec3(-(bed(hp.xz + vec2(eb, 0.)) - bed(hp.xz - vec2(eb, 0.))) / (2. * eb), 1., -(bed(hp.xz + vec2(0., eb)) - bed(hp.xz - vec2(0., eb))) / (2. * eb)));
          alb *= .85 + .4 * smoothstep(.3, 1.1, b0);                        // the crests paler, fine silt; the hollows darker
          ao = .55 + .45 * smoothstep(.2, .9, b0); }
        if (part > .5 && part < 1.5) {
          // the facade: the normal from the field, shadows and occlusion from the field too, so every recess, slab and pier
          // shades the wall the way the light really falls from the surface
          float amp = smoothstep(520., 200., tHit), e = .015 + tHit * .0004;
          vec3 b = bmap(hp, cH, amp); mat = b.y; sty = b.z;
          n = normalize(vec3(bmap(hp + vec3(e, 0., 0.), cH, amp).x - bmap(hp - vec3(e, 0., 0.), cH, amp).x,
                             bmap(hp + vec3(0., e, 0.), cH, amp).x - bmap(hp - vec3(0., e, 0.), cH, amp).x,
                             bmap(hp + vec3(0., 0., e), cH, amp).x - bmap(hp - vec3(0., 0., e), cH, amp).x));
          if (amp > .01) {
            float st = .05;
            for (int k = 0; k < 18; k++) { float h = bmap(hp + n * .02 + L * st, cH, amp).x; sh = min(sh, clamp(5. * h / st, 0., 1.)); st += clamp(h, .08, 1.5); if (st > 14.) break; }
            sh = mix(1., sh, amp);
            float oc = 0.;
            for (int k = 1; k <= 4; k++) { float hh = .25 * float(k) * float(k); oc += (hh - bmap(hp + n * hh, cH, amp).x) / hh; }
            ao = mix(1., clamp(1. - oc * .28, 0., 1.), amp);
          }
          vec3 tg = abs(n.x) > abs(n.z) ? vec3(0., 0., 1.) : vec3(1., 0., 0.); float u = dot(hp, tg);
          vec3 wall = mat == 5. ? vec3(.38, .35, .3) : sty > .5 ? (mat == 3. ? vec3(.34, .36, .35) : vec3(.27, .31, .31)) : mix(vec3(.34, .34, .31), vec3(.26, .28, .29), h1(cH + 7.));
          if (mat == 4.) wall = vec3(.25, .26, .25);
          alb = wall;
          // far off, the relief has faded: paint the windows instead (averaged where a bay is under a few pixels)
          if (amp < .99 && mat != 4.) {
            float bay = mat == 5. ? 5. : sty > .5 ? 1.5 : 3.2, fl = mat == 5. ? 4.6 : sty > .5 ? 3.7 : 4.2;
            vec2 g = fract(vec2(u / bay, y / fl)); float fw = tHit * pxw / max(abs(dot(d, n)), .15);
            float win = step(.18, g.x) * step(g.x, .82) * step(.26, g.y) * step(g.y, .84);
            win = mix(.35, win, smoothstep(.45, .1, fw / bay));
            alb = mix(alb, vec3(.06, .13, .14) * (.7 + .6 * hash(floor(vec2(u / bay, y / fl)) + cH)), win * (1. - amp) * (1. - step(.5, n.y)));
          }
          // crust at the scale of a hand, weed and silt thick low down, streaks hanging off the slabs, coral on the low walls
          alb *= .72 + .55 * noise(vec2(u, y) * 5.) * (.6 + .4 * noise(vec2(u, y) * 17.));
          float gr = fbm(vec2(u, y) * .06 + cH) * 1.3 - smoothstep(5., 140., y) * .85 + .25;
          alb = mix(alb, vec3(.11, .15, .07), clamp(gr, 0., 1.) * .8);
          float cor = smoothstep(.72, .8, noise(vec2(u, y) * 1.6 + cH)) * clamp(gr * 1.4, 0., 1.);
          alb = mix(alb, mix(vec3(.55, .3, .24), vec3(.62, .55, .4), hash(floor(vec2(u, y) * 1.6))), cor * .7);
          alb = mix(alb, alb * .5, smoothstep(.5, .85, fbm(vec2(u * .45, y * .015) + cH * 2.)) * .6);
          if (uVar == 2.) {
            float bayD = sty > .5 ? 1.5 : 3.2, flD = sty > .5 ? 3.7 : 4.2, cu = floor(u / bayD);
            float drip = smoothstep(.45, .8, noise(vec2(u * 2.6, y * .05 + hash(vec2(cu, 1.) + cH) * 9.))) * (.5 + .5 * smoothstep(.0, .6, fract(y / flD)));
            alb *= 1. - .45 * drip;                                                                                         // dark runs down from each sill
            float rs = smoothstep(.6, .85, noise(vec2(u * 1.3 + 3., y * .07))) * step(.55, hash(vec2(cu, floor(y / flD)) + cH * 1.7));
            alb = mix(alb, vec3(.3, .17, .09) * (.7 + .5 * noise(vec2(u, y) * 8.)), rs * .55);                               // rust bleeding from the rebar
            float sp = smoothstep(.68, .74, fbm3(vec2(u, y) * .35 + cH * 4.));
            alb = mix(alb, vec3(.17, .17, .16) * (.6 + .8 * noise(vec2(u, y) * 14.)), sp * .8);                             // spalled: the aggregate showing
          }
          alb = mix(alb, vec3(.42, .42, .34) * (.8 + .4 * noise(hp.xz * 4.)), smoothstep(.6, .95, n.y) * .85);   // silt settled on every top
          part = 1.;
        }
        float lit = part > 3.5 ? (jm >= 0. ? .1 + 1.9 * max(dot(n, L), 0.) : 1.) : part > 2.5 ? .12 + 2.3 * max(dot(n, L), 0.) - .5 * max(dot(n, vec3(-L.x, 0., -L.z)), 0.) : max(dot(n, L), 0.) * .85 + .15 * max(n.y, 0.);
        float skyl = part > 3.5 ? (jm >= 0. ? ao * (.55 + .45 * n.y) : 1.) : part > 2.5 ? ao : .62 + .5 * smoothstep(-.3, 1., n.y);
        float aoh = part > 2.5 ? 1. : .4 + .6 * smoothstep(0., 60., y);
        c = alb * (skyl * dl * vec3(.22, .55, .58) * ao + lit * sh * dl * vec3(.55, .85, .78) * (.3 + 1.7 * ca) + (part == 1. ? vec3(.11, .25, .26) * dl * (.4 + .6 * ao) * (1. - .6 * max(n.y, 0.)) : vec3(0.))) * aoh * (part == 1. ? 2.1 : 1.6);
        // the glass at the back of each window: the water's light mirrored (each pane a hair off true), the room behind it
        // when the pane is gone or the glass is clear enough to see through
        if (part == 1. && (mat == 1. || mat == 0. && sty > .5 && tHit > 520.)) {
          vec3 tg = abs(n.x) > abs(n.z) ? vec3(0., 0., 1.) : vec3(1., 0., 0.); float u = dot(hp, tg);
          float bay = sty > .5 ? 1.5 : 3.2, fl = sty > .5 ? 3.7 : 4.2; vec2 gi = floor(vec2(u / bay, y / fl));
          float brk = step(.55, h1(cH + 61.)) * smoothstep(250., 120., abs(y - 140.)) * 0.;
          float gone = step(uVar == 2. ? .7 : .86, hash(gi + cH * 3.1));
          vec3 pn = normalize(n + (tg * (hash(gi + 2.2) - .5) * .08 + vec3(0., 1., 0.) * (hash(gi + 5.5) - .5) * .05));
          vec3 rd = reflect(d, pn); float cs = max(dot(-d, pn), 0.);
          float fres = (.04 + .96 * pow(1. - cs, 5.)) * (1. - gone);
          float film = clamp(fbm3(vec2(u, y) * .3 + cH) * 1.2 - smoothstep(10., 120., y) * .7, 0., 1.) * (1. - gone);
          if (uVar == 2.) film = clamp(film + .45 + .5 * noise(vec2(u * 3., y * .12)) - .3, 0., 1.) * (1. - gone);   // b: every pane crusted, streaked
          vec3 rc = medium(rd) * (1. + 2.5 * smoothstep(.55, .95, rd.y)) + vec3(.6, .75, .6) * pow(max(dot(rd, uSunD), 0.), 60.) * 2.5 * dl;
          vec3 inside = room(u, y, vec3(dot(d, tg), d.y, -dot(d, n)), sty > .5 ? 6. : 6.4, fl, 5. + 6. * h1(cH + 12.), floor(vec2(u / 6.4, y / fl)) + cH * 7., dl);
          vec3 gc = fres * rc * (uVar == 2. ? 2.6 : 4.) * (1. - film * .6) * sh + (1. - fres) * (inside * (gone > .5 ? 1. : .5) + vec3(.05, .14, .15) * dl * (1. - gone) * (.6 + .8 * hash(gi + 4.)));
          c = gc * ao * aoh * 1.3;
        }
        c = mix(med, c, exp(-tHit * sig * vec3(1.45, 1., .92)));
      } else if (d.y > 0.) {
        vec3 sp = o + d * tS; float ct = d.y;
        float win = smoothstep(.6, .72, ct);
        float rip = ripples(sp.xz), rip2 = ripples(sp.xz * 2.7 + 11.);
        vec3 sky = mix(vec3(.95, .5, .26), vec3(1.05, .78, .52), smoothstep(.69, 1., ct));
        float sn = max(dot(d, uSunD), 0.);
        sky += vec3(2.4, 1.9, 1.3) * pow(sn, 300.) * (.6 + 1.2 * rip) + vec3(1., .7, .4) * pow(sn, 25.) * .55;
        vec3 cs = mix(medium(reflect(d, vec3(0., -1., 0.))) * .6, sky * (.65 + .35 * rip + .2 * rip2), win);
        cs += vec3(.7, .6, .45) * smoothstep(.6, .655, ct) * (1. - smoothstep(.655, .7, ct)) * .3;
        if (tHit > 0. && uVar == 2.) {
          // ?deep=b: the tops that stand out of the water, seen up through the surface: solid against the bright air, never
          // see-through; dark backlit concrete, their windows, rust, a lit edge where they face the sun, wobbled by the ripples
          vec3 hp = o + d * tHit; hp.xz += (vec2(rip, rip2) - .5) * 1.6;
          float e = .05 + tHit * .001; vec3 b0 = bmap(hp, cH, 0.);
          vec3 n = normalize(vec3(bmap(hp + vec3(e, 0., 0.), cH, 0.).x - b0.x, bmap(hp + vec3(0., e, 0.), cH, 0.).x - b0.x, bmap(hp + vec3(0., 0., e), cH, 0.).x - b0.x));
          vec3 tg = abs(n.x) > abs(n.z) ? vec3(0., 0., 1.) : vec3(1., 0., 0.); float u = dot(hp, tg), y = hp.y;
          float bay = b0.z > .5 ? 1.5 : 3.2, fl = b0.z > .5 ? 3.7 : 4.2; vec2 g = fract(vec2(u / bay, y / fl)), gi = floor(vec2(u / bay, y / fl));
          float wn = step(.18, g.x) * step(g.x, .82) * step(.26, g.y) * step(g.y, .84) * (1. - step(.5, abs(n.y)));
          vec3 tc = vec3(.11, .1, .085) * (.6 + .7 * fbm3(vec2(u, y) * .4 + cH));
          tc = mix(tc, vec3(.16, .09, .05), smoothstep(.55, .8, noise(vec2(u * 1.5, y * .06) + cH)) * .7);                 // rust runs
          tc = mix(tc, vec3(.015, .015, .02) + vec3(.16, .12, .08) * step(.9, hash(gi + cH)) , wn * .85);                  // windows; a few blown through
          tc += vec3(.55, .4, .25) * pow(max(dot(n, normalize(vec3(uSunD.x, .3, uSunD.z))), 0.), 3.) * .35;                 // lit side
          cs = mix(cs, tc * (.75 + .5 * rip), win);
        } else if (tHit > 0.) cs = mix(cs, vec3(.03, .06, .07) * (.7 + .6 * rip), .8);
        c = mix(med, cs, tHit > 0. && uVar == 2. ? max(exp(-tS * sig * .9), .72 * win) : exp(-tS * sig * .9));
      } else c = med;
      vec2 v = p - uSunS; float an = atan(v.x, v.y), r = length(v) / H;
      float shf = smoothstep(.5, .95, fbm3(vec2(an * 6. + uSeed, 1.3)) * .55 + fbm3(vec2(an * 19. + uSeed * 1.7, 4.2)) * .6);
      float tt = tHit > 0. ? tHit : min(tS, 700.);
      c += vec3(.14, .3, .27) * shf * (1. - exp(-tt * .005)) * exp(-r * 1.3) * .8;
      gl_FragColor = vec4(tone(c * 1.3) + dith(), 1.);
    }`,
    draw({ gl, u, w, h, K, x, seed }) {
      // the camera: in the boulevard, 20 m up, looking down it and up toward the surface
      const V = new URLSearchParams(location.search).get("deep") === "0" ? 0 : 2;   // b is the live deep (owner, Dec 6: "push"); ?deep=0 = the earlier one
      const phone = w < 700, pitch = (phone ? 19 : 24) * Math.PI / 180, yaw = (phone ? -9 : 7) * Math.PI / 180, fov = (phone ? 76 : 66) * Math.PI / 180;
      gl.uniform1f(u("uVar"), V);
      const F = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
      const Rt = [Math.cos(yaw), 0, -Math.sin(yaw)], Up = [F[1] * Rt[2] - F[2] * Rt[1], F[2] * Rt[0] - F[0] * Rt[2], F[0] * Rt[1] - F[1] * Rt[0]];
      // the sun at 55° in the air, ahead and to the right; under water it's bent toward straight up
      const ea = 55 * Math.PI / 180, za = Math.asin(Math.cos(ea) / 1.333), az = yaw + .5;
      const sd = [Math.sin(za) * Math.sin(az), Math.cos(za), Math.sin(za) * Math.cos(az)];
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], tf = Math.tan(fov / 2);
      const sz = dot(sd, F), ss = [w / 2 + dot(sd, Rt) / sz / tf * h / 2, h / 2 - dot(sd, Up) / sz / tf * h / 2];
      gl.uniform3f(u("uO"), phone ? -22 : -6, 20, 40 + (Math.round(seed) % 9) * 80); gl.uniform3f(u("uF"), ...F); gl.uniform3f(u("uRt"), ...Rt); gl.uniform3f(u("uUp"), ...Up);
      gl.uniform1f(u("uFov"), fov); gl.uniform3f(u("uSunD"), ...sd); gl.uniform2f(u("uSunS"), ...ss);
      // the towers are a heavy shader: draw it in strips, flushed one by one, so a phone's GPU watchdog never sees one long draw
      // (Dec 6: 8 strips with flush() wasn't enough on the owner's device, deep showed only the gradient. flush() only
      // hints; finish() makes each strip its own GPU job. strips sized by pixels, ~40k each: 33 on a phone, ~130 on a 2x desktop)
      const cw = gl.drawingBufferWidth, chh = gl.drawingBufferHeight, n = Math.max(8, Math.min(chh, Math.ceil(cw * chh / 40000))); gl.enable(gl.SCISSOR_TEST);
      for (let i = 0; i < n; i++) { const y0 = Math.floor(chh * i / n), y1 = Math.floor(chh * (i + 1) / n); gl.scissor(0, y0, cw, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); if (gl.isContextLost()) break; }
      gl.disable(gl.SCISSOR_TEST); x.drawImage(gl.canvas, 0, 0);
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
     NASA's Black Marble (VIIRS, 2012) for the night side, the "LARGEST" Earth (SVS) for the day side and its clouds; round
     the visitor a detailed patch of each (sky/earth/nJII.jpg Black Marble, dJII.jpg NASA Blue Marble Next Generation
     with topography, May 2004, open sea flattened to one colour; 30° tiles, 2250 px; all public domain); a thin blue limb, the green airglow line, patches of the lights already gone dark.
     satellites: one derelict up close catching the sun, a debris field of glints, and a few crawling across (animated) */
  const tex = (gl, unit, bm) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bm); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  let orbitTex = null, orbitPatch = {}, orbitMoon = null;
  // the camera in the planet's frame (units: Earth radii): above lat0/lon0, heading north, pitched down
  const orbitCam = (w, h, place, sunv) => {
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
    const sun = sunv || sh.map((v, i) => v * Math.cos(sEl) + up[i] * Math.sin(sEl));   // the real Sun when it's given (owner, Dec 6: day where it's day); the staged dawn otherwise
    const dir = (sx, sy) => { const a = (sx - w / 2) / (h / 2), b = (h / 2 - sy) / (h / 2), r = Math.hypot(a, b), th = 2 * Math.atan(r * tq);
      if (r < 1e-9) return F.slice(); const sn = Math.sin(th) / r; return F.map((v, i) => v * Math.cos(th) + (Rt[i] * a + Up[i] * b) * sn); };
    // and back: a direction to a screen point (null if behind)
    const proj = v => { const z = v[0] * F[0] + v[1] * F[1] + v[2] * F[2], X = v[0] * Rt[0] + v[1] * Rt[1] + v[2] * Rt[2], Y = v[0] * Up[0] + v[1] * Up[1] + v[2] * Up[2];
      const hy = Math.hypot(X, Y); if (z < -.9) return null; const r = Math.tan(Math.atan2(hy, z) / 2) / tq; return hy < 1e-9 ? [w / 2, h / 2] : [w / 2 + X / hy * r * h / 2, h / 2 - Y / hy * r * h / 2]; };
    const hits = d => { const b = O[0] * d[0] + O[1] * d[1] + O[2] * d[2], c = O[0] * O[0] + O[1] * O[1] + O[2] * O[2] - 1.012; return b * b - c > 0 && b < 0; };
    return { fov, O, F, Rt, Up, sun, dir, proj, hits, tq };
  };
  // the detailed patch: the 2x2 block of 30° tiles round the visitor, fetched once, put together, uploaded (by draw). night = Black
  // Marble 2012 (n), day = Blue Marble NG May 2004 (d); each kind on its own, so a failed one doesn't stop the other.
  // by day a second copy blurred to the global day texture's resolution (60° of it is 341 px) gives the detail's base.
  // started by sky.js as soon as the visitor's place is known (prefetch), so the first paint already has it
  const orbitFetch = (pl, sunv, base, A, emit) => {
    const ci = Math.floor((pl.lon + 180) / 30 - .5), rj = Math.max(0, Math.min(4, Math.floor((90 - (pl.lat - 6)) / 30 - .5))), key = ci + "," + rj;
    if (!((pl.sure || pl.timed) && orbitPatch.key !== key && !orbitPatch.busy)) return orbitPatch.p || Promise.resolve();   // only once the place is known (or given up on): a guess fetched the wrong tiles first
    const P = orbitPatch = { key, busy: sunv ? 2 : 1, b: [(ci * 30 - 180) * Math.PI / 180, (90 - rj * 30) * Math.PI / 180, Math.PI / 3, Math.PI / 3] };
    const block = k => Promise.all([[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => { const i = ((ci + a) % 12 + 12) % 12, j = rj + b;
      return fetch(base + "earth/" + k + j + String(i).padStart(2, "0") + ".jpg").then(r => r.ok ? r.blob() : Promise.reject()).then(b2 => createImageBitmap(b2)); }))
      .then(bm => { const cv = document.createElement("canvas"); cv.width = cv.height = 4096; const c2 = cv.getContext("2d");
        bm.forEach((m, k2) => { c2.drawImage(m, (k2 % 2) * 2048, (k2 >> 1) * 2048, 2048, 2048); m.close && m.close(); }); return cv; });
    let fin; P.p = new Promise(f => { fin = f; });
    const done = () => { P.busy--; if (P === orbitPatch) emit(); if (!P.busy) fin(); };
    block("n").then(cv => { P.cv = cv; }).catch(() => {}).then(done);
    if (sunv) block("d").then(cv => { const lo = document.createElement("canvas"); lo.width = lo.height = 512; const c3 = lo.getContext("2d");
      c3.imageSmoothingQuality = "high";
      // 4096 → 1024 → 341 (the global's texel) → 512 to keep it a power of two; halving first so the downscale averages
      const mid = document.createElement("canvas"); mid.width = mid.height = 1024; const cm = mid.getContext("2d"); cm.imageSmoothingQuality = "high"; cm.drawImage(cv, 0, 0, 1024, 1024);
      const sm = document.createElement("canvas"); sm.width = sm.height = 341; const cs = sm.getContext("2d"); cs.imageSmoothingQuality = "high"; cs.drawImage(mid, 0, 0, 341, 341);
      c3.drawImage(sm, 0, 0, 512, 512); P.dcv = cv; P.dlo = lo;
      // the patch's open-sea colour in the global day texture: the median of its pixels where the patch is open sea
      // (far enough from land that the 20 km blur hasn't reached) and no cloud
      try { const G = A.day, gw = G.width, gh = G.height, n = Math.round(gw / 6), x0 = (((ci * 30) % 360 + 360) % 360) / 360 * gw, y0 = rj * 30 / 180 * gh;
        const gc = document.createElement("canvas"); gc.width = gc.height = n; const cg = gc.getContext("2d");
        cg.drawImage(G, -x0, -y0); cg.drawImage(G, gw - x0, -y0);
        const gd = cg.getImageData(0, 0, n, n).data, md = cs.getImageData(0, 0, 341, 341).data, v = [[], [], []];
        for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) { const m = (Math.min(340, Math.round(yy * 341 / n)) * 341 + Math.min(340, Math.round(xx * 341 / n))) * 4, o = (yy * n + xx) * 4;
          if (Math.abs(md[m] - 52) + Math.abs(md[m + 1] - 107) + Math.abs(md[m + 2] - 130) > 9 || gd[o] + gd[o + 1] + gd[o + 2] > 360) continue;
          v[0].push(gd[o]); v[1].push(gd[o + 1]); v[2].push(gd[o + 2]); }
        if (v[0].length > 30) P.sea = v.map(a => (a.sort((p, q) => p - q), a[a.length >> 1] / 255)); } catch (e) {}
    }).catch(() => {}).then(done);
    return orbitPatch.p;
  };
  const orbitSunv = sky => { if (!new URLSearchParams(location.search).has("orbitlive") || !sky || !sky.astro) return null;
    const t = sky.astro(sky.now(), 0, 0), R = Math.PI / 180, la = t.sun.dec * R, lo = (t.sun.ra - t.lst) * R;
    return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; };
  S.orbit = {
    prefetch: ({ place, base, SA, emit, sky }) => orbitFetch(place, orbitSunv(sky), base, SA, emit),
    assets: { night: "earth-night.jpg", day: "earth-day.jpg" }, place: 1, stars: 1,
    fs: `
    uniform vec3 uO, uF, uRt, uUp, uSun; uniform float uFov; uniform sampler2D uNight, uDay, uPatch, uDayP, uDayL; uniform float uTex, uHasP, uHasD; uniform vec4 uPB; uniform vec3 uSeaC;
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
        vec2 pu = vec2(mod(l.x - uPB.x + 6.2831853, 6.2831853) / uPB.z, (uPB.y - l.y) / uPB.w);
        float pe = smoothstep(0., .04, pu.x) * smoothstep(1., .96, pu.x) * smoothstep(0., .04, pu.y) * smoothstep(1., .96, pu.y);
        if (uHasP > .5 && pe > 0.) nt = mix(nt, texture2D(uPatch, pu).rgb, pe);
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
        // the same patch by day (Blue Marble NG, May 2004, 1.5 km a pixel, its open sea made one flat colour): only its
        // detail goes in, the sharp picture minus itself blurred to the global day texture's ~20 km, added to the global
        // texture at the contrast the two pictures have against each other (global ≈ .8 × Blue Marble + haze, fitted on
        // clear land). the colours, the coast haze and the weather stay the global texture's, so the patch has no edge
        // to match; under the clouds the ground's detail fades out. (a ratio instead of a difference turned small
        // islands orange: tiny land in a blurred sea divides by the sea)
        // open water in the patch (where it's the flat sea colour, 52,107,130) also gets the global texture's coastal
        // blur taken out: at 20 km a pixel the coast bleeds a pale band into the sea and the sea is blotchy close up, so
        // there the colour is pulled to this patch's own open-sea colour (uSeaC, read off the global texture), keeping a
        // quarter of its variation and all of whatever is brighter in both red and blue than the sea (cloud, haze, glint)
        vec3 dd = dy;
        if (uHasD > .5 && pe > 0. && mu > -.05) {
          vec3 ph = texture2D(uDayP, pu).rgb;
          dd = max(dy + (ph - texture2D(uDayL, pu).rgb) * vec3(.85, .8, .74) * pe * (1. - cloud), 0.);
          float wt = 1. - smoothstep(.03, .09, length(ph - vec3(.204, .42, .51)));
          float cw = smoothstep(.02, .16, min(dy.r - uSeaC.r, dy.b - uSeaC.b));
          dd = mix(dd, mix(uSeaC, dy, max(cw, .25)), wt * pe);
        }
        vec3 day = dd * vec3(1.05, .97, .92) * pow(max(mu, 0.), .7) * 2.4;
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
      // the real Sun (owner, Dec 6: "if it's day, it's going to be day on the globe"): the subsolar point now, in the planet's
      // frame (x toward 0°N 0°E, z north). owner (Dec 6, later): too slow, back to always night with the staged dawn on
      // the right; the real Sun and the daytime tiles only with ?orbitlive
      const sunv = orbitSunv(sky);
      window.__orbitSun = sunv;
      const cam = orbitCam(w, h, place, sunv);
      if (!orbitTex && A.night && A.day) orbitTex = [tex(gl, 0, A.night), tex(gl, 1, A.day)];
      if (orbitTex) window.__orbitLit = true;   // the overlay's satellites wait for this: they came in over an empty black sky before the Earth
      gl.uniform1i(u("uNight"), 0); gl.uniform1i(u("uDay"), 1); gl.uniform1i(u("uPatch"), 2); gl.uniform1i(u("uDayP"), 3); gl.uniform1i(u("uDayL"), 4); gl.uniform1f(u("uTex"), orbitTex ? 1 : 0);
      orbitFetch(place, sunv, base, A, emit);
      if (orbitPatch.cv && !orbitPatch.up) { tex(gl, 2, orbitPatch.cv); orbitPatch.up = true; orbitPatch.cv = 1; }
      if (orbitPatch.dcv && !orbitPatch.dup) { tex(gl, 3, orbitPatch.dcv); tex(gl, 4, orbitPatch.dlo); orbitPatch.dup = true; orbitPatch.dcv = orbitPatch.dlo = 1; }
      gl.uniform1f(u("uHasP"), orbitPatch.up ? 1 : 0); gl.uniform1f(u("uHasD"), orbitPatch.dup ? 1 : 0); gl.uniform3f(u("uSeaC"), ...(orbitPatch.sea || [.16, .41, .49])); if (orbitPatch.b) gl.uniform4f(u("uPB"), ...orbitPatch.b);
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
      // (owner, Dec 13: it should move) it drifts and turns on the animated overlay in init(); the picture only keeps it for reduced motion
      const phone = w < 700, sx = w * (phone ? .72 : .52), sy = h * (phone ? .25 : .16), sc = (phone ? .42 : .72) * Math.min(1.25, Math.max(.8, w / 1440 * 1.1));
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) satellite(x, sx, sy, sc, r);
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
        // the derelict: drawn into its own sprite every ~120 ms as it turns (yaw, a slow wobble, its loose panel spinning faster),
        // the sprite slides every frame. it crosses the view in ~6 min, left to right, and comes back in from the left
        const D = { cv: document.createElement("canvas"), t: 0, last: -1, sc: 1, s: 0 };
        const sprite = () => { const ph = W < 700, sc = (ph ? .42 : .72) * Math.min(1.25, Math.max(.8, W / 1440 * 1.1)), R = Math.ceil(230 * sc + 12);
          if (D.cv.width !== 2 * R * k) { D.cv.width = D.cv.height = 2 * R * k; } D.R = R; D.sc = sc;
          const c = D.cv.getContext("2d"); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 2 * R, 2 * R);
          satellite(c, R, R, sc, rng(4242), -.5 + D.t * .045, .35 + .07 * Math.sin(D.t * .11), .18 + .05 * Math.sin(D.t * .07 + 1), D.t); };
        let t0 = performance.now();
        const fr = t => { const dt = Math.min(.1, (t - t0) / 1000); t0 = t; const x = cv.getContext("2d"); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
          if (!cam || cam.w !== W || cam.h !== H) { cam = orbitCam(W, H, (window.SKYPIC && SKYPIC.place && window.__orbitPlace) || { lat: 42, lon: 23 }, window.__orbitSun); cam.w = W; cam.h = H; }
          if (!window.__orbitLit) { t0 = t; return requestAnimationFrame(fr); }
          D.t += dt; if (D.t - D.last > .12 || D.last < 0) { sprite(); D.last = D.t; }
          { const ph = W < 700, span = W + 2 * D.R, x0 = W * (ph ? .72 : .52) + D.R, px = (x0 + D.t * span / 360) % span - D.R, py = H * (ph ? .25 : .16) + Math.sin(D.t * .02) * H * .015 + (px - W * .5) * .025;
            if (!cam.hits(cam.dir(px, py))) x.drawImage(D.cv, px - D.R, py - D.R, 2 * D.R, 2 * D.R); }
          sats.forEach((s, i) => { s.x += s.vx * dt; s.y += s.vy * dt; s.ph += dt;
            if (s.x < -20 || s.x > W + 20) sats[i] = spawn();
            if (cam.hits(cam.dir(s.x, s.y))) return;                         // behind the planet: hidden
            const fl = Math.pow(Math.max(0, Math.sin(s.ph * 6.2832 / s.fl)), 40) * 2.5, a = Math.min(1, s.a * (.55 + fl)), rad = .6 + fl * .55;   // smaller (owner, Dec 13: the blinking lights were too big; was 1.1 + fl * 1.6)
            const g = x.createRadialGradient(s.x, s.y, 0, s.x, s.y, rad * 2.5); g.addColorStop(0, `rgba(255,244,228,${a})`); g.addColorStop(.35, `rgba(255,236,210,${a * .45})`); g.addColorStop(1, "rgba(255,236,210,0)");
            x.fillStyle = g; x.fillRect(s.x - rad * 2.5, s.y - rad * 2.5, rad * 5, rad * 5); });
          requestAnimationFrame(fr); };
        requestAnimationFrame(fr);
      });
    }
  };

  // a derelict satellite seen from a little above, lit from the right: a foil-wrapped bus, two solar wings (one snapped
  // and drifting off), a dish, a boom. drawn in 2D in its own little 3D frame so the faces foreshorten properly
  function satellite(x, cx, cy, sc, r, yaw = -.5, pit = .35, rol = .18, tt = 0) {
    const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), cr = Math.cos(rol), sr = Math.sin(rol);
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
    x.save(); const [tu, tv] = P([120, 14, -8]); x.translate(tu, tv); x.rotate(.7 + tt * .3); x.fillStyle = "rgb(30,40,74)"; x.fillRect(-9 * sc, -12 * sc, 18 * sc, 24 * sc);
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
      float up = u < AX ? 1.2 - u / AX * .2 : 1.1 - (u - AX) / (RV * PI * .5) * .45;
      float rib = abs(fract(z / 5.) - .5) * 5.;
      return clamp(up + (fbm3(vec2(z * .06, u * .09) + side * 7.) - .5) * 1.8 + smoothstep(1.4, .2, rib) * .5, 0., 1.);
    }
    // the sun through the roof at a point: 1 in the open, less behind iron and vines
    float trans(vec3 p){
      vec2 sh = shell(p, uSunD); vec3 q = p + uSunD * sh.x;
      float ir = iron(q.z, sh.y, .05);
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
        float deep = 1. - fl * .2;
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
            float a = 1.5708 + (h4 - .5) * 2.8 + (h4 > .86 ? 3.1416 : 0.);
            vec2 r = vec2(cos(a), sin(a));
            vec2 lc = vec2(dot(rel, r), dot(rel, vec2(-r.y, r.x)));
            float L = .3 + .75 * h2 * h2 + .1 * hv, t = lc.x / L;
            if (t <= 0. || t >= 1.) continue;
            float w = L * (.18 + .18 * hash(id + 8.9)) * pow(sin(PI * pow(t, .7)), .9);
            float e = w - abs(lc.y);
            cov = smoothstep(-aa, aa, e);
            if (cov <= 0.) continue;
            float kk = clamp(e / max(w, 1e-3), 0., 1.), ay = abs(lc.y) / L;
            vec3 gc = mix(vec3(.14, .3, .05), vec3(.42, .56, .1), hv);
            if (hv > .72) gc = mix(vec3(.42, .3, .1), vec3(.3, .24, .14), hash(id + 1.9));     // a quarter of them dying, brown and dry
            else if (hv > .55) gc = mix(gc, vec3(.4, .38, .1), .5);                                // yellowing
            float vein = smoothstep(.035, .0, ay) * (1. - t * .5);
            float side = smoothstep(.1, .0, abs(fract(t * 6. - ay * 4.) - .5)) * step(.025, ay) * smoothstep(.0, .3, kk);
            // seen against the light: bright where it's thin, veins and rim darker
            vec3 cb = gc * lit * (1.5 + .8 * kk) * (1. - side * .35) * (1. - vein * .4) * (.5 + .5 * smoothstep(0., .3, kk));
            // in the sun: each leaf turned its own way, the midrib paler, a gloss on some
            float nl = .25 + .75 * hash(id + 3.3);
            vec3 cf2 = gc * (.16 + lit * nl * 1.5) * (1. + vein * .5) * (.75 + .25 * smoothstep(0., .4, kk)) * (1. - side * .12);
            cf2 += vec3(1., .95, .8) * lit * pow(hash(id + 12.1), 8.) * smoothstep(.15, .7, kk) * (1. - vein) * .9;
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
    vec3 floorCol(vec3 hp, float fp, float tr){
      vec2 q = hp.xz / .28, id = floor(q), f = fract(q); float aa = fp / .28 + .004;
      float ch = mod(id.x + id.y, 2.);
      vec3 tc = ch > .5 ? vec3(.42, .22, .14) : vec3(.6, .54, .43);
      float lz = abs(f.x - .5) + abs(f.y - .5);
      if (ch < .5) tc = mix(tc, vec3(.1, .08, .07), smoothstep(.22 + aa, .22, lz) * .9);
      tc *= .78 + .3 * hash(id + 2.);
      tc = mix(tc, vec3(.3, .24, .16), smoothstep(.4, .8, fbm3(hp.xz * 1.3)) * .6);
      float gd = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y));
      tc = mix(tc, vec3(.12, .16, .06), smoothstep(.04 + aa, .04, gd));
      float moss = smoothstep(.5, .8, fbm3(hp.xz * .7) + abs(hp.x) / AE * .3);
      tc = mix(tc, vec3(.2, .32, .07) * (.7 + .6 * noise(hp.xz * 25.)), moss);
      if (hash(id + 31.) > .9) tc = vec3(.08, .07, .05) * (.7 + .6 * noise(hp.xz * 30.));      // tiles lifted out: dirt
      float lit = .7 * tr * max(uSunD.y, 0.) * 1.6;
      vec3 c = tc * (.26 + lit * 1.4);
      // fallen glass: shards on the tiles, a glint where one catches the sun
      vec2 sq = hp.xz / .05, si = floor(sq); float sh = hash(si + 9.1);
      c += vec3(1., .95, .85) * step(.985, sh) * smoothstep(.35, .1, length(fract(sq) - .5)) * lit * 3. * smoothstep(.02, .005, fp);
      vec4 lv = leaves(hp.zx, smoothstep(.55, 1.4, abs(hp.x)) * 1.1 + .12 * smoothstep(.55, .8, fbm3(hp.xz * .4 + 7.)), .12, fp, lit, 0., 3. + fract(uSeed * .013) * 40.);
      return lv.rgb + c * (1. - lv.a);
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
      float lim = min(min(t0, shl.x), 36.), dz = .55, z0 = (floor(o.z / dz) + 1.) * dz, so = fract(uSeed * .013) * 40.;
      for (int n = 0; n < 64; n++) {
        if (acc.a > .985) break;
        float zn = z0 + float(n) * dz, tb = (zn - o.z) / d.z;
        if (tb > lim) break;
        vec3 hp = o + d * tb; float ax = abs(hp.x);
        if (ax < AE - .35) continue;
        if (hp.y < 0.) {
          // down between the plants: the bed itself, dark soil and undergrowth
          float tg = -o.y / d.y; vec3 gp = o + d * tg; float fpg = tg * pxw / max(-d.y, .12);
          vec4 lv = leaves(gp.zx, .9, .15, fpg, trans(gp) * .3, 0., 17.);
          vec3 gc = lv.rgb + vec3(.04, .035, .022) * (.7 + .6 * noise(gp.xz * 6.)) * (1. - lv.a);
          acc.rgb += mix(gc, mist, 1. - exp(-tg * .012)) * (1. - acc.a); acc.a = 1.; if (tHit > 59.) tHit = tg; break;
        }
        float e = ax - AE;
        float Hb = (.75 + e * .55) * (.5 + .9 * fbm3(vec2(ax * .22 + 3., zn * .18 + sg * 5.)));
        Hb += 3.8 * smoothstep(.6, .78, noise(vec2(ax * .35, zn * .3 + sg * 9.) + 7.)) * smoothstep(1.9, 4.8, ax);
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
        float sx = z * .45 + (fbm3(vec2(z * .2, u * .25) + side * 5.) - .5) * 2.2;
        float stem = smoothstep(.03 + fp, .03, abs(fract(sx) - .5) / .45) * step(.15, gd);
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
