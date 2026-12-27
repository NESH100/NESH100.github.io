{
/* Background: pages of text dissolve into an embedding cloud, a passage is
   retrieved (blue), and the pages re-form with that passage highlighted.
   Drawn live in WebGL at the screen's own resolution, up to 4K. */
const canvas = document.getElementById('scene'), hero = canvas.parentNode;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });

const VS = `
attribute vec3 page, cloud; attribute vec2 info; // info: passage id, random
uniform float form, pick, from, to, time, aspect, px, seen; uniform vec2 shift, look;
varying vec4 tint; varying float soft;
void main(){
  float t = smoothstep(0., 1., form * 1.6 - info.y * .6), arc = sin(3.14159 * t);
  vec3 p = mix(page, cloud, t);
  p += arc * .9 * vec3(sin(info.y * 40. + time * .5), cos(info.y * 57.), sin(info.y * 91.));
  p += t * .07 * sin(time * .6 + info.yyy * vec3(50., 70., 90.));
  float a = look.x + .12 * sin(time * .11) + t * .25 * sin(time * .13), c = cos(a), s = sin(a);
  p.xz = mat2(c, s, -s, c) * p.xz;
  c = cos(look.y); s = sin(look.y);
  p.yz = mat2(c, s, -s, c) * p.yz;
  float z = 9.5 - p.z, blur = clamp(abs(z - 9.) / 5., 0., 1.);
  float hit = mix(1. - step(.5, abs(info.x - from)), 1. - step(.5, abs(info.x - to)), pick);
  gl_Position = vec4((p.x / aspect * 2.1 + shift.x * z), p.y * 2.1 + shift.y * z, 0., z);
  gl_PointSize = px * (.021 + .05 * blur * blur + .010 * hit) * 9. / z;
  soft = blur;
  tint = vec4(mix(vec3(.60, .66, .82), vec3(.10, .27, 1.), hit), mix(mix(.30, .07, blur) * mix(1., .8, t), .85, hit) * seen);
}`;
const FS = `
precision mediump float; varying vec4 tint; varying float soft;
void main(){
  float d = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(tint.rgb, 1.) * tint.a * smoothstep(1., mix(.55, .1, soft), d);
}`;

function build() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bell = () => (rnd() + rnd() + rnd() + rnd() - 2) * .9;
  const out = [], PAGES = 9, LINES = 24, small = innerWidth < 700;
  const centres = [];
  for (let i = 0; i < PAGES * 4; i++) {
    const u = i / (PAGES * 4), a = i * 2.39996;
    centres.push([(u - .5) * 13, Math.sin(a) * 1.35, Math.cos(a) * 2.6]);
  }
  for (let p = 0; p < PAGES; p++) {
    const x0 = (p - (PAGES - 1) / 2) * 2.05, turn = -.42, z0 = -Math.abs(p - 4) * .35;
    for (let l = 0; l < LINES; l++) {
      const id = p * 4 + (l / 6 | 0), c = centres[(id * 13) % centres.length];
      const end = l % 6 === 5 ? .35 + rnd() * .3 : .9 + rnd() * .1;
      let x = 0, word = 3 + rnd() * 9 | 0;
      const step = small ? .026 : .0165;
      while (x < end) {
        if (word-- === 0) { x += step * 1.8; word = 3 + rnd() * 9 | 0; continue; }
        const lx = (x - .5) * 1.75, y = 1.42 - l * .118 - (l / 6 | 0) * .06;
        out.push(x0 + lx * Math.cos(turn), y + (rnd() - .5) * .035, z0 + lx * Math.sin(turn),
          c[0] + bell() * .75, c[1] + bell() * .75, c[2] + bell() * .75, id, rnd());
        x += step;
      }
    }
  }
  return new Float32Array(out);
}

if (!gl) hero.classList.add('flat');
else {
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  const data = build(), count = data.length / 8;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [['page', 3, 0], ['cloud', 3, 12], ['info', 2, 24]].forEach(([n, size, off]) => {
    const at = gl.getAttribLocation(prog, n);
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 32, off);
  });
  const u = {};
  for (const n of ['form', 'pick', 'from', 'to', 'time', 'aspect', 'px', 'seen', 'shift', 'look']) u[n] = gl.getUniformLocation(prog, n);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(14 / 255, 16 / 255, 23 / 255, 1);

  const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const PICKS = [17, 14, 21, 18, 13, 22]; // passages near the middle of the screen
  const look = { x: 0, y: 0, tx: 0, ty: 0 };

  function render(time, w, h, o = {}) {
    const T = 16, n = Math.floor(time / T), t = time % T;
    const narrow = w / h < 1;
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.form, o.form ?? ease((t - 4.5) / 3) - ease((t - 12) / 3));
    gl.uniform1f(u.pick, ease((t - 8.8) / 1.2));
    gl.uniform1f(u.from, PICKS[n % PICKS.length]);
    gl.uniform1f(u.to, PICKS[(n + 1) % PICKS.length]);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.aspect, w / h);
    gl.uniform1f(u.px, h * (narrow ? .3 : .42));
    gl.uniform1f(u.seen, o.seen ?? (still ? 1 : ease(time / 1.2)));
    gl.uniform2f(u.shift, o.x ?? 0, o.y ?? (narrow ? .42 : .34));
    gl.uniform2f(u.look, look.x, look.y);
    gl.drawArrays(gl.POINTS, 0, count);
  }
  canvas.render = render; // used to export the 4K still

  let time = 0, then = 0, raf = 0, visible = true;
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 3840 / w);
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    render(time, canvas.width, canvas.height);
  }
  function frame(now) {
    const dt = Math.min(.05, (now - then) / 1000); then = now; time += dt;
    const k = 1 - Math.exp(-dt * 3);
    look.x += (look.tx - look.x) * k; look.y += (look.ty - look.y) * k;
    render(time, canvas.width, canvas.height);
    raf = requestAnimationFrame(frame);
  }
  function toggle() {
    const run = visible && !document.hidden && !still;
    if (run && !raf) { then = performance.now(); raf = requestAnimationFrame(frame); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  size(); toggle();
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', toggle);
  new IntersectionObserver(e => { visible = e.at(-1).isIntersecting; toggle(); }).observe(canvas);
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    look.tx = (e.clientX / innerWidth - .5) * .35; look.ty = (e.clientY / innerHeight - .5) * .16;
  }, { passive: true });
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); hero.classList.add('flat'); canvas.hidden = true; });
}
}
