/* The basalt columns, in plain WebGL2. */
const Scene = (() => {
  const DX = Math.sqrt(3) * 0.4,
    DZ = 1.5 * 0.4,
    NX = 80,
    NZ = 58,
    N = NX * NZ,
    LX = -0.55,
    LY = 0.6,
    LZ = 0.3,
    LH = Math.hypot(LX, LZ),
    TAN = LY / LH,
    rnd = (a, b) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
    ss = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v)),
    mix = (a, b, k) => a + (b - a) * k,
    cx = new Float32Array(N),
    cz = new Float32Array(N),
    seed = new Float32Array(N),
    h = new Float32Array(N),
    word = new Float32Array(N),
    bump = new Float32Array(N),
    corners = new Float32Array(N * 12),
    near = [],
    id = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const n = id(i, j),
        x = (i - NX / 2 + (j & 1) * 0.5) * DX,
        z = (j - NZ * 0.56) * DZ;
      ((cx[n] = x), (cz[n] = z), (seed[n] = rnd(i + 3, j + 7)));
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6,
          px = x + Math.cos(a) * 0.4,
          pz = z + Math.sin(a) * 0.4,
          kx = Math.round(px * 20),
          kz = Math.round(pz * 20);
        ((corners[n * 12 + k * 2] = px - x + (rnd(kx, kz) - 0.5) * 0.24),
          (corners[n * 12 + k * 2 + 1] = pz - z + (rnd(kz + 9, kx) - 0.5) * 0.24));
      }
    }
  const cellAt = (x, z) => {
    const j = Math.round(z / DZ + NZ * 0.56);
    return id(Math.round(x / DX + NX / 2 - (j & 1) * 0.5), j);
  };
  for (let k = 1; k <= 6; k++)
    near.push(Int32Array.from({ length: N }, (_, n) => cellAt(cx[n] + (LX / LH) * DX * k, cz[n] + (LZ / LH) * DX * k)));
  let gl,
    prog,
    u = {},
    buf,
    inst,
    cv,
    data = new Float32Array(N * 18),
    W = 1,
    H = 1,
    aspect = 1,
    last = 0,
    raf = 0,
    running = !1,
    visible = !0,
    t0 = null,
    mode = 'home',
    onDone = null,
    pointer = null,
    clock = () => performance.now() / 1e3;
  const view = { phi: 0, dist: 0, tx: 0, ty: 0, tz: 0, sx: 0, sy: 0, yaw: 0 },
    VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 v; 
layout(location=1) in float e; 
layout(location=2) in vec4 c0; layout(location=3) in vec4 c1; layout(location=4) in vec4 c2;
layout(location=5) in vec4 b; layout(location=6) in vec2 s;
uniform mat4 VP; uniform float flip,T; uniform vec2 shift;
out vec3 P,Nn; out vec2 q; out vec3 d; flat out float part;
void main(){
vec2 c[7]=vec2[7](c0.xy,c0.zw,c1.xy,c1.zw,c2.xy,c2.zw,vec2(0));
vec2 k=c[int(v.x)]*v.y; int i=int(e); vec2 g=c[(i+1)%6]-c[i]; vec2 o=normalize(vec2(g.y,-g.x)); if(dot(o,c[i])<0.)o=-o;
float y=v.w>1.5&&v.z>1.?-.1:b.z-v.z;
P=vec3(b.x+k.x,y,b.y+k.y); q=k; part=v.w; d=vec3(b.z,s.x,b.w);
Nn=v.w<.5?vec3(0,1,0):v.w<1.5?normalize(vec3(o.x,1.,o.y)):vec3(o.x,0,o.y);
vec3 w=P; if(flip>.5){ w.y=-w.y; w.x+=sin(w.y*5.+T*1.6+w.z*2.)*.05*(-w.y); }
gl_Position=VP*vec4(w,1.); gl_Position.xy+=shift*gl_Position.w;
}`,
    FS = `#version 300 es
