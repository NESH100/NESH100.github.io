{
/* The name is set in a variable font. Letters near the pointer widen and gain
   weight while the others give way, so the line always fills its width. */
const NAME = 'NARESHPRABHU';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const near = (d, r) => Math.exp(-(d * d) / (r * r));

/* ---------- font metrics: advance width per letter, width axis and weight ---------- */
const WD = [50, 75, 100, 125, 150], WG = [100, 400, 700, 900];
const adv = {};
let CAP = .7, BASE = .8;

function measure() {
  const box = document.createElement('div');
  box.className = 'probe';
  const jobs = [];
  for (const ch of new Set(NAME)) for (const g of WG) for (const w of WD) {
    const s = document.createElement('span');
    s.textContent = ch;
    s.style.cssText = `display:inline-block;font-variation-settings:"wdth" ${w},"wght" ${g}`;
    box.append(s);
    jobs.push([ch, s]);
  }
  const base = document.createElement('div');
  base.innerHTML = 'H<i style="display:inline-block;width:1px;height:0"></i>';
  box.append(base);
  document.body.append(box);
  for (const [ch, s] of jobs) (adv[ch] ??= []).push(s.getBoundingClientRect().width / 100);
  BASE = (base.lastChild.getBoundingClientRect().bottom - base.getBoundingClientRect().top) / 100;
  const c = document.createElement('canvas').getContext('2d');
  c.font = '700 100px Anybody';
  CAP = c.measureText('H').actualBoundingBoxAscent / 100 || .7;
  box.remove();
}

function width(ch, wd, wg) {
  const x = clamp((wd - 50) / 25, 0, 4), xi = Math.min(3, x | 0), xf = x - xi;
  let g = 0;
  while (g < WG.length - 2 && wg > WG[g + 1]) g++;
  const gf = clamp((wg - WG[g]) / (WG[g + 1] - WG[g]), 0, 1);
  const a = adv[ch], at = (gi, wi) => a[gi * WD.length + wi];
  return mix(mix(at(g, xi), at(g, xi + 1), xf), mix(at(g + 1, xi), at(g + 1, xi + 1), xf), gf);
}

/* Fill a line exactly: find one shared width-axis value so that, with each
   letter's own boost added, the advances sum to the line's width. */
function fit(chars, x, y, W, cap, boost, wghts) {
  const fs = cap / CAP;
  let lo = -120, hi = 270;
  const sum = s => chars.reduce((t, c, i) => t + width(c, clamp(s + boost[i], 50, 150), wghts[i]), 0) * fs;
  for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; sum(m) < W ? lo = m : hi = m; }
  const total = sum(lo), k = W / total;
  return chars.map((c, i) => {
    const wd = clamp(lo + boost[i], 50, 150), w = width(c, wd, wghts[i]) * fs * k;
    const o = { x, y, w, cap, wd, wg: wghts[i] };
    x += w;
    return o;
  });
}

const host = document.getElementById('name'), FS = 200;
let letters = [], W = 0, H = 0, born = 0, busy = false, then = 0;
const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0 };

function paint(l, o, rise) {
  const wd = Math.round(o.wd * 4) / 4, wg = Math.round(o.wg / 4) * 4, key = wd + '|' + wg;
  if (key !== l.key) { l.key = key; l.el.style.fontVariationSettings = `"wdth" ${wd},"wght" ${wg}`; }
  const sy = o.cap / CAP / FS, sx = o.w / (width(l.ch, wd, wg) * FS);
  l.el.style.transform = `translate(${o.x.toFixed(2)}px,${(o.y - BASE * FS * sy + (1 - rise) * 24).toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
  l.el.style.opacity = rise;
}

function draw(now) {
  const two = W < 700, gap = two ? H * .08 : W * .035;
  const rows = two
    ? [[0, 6, 0, (H - gap) / 2, W], [6, 12, 0, H, W]]
    : [[0, 12, 0, H, W - gap]];
  const cap = two ? (H - gap) / 2 : H;
  for (const [a, b, x, y, w] of rows) {
    const chars = [...NAME].slice(a, b), n = chars.length;
    const pull = chars.map((_, i) => near(ptr.x - w * (i + .5) / n, W * (two ? .2 : .11)) * near(ptr.y - y + cap / 2, cap * 1.4) * ptr.on);
    fit(chars, x, y, w, cap, pull.map(v => v * 60), pull.map(v => 560 + v * 240)).forEach((o, i) => {
      if (!two && i > 5) o.x += gap;
      const t = calm ? 1 : 1 - Math.pow(1 - clamp((now - born - (a + i) * 30) / 700, 0, 1), 3);
      paint(letters[a + i], o, t);
    });
  }
}

/* Runs only while something is moving. */
function frame(now) {
  const dt = Math.min(.05, (now - then) / 1000 || .016), k = 1 - Math.exp(-dt * 9);
  then = now;
  ptr.x = mix(ptr.x, ptr.tx, k); ptr.y = mix(ptr.y, ptr.ty, k);
  ptr.on = mix(ptr.on, ptr.want, 1 - Math.exp(-dt * 5));
  draw(now);
  busy = now - born < 1200 || Math.abs(ptr.on - ptr.want) > .002 || (ptr.want && Math.hypot(ptr.x - ptr.tx, ptr.y - ptr.ty) > .2);
  if (busy) requestAnimationFrame(frame);
}
function wake() { if (!busy) { busy = true; then = performance.now(); requestAnimationFrame(frame); } }
function layout() { W = host.clientWidth; H = host.clientHeight; wake(); }

function start() {
  measure();
  const art = document.createElement('span');
  art.ariaHidden = 'true';
  host.firstElementChild.className = 'sr';
  letters = [...NAME].map(ch => {
    const el = document.createElement('span');
    el.textContent = ch; el.className = 'l'; el.style.fontSize = FS + 'px';
    art.append(el);
    return { ch, el, key: '' };
  });
  host.append(art);
  born = performance.now();
  layout();
  addEventListener('resize', layout);
  if (calm) return;
  host.addEventListener('pointermove', e => {
    const b = host.getBoundingClientRect();
    ptr.tx = e.clientX - b.left; ptr.ty = e.clientY - b.top;
    if (!ptr.want && ptr.on < .05) { ptr.x = ptr.tx; ptr.y = ptr.ty; }
    ptr.want = 1; wake();
  });
  for (const t of ['pointerleave', 'pointercancel']) host.addEventListener(t, () => { ptr.want = 0; wake(); });
}
document.fonts.load('560 100px Anybody', NAME).then(f => f.length && start());

/* Experience, projects and education: clicking a row opens or closes its details. */
for (const b of document.querySelectorAll('.pick button')) b.onclick = () =>
  b.setAttribute('aria-expanded', b.closest('.pick > li').classList.toggle('on'));

const copy = document.getElementById('copy');
copy.onclick = async () => {
  let ok = true;
  try { await navigator.clipboard.writeText('nareshprabhu13@gmail.com'); } catch { ok = false; }
  copy.textContent = ok ? 'Copied' : 'Could not copy';
  setTimeout(() => copy.textContent = 'Copy address', 2000);
};
}