precision highp float;
in vec3 P,Nn; in vec2 q; in vec3 d; flat in float part; out vec4 O;
uniform float flip,T; uniform vec3 eye; uniform vec2 fog;
const vec3 SEA=vec3(.035,.125,.94);
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
void main(){
if(P.y<0.)discard;
vec3 L=normalize(vec3(${LX},${LY},${LZ})); vec3 n=normalize(Nn); float df=max(dot(n,L),0.); vec3 col;
if(part<1.5){
float g=n2(P.xz*7.)*.55+n2(P.xz*23.)*.45, pit=smoothstep(.72,.8,n2(P.xz*15.+d.z*40.));
col=mix(vec3(.74,.79,.99),vec3(.985,.99,1.),g*.6+d.z*.4); col=mix(col,vec3(.55,.62,.95),pit*.55);
if(part>.5)col=mix(vec3(.45,.54,1.),vec3(1.),smoothstep(.35,.95,df));
vec2 l=normalize(L.xz); float from=.4-dot(q,l); float sh=smoothstep(from-.05,from+.05,d.y);
col=mix(col,mix(vec3(.17,.26,.93),vec3(.27,.37,.97),g),sh*.92);
col=mix(col,vec3(.33,.45,1.),(1.-smoothstep(.0,.9,P.y))*.35);
}else{
float a=atan(q.y,q.x), g=n2(vec2(a*5.+d.z*9.,P.y*5.)), joint=smoothstep(.06,.0,abs(fract(P.y*.62+d.z*7.)-.5)*1.6);
col=mix(vec3(.022,.05,.42),vec3(.36,.48,1.),smoothstep(.0,.8,df));
col*=.86+.28*g; col=mix(col,col*.55,joint*.7);
col*=mix(.42,1.,smoothstep(0.,2.6,P.y+.6)); col=mix(col,vec3(.6,.7,1.),smoothstep(.22,.0,d.x-P.y)*.22*df);
}
float foam=smoothstep(.10+.05*sin(T*1.3+P.x*2.+P.z*3.),.0,P.y); 
if(flip<.5)col=mix(col,vec3(.86,.91,1.),foam*step(1.5,part)*.85);
float D=distance(P,eye); col=mix(col,SEA,smoothstep(fog.x,fog.y,D));
if(flip>.5)col=mix(SEA,col,.3*exp(-P.y*.55));
O=vec4(col,1.);
}`;
  function mesh() {
    const o = [],
      put = (c, r, dr, p, e) => o.push(c, r, dr, p, e);
    for (let k = 0; k < 6; k++) {
      const m = (k + 1) % 6;
      (put(6, 0, 0, 0, k),
        put(k, 0.86, 0, 0, k),
        put(m, 0.86, 0, 0, k),
        put(k, 0.86, 0, 1, k),
        put(k, 0.97, 0.06, 1, k),
        put(m, 0.97, 0.06, 1, k),
        put(k, 0.86, 0, 1, k),
        put(m, 0.97, 0.06, 1, k),
        put(m, 0.86, 0, 1, k),
        put(k, 0.97, 0.06, 2, k),
        put(k, 0.97, 2, 2, k),
        put(m, 0.97, 2, 2, k),
        put(k, 0.97, 0.06, 2, k),
        put(m, 0.97, 2, 2, k),
        put(m, 0.97, 0.06, 2, k));
    }
    return new Float32Array(o);
  }
  function letters(text, font) {
    const c = document.createElement('canvas'),
      k = 16;
    ((c.width = 56 * k), (c.height = 20 * k));
    const g = c.getContext('2d', { willReadFrequently: !0 });
    ((g.font = font), (g.textAlign = 'center'), (g.textBaseline = 'alphabetic'));
    try {
      g.letterSpacing = '14px';
    } catch {}
    const w = g.measureText(text).width,
      s = (47 * k) / w;
    (g.translate(28 * k, 16.4 * k), g.scale(s, Math.min(s, 1.6 * s)), g.fillText(text, 0, 0));
    const p = g.getImageData(0, 0, c.width, c.height).data;
    for (let n = 0; n < N; n++) {
      let a = 0;
      for (const [ox, oz] of [
        [0, 0],
        [0.2, 0],
        [-0.2, 0],
        [0, 0.2],
        [0, -0.2],
      ]) {
        const X = Math.round((cx[n] + ox + 28) * k),
          Y = Math.round((cz[n] + oz + 10) * k);
        X >= 0 && Y >= 0 && X < c.width && Y < c.height && (a += p[(Y * c.width + X) * 4 + 3] / 255);
      }
      word[n] = a > 2.4 ? 1 : 0;
    }
  }
  const G = (x, z, a, b, c, d) => Math.exp(-((x - a) ** 2) / c - (z - b) ** 2 / d);
  function island(x, z, s, t) {
    let v;
    const cliff = (g) => g * 0.45 + 0.55 * ss(0.3, 0.62, g);
    return (
      aspect > 1.05
        ? (v =
            6.6 * cliff(G(x, z, 13, -7, 46, 26)) +
            3.2 * cliff(G(x, z, 5.6, -4.5, 9, 9)) +
            2.9 * cliff(G(x, z, 14, -1, 40, 9)) +
            1.9 * G(x, z, 5, 0.6, 26, 4) +
            1.7 * G(x, z, -1, 4.2, 16, 1.7) +
            1.4 * G(x, z, 9, 5.4, 14, 3) -
            0.95)
        : (v =
            6.8 * cliff(G(x, z, 2.6, -6, 22, 18)) +
            3.4 * cliff(G(x, z, -4.2, -3, 8, 9)) +
            2.6 * cliff(G(x, z, 3, 0, 20, 6)) +
            1.8 * G(x, z, -3.5, 4, 10, 2.4) +
            1.3 * G(x, z, 4, 5, 6, 2) -
            0.95),
      v < -0.6
        ? -0.6
        : ((v += (s - 0.5) * (0.7 + v * 0.16)),
          (v = Math.round(v * 2.6) / 2.6 + (s - 0.5) * 0.12),
          v + 0.13 * Math.sin(t * 0.7 + x * 0.4 + z * 0.55) * clamp(v + 0.6, 0, 1))
    );
  }
  function pose(t) {
    const k = mode === 'intro' ? ss(4.7, 8.3, t) : mode === 'gate' ? 0 : 1,
      wide = aspect > 1.05,
      top = Math.max(52 / (2 * Math.tan(0.31) * aspect), 34),
      push = mode === 'gate' ? 0 : ss(0, 5, t) * 0.07;
    ((view.phi = mix(1.555, wide ? 0.36 : 0.42, k)),
      (view.dist = mix(top * (1 - push), wide ? 28.5 : Math.min(46, 25 / aspect), k)),
      (view.tx = mix(0, wide ? 3.2 : 0.2, k)),
      (view.tz = mix(0, 0, k)),
      (view.ty = mix(0, 1.6, k)),
      (view.yaw = mix(0, wide ? -0.16 : -0.1, k) + (mode === 'home' ? Math.sin(t * 0.11) * 0.018 : 0)),
      (view.sx = mix(0, wide ? 0.16 : 0, k)),
      (view.sy = mix(0, wide ? -0.16 : -0.53, k)),
      (view.k = k));
  }
  function heights(t, dt) {
    const m = mode === 'intro' ? null : mode === 'gate' ? 0 : 1;
    for (let n = 0; n < N; n++) {
      const x = cx[n],
        z = cz[n],
        s = seed[n];
      let up = 0,
        home = 0;
      if (m === 0) ((up = (word[n], 0)), (home = 0));
      else if (m === 1) home = 1;
      else {
        const a = 0.5 + ((x + 26) / 52) * 2.1 + s * 0.55;
        up = ss(a, a + 0.6, t) * (1 - ss(4.8 + s * 0.9, 6.3 + s * 0.9, t));
        const b = 4.7 + s * 1.2 + Math.abs(x - 6) * 0.035;
        home = ss(b, b + 1.9, t);
      }
      const isle = island(x, z, s, t);
      let v = -0.6;
      (word[n] && (v = mix(-0.6, 0.7 + s * 0.5, up)),
        (v = Math.max(v, mix(-0.6, isle, home)) + (home < 1 && home > 0 && isle > 0 ? Math.sin(home * Math.PI) * 0.25 : 0)),
        m === 0 && (v = -0.6));
      let want = 0;
      if (pointer && home === 1) {
        const dx = x - pointer[0],
          dz = z - pointer[1],
          q = dx * dx + dz * dz;
        q < 16 && (want = 1.25 * Math.exp(-q / 3.2) * (0.6 + s * 0.8));
      }
      ((bump[n] += (want - bump[n]) * Math.min(1, dt * (want > bump[n] ? 7 : 1.9))), (h[n] = v + bump[n] * (v > -0.3 ? 1 : 1.2)));
    }
  }
  function camera() {
    const f = 1 / Math.tan(0.31),
      n = 1,
      F = 260,
      { phi, dist, yaw } = view,
      ce = Math.cos(phi),
      se = Math.sin(phi),
      ex = view.tx + dist * ce * Math.sin(yaw),
      ey = view.ty + dist * se,
      ez = view.tz + dist * ce * Math.cos(yaw),
      z = [Math.sin(yaw) * ce, se, Math.cos(yaw) * ce],
      x = [Math.cos(yaw), 0, -Math.sin(yaw)],
      y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]],
      e = [ex, ey, ez],
      D = (a2) => -(a2[0] * e[0] + a2[1] * e[1] + a2[2] * e[2]),
      a = f / aspect,
      A = (F + n) / (n - F),
      B = (2 * F * n) / (n - F),
      V = [
        [x[0], y[0], z[0]],
        [x[1], y[1], z[1]],
        [x[2], y[2], z[2]],
        [D(x), D(y), D(z)],
      ],
      o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      ((o[c * 4] = V[c][0] * a), (o[c * 4 + 1] = V[c][1] * f), (o[c * 4 + 2] = V[c][2] * A + (c === 3 ? B : 0)), (o[c * 4 + 3] = -V[c][2]));
    return { m: o, e, x, y, z, f };
  }
  function resize() {
    const r = cv.getBoundingClientRect(),
      d = Math.min(window.devicePixelRatio || 1, r.width < 700 ? 2 : 1.6);
    ((W = Math.max(1, Math.round(r.width * d))),
      (H = Math.max(1, Math.round(r.height * d))),
      (cv.width !== W || cv.height !== H) && ((cv.width = W), (cv.height = H)),
      (aspect = W / H));
  }
  function draw(now) {
    const t = t0 === null ? now : now - t0,
      dt = Math.min(0.05, Math.max(0, now - last));
    if (((last = now), resize(), pose(t), heights(t, dt), mode === 'intro' && t > 8.6)) {
      ((mode = 'home'), (t0 = null));
      const f = onDone;
      ((onDone = null), f && f());
    }
    let c = 0;
    for (let n = 0; n < N; n++) {
      if (h[n] <= 0.01) continue;
      let sh = 0;
      for (let k2 = 0; k2 < 6; k2++) {
        const m = near[k2][n];
        if (m >= 0) {
          const q = (h[m] - h[n]) / TAN - k2 * DX;
          q > sh && (sh = q);
        }
      }
      const o = c * 18;
      for (let k2 = 0; k2 < 12; k2++) data[o + k2] = corners[n * 12 + k2];
      ((data[o + 12] = cx[n]), (data[o + 13] = cz[n]), (data[o + 14] = h[n]), (data[o + 15] = seed[n]), (data[o + 16] = sh), c++);
    }
    const k = camera();
    (gl.viewport(0, 0, W, H),
      gl.clearColor(0.035, 0.125, 0.94, 1),
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT),
      c &&
        (gl.useProgram(prog),
        gl.bindBuffer(gl.ARRAY_BUFFER, inst),
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, c * 18)),
        gl.uniformMatrix4fv(u.VP, !1, k.m),
        gl.uniform1f(u.T, t % 1e3),
        gl.uniform3fv(u.eye, k.e),
        gl.uniform2f(u.shift, view.sx, view.sy),
        gl.uniform2f(u.fog, mix(400, view.dist + 6, view.k), mix(500, view.dist + 26, view.k)),
        view.phi < 1.3 && (gl.uniform1f(u.flip, 1), gl.drawArraysInstanced(gl.TRIANGLES, 0, 90, c)),
        gl.uniform1f(u.flip, 0),
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 90, c)));
  }
  const loop = () => {
      running && (draw(clock()), (raf = requestAnimationFrame(loop)));
    },
    run = (on) => {
      on === running || !gl || ((running = on), on ? ((last = clock()), loop()) : cancelAnimationFrame(raf));
    };
  function point(ev) {
    if (mode !== 'home' || !ev) {
      pointer = null;
      return;
    }
    const r = cv.getBoundingClientRect(),
      nx = ((ev.clientX - r.left) / r.width) * 2 - 1 - view.sx,
      ny = 1 - ((ev.clientY - r.top) / r.height) * 2 - view.sy;
    if (ev.clientY > r.bottom) {
      pointer = null;
      return;
    }
    const k = camera(),
      a = (nx * aspect) / k.f,
      b = ny / k.f,
      d = [0, 1, 2].map((i) => k.x[i] * a + k.y[i] * b - k.z[i]);
    if (d[1] > -0.02) {
      pointer = null;
      return;
    }
    const s = (1.2 - k.e[1]) / d[1];
    pointer = [k.e[0] + d[0] * s, k.e[2] + d[2] * s];
  }
  function init(canvas, still) {
    if (((cv = canvas), (gl = cv.getContext('webgl2', { antialias: !0, alpha: !1, powerPreference: 'high-performance' })), !gl)) return !1;
    const sh = (ty, src) => {
      const s = gl.createShader(ty);
      if ((gl.shaderSource(s, src), gl.compileShader(s), !gl.getShaderParameter(s, gl.COMPILE_STATUS)))
        throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    if (
      ((prog = gl.createProgram()),
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)),
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)),
      gl.linkProgram(prog),
      !gl.getProgramParameter(prog, gl.LINK_STATUS))
    )
      throw new Error(gl.getProgramInfoLog(prog));
    for (const k of ['VP', 'flip', 'T', 'eye', 'fog', 'shift']) u[k] = gl.getUniformLocation(prog, k);
    ((buf = gl.createBuffer()), gl.bindBuffer(gl.ARRAY_BUFFER, buf), gl.bufferData(gl.ARRAY_BUFFER, mesh(), gl.STATIC_DRAW));
    const at = (l, n, st, of, dv) => {
      (gl.enableVertexAttribArray(l), gl.vertexAttribPointer(l, n, gl.FLOAT, !1, st, of), gl.vertexAttribDivisor(l, dv));
    };
    (at(0, 4, 20, 0, 0),
      at(1, 1, 20, 16, 0),
      (inst = gl.createBuffer()),
      gl.bindBuffer(gl.ARRAY_BUFFER, inst),
      gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW));
    for (let i = 0; i < 4; i++) at(2 + i, 4, 72, i * 16, 1);
    if (
      (at(6, 2, 72, 64, 1),
      gl.enable(gl.DEPTH_TEST),
      letters('STAFFA', '900 200px "Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif'),
      new IntersectionObserver((e) => {
        ((visible = e[0].isIntersecting), still || run(visible && !document.hidden));
      }).observe(cv),
      document.addEventListener('visibilitychange', () => {
        still || run(visible && !document.hidden);
      }),
      addEventListener('pointermove', point, { passive: !0 }),
      addEventListener('pointerleave', () => (pointer = null)),
      addEventListener('pointerup', (e) => {
        e.pointerType !== 'mouse' && setTimeout(() => (pointer = null), 900);
      }),
      still)
    ) {
      const r = () => {
        ((mode = 'home'), draw(3));
      };
      (r(), addEventListener('resize', r));
    }
    return (
      cv.addEventListener('webglcontextlost', (e) => {
        (e.preventDefault(), run(!1));
      }),
      !0
    );
  }
  return {
    init,
    draw,
    gate() {
      ((mode = 'gate'), (t0 = null));
    },
    home() {
      ((mode = 'home'), (t0 = null), (onDone = null));
    },
    intro(done) {
      ((mode = 'intro'), (t0 = clock()), (onDone = done));
    },
    get mode() {
      return mode;
    },
    set clock(f) {
      clock = f;
    },
    run,
    at(sec) {
      ((mode = 'intro'), (t0 = 0), (last = sec), draw(sec));
    },
  };
})();
