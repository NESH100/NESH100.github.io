{
/* The twelve letters of NARESH PRABHU. Every word below is spelled with
   the same twelve elements; nothing is swapped, they only move. */
const NAME = 'NARESHPRABHU';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };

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

/* Tallest cap height that still lets a word fit without crushing it. */
const capFor = (word, W, wg, min = .66) =>
  CAP * W / (min * [...word].reduce((s, c) => s + width(c, 50, wg), 0));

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

const makeLetters = host => [...NAME].map(ch => {
  const el = document.createElement('span');
  el.textContent = ch;
  host.append(el);
  return { ch, el, key: '' };
});

const FS = 300;
function paint(l, o, rise = 1) {
  const wd = Math.round(o.wd * 4) / 4, wg = Math.round(o.wg / 4) * 4, key = wd + '|' + wg;
  if (key !== l.key) { l.key = key; l.el.style.fontVariationSettings = `"wdth" ${wd},"wght" ${wg}`; }
  const sy = o.cap / CAP / FS * rise, sx = o.w / (width(l.ch, wd, wg) * FS);
  const y = o.y - BASE * FS * sy;
  l.el.style.transform = `translate(${o.x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${(o.r || 0).toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
}

/* ---------- pointer, with an idle drift so the letters are never dead ---------- */
const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, last: -1e9 };
addEventListener('pointermove', e => { ptr.tx = e.clientX; ptr.ty = e.clientY; ptr.last = performance.now(); }, { passive: true });
function movePointer(now, dt) {
  const live = now - ptr.last < 2600, k = 1 - Math.exp(-dt * 7);
  if (!live && !calm) {
    ptr.tx = innerWidth * (.5 + .46 * Math.sin(now / 1500));
    ptr.ty = innerHeight * (.42 + .22 * Math.sin(now / 2300));
  }
  ptr.on = mix(ptr.on, live ? 1 : calm ? 0 : .6, 1 - Math.exp(-dt * 3));
  ptr.x = mix(ptr.x, ptr.tx, k); ptr.y = mix(ptr.y, ptr.ty, k);
}
const near = (d, r) => Math.exp(-(d * d) / (r * r));

/* ---------- one alphabet, five words: click to move to the next ---------- */
const words = [
  { word: 'NARESH PRABHU' },
  { word: 'PHRASE',  use: [6, 5, 2, 1, 4, 3],    wg: () => 760, amp: 60 },
  { word: 'HUSH',    use: [5, 11, 4, 10],        wg: () => 100, amp: 14 },
  { word: 'SHAPE',   use: [4, 5, 1, 6, 3],       wg: () => 860, amp: 130 },
  { word: 'SHARPEN', use: [4, 5, 1, 2, 6, 3, 0], wg: i => 100 + i * 133, amp: 40 },
];
for (const w of words) if (w.use) w.rest = [...NAME].map((_, i) => i).filter(i => !w.use.includes(i));

const stage = $('name'), letters = makeLetters($('glyphs'));
let W = 0, H = 0, now_ = 0, born = 0, seen = true, turned = -1e9, from = null, shown = [];

function layout() {
  W = stage.clientWidth; H = stage.clientHeight;
  for (const l of letters) l.el.style.fontSize = FS + 'px';
}

function twoLines(list, x, top, w, h, wg, now) {
  const gap = Math.min(h * .05, 22);
  const max = Math.min(capFor('NARESH', w, wg), capFor('PRABHU', w, wg));
  const each = Math.min((h - gap) / 2, max * .92);
  const t0 = top + (h - each * 2 - gap) / 2;
  // the line under the pointer grows, the other gives way
  const lean = clamp((ptr.y - (t0 + each)) / each, -1, 1) * .16 * ptr.on;
  const h1 = each * (1 - lean), h2 = each * (1 + lean);
  const out = [];
  [[0, h1, t0 + h1], [6, h2, t0 + h1 + gap + h2]].forEach(([from, cap, y]) => {
    const row = list.slice(from, from + 6).map(l => l.ch);
    const pull = row.map((_, i) => near(ptr.x - (x + w * (i + .5) / 6), w * .17) * ptr.on * near(ptr.y - y + cap / 2, cap * 1.3));
    out.push(...fit(row, x, y, w, cap, pull.map(v => v * 90), pull.map(v => mix(wg, 900, v))));
  });
  return out;
}

function oneWord(s, now) {
  const small = 22, n = s.use.length, chars = s.use.map(i => NAME[i]);
  const room = H - small - 28, cap = Math.min(room, capFor(s.word, W, 800, .6));
  const y = small + 28 + (room - cap) / 2 + cap;
  const pull = chars.map((_, i) => near(ptr.x - W * (i + .5) / n, W * .16) * ptr.on);
  const row = fit(chars, 0, y, W, cap, pull.map(v => v * s.amp),
    pull.map((v, i) => clamp(s.wg(i) + v * 120, 100, 900)));
  const out = [];
  s.use.forEach((id, i) => { out[id] = row[i]; });
  let x = 0; // unused letters wait, small, above the word
  for (const id of s.rest) {
    const w = width(NAME[id], 100, 600) * small / CAP;
    out[id] = { x, y: small, w, cap: small, wd: 100, wg: 600 };
    x += w + 5;
  }
  return out;
}

function draw(now) {
  const b = stage.getBoundingClientRect(), px = ptr.x, py = ptr.y;
  ptr.x -= b.left; ptr.y -= b.top;
  const to = now_ ? oneWord(words[now_], now) : twoLines(letters, 0, 0, W, H, 700, now);
  ptr.x = px; ptr.y = py;
  shown = to.map((v, i) => {
    const t = from && !calm ? smooth((now - turned - ((i * 7) % 12) * 22) / 850) : 1;
    if (t >= 1) return v;
    const u = from[i], dir = i % 2 ? 1 : -1, arc = Math.sin(Math.PI * t) * dir, o = {};
    for (const k of ['x', 'y', 'w', 'cap', 'wd', 'wg']) o[k] = mix(u[k], v[k], t);
    o.y += arc * H * .08; o.r = mix(u.r || 0, 0, t) + arc * 7;
    return o;
  });
  letters.forEach((l, i) => {
    const rise = calm ? 1 : 1 - Math.pow(1 - clamp((now - born - i * 45) / 900, 0, 1), 4);
    paint(l, shown[i], Math.max(rise, .02));
  });
}
stage.onclick = () => {
  from = shown; turned = performance.now(); now_ = (now_ + 1) % words.length;
  $('said').textContent = words[now_].word;
};

/* ---------- project names widen as they reach the middle of the screen ---------- */
const names = [...document.querySelectorAll('.flex')].map(el => ({ el, wd: 50, hot: 0, key: 0, max: 150 }));
for (const n of names) {
  n.el.parentNode.addEventListener('pointerenter', () => n.hot = 1);
  n.el.parentNode.addEventListener('pointerleave', () => n.hot = 0);
}
function sizeNames() {
  for (const n of names) {
    const s = document.createElement('span'), room = n.el.clientWidth;
    s.textContent = n.el.textContent; s.style.cssText = 'position:absolute;visibility:hidden';
    n.el.append(s);
    const at = v => { s.style.fontVariationSettings = `"wdth" ${v},"wght" 800`; return s.getBoundingClientRect().width; };
    n.max = 50;
    for (let v = 150; v > 50; v -= 5) if (at(v) <= room) { n.max = v; break; }
    s.remove();
  }
}
function drawNames(dt) {
  for (const n of names) {
    const b = n.el.getBoundingClientRect();
    if (b.bottom < -80 || b.top > innerHeight + 80) continue;
    const c = near((b.top + b.height / 2 - innerHeight * .5) / innerHeight, .3);
    const t = calm ? 1 : clamp(c + n.hot * .5, 0, 1);
    n.wd = mix(n.wd, t, 1 - Math.exp(-dt * 7));
    const wd = Math.round(mix(50, n.max, clamp(n.wd, 0, 1)) * 4) / 4, wg = Math.round(mix(300, 800, clamp(n.wd, 0, 1)));
    if (n.key !== wd + wg * 1000) { n.key = wd + wg * 1000; n.el.style.fontVariationSettings = `"wdth" ${wd},"wght" ${wg}`; }
  }
}

/* ---------- run ---------- */
let then = 0;
function frame(now) {
  const dt = Math.min(.05, (now - then) / 1000 || .016);
  then = now;
  movePointer(now, dt);
  if (seen) draw(now);
  drawNames(dt);
  requestAnimationFrame(frame);
}
function start() {
  measure(); layout(); sizeNames();
  born = performance.now();
  ptr.x = ptr.tx = innerWidth / 2; ptr.y = ptr.ty = innerHeight / 2;
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; }).observe(stage);
  addEventListener('resize', () => { layout(); sizeNames(); });
  requestAnimationFrame(frame);
}
Promise.race([document.fonts.load('700 100px Anybody', NAME), new Promise(r => setTimeout(r, 3000))]).then(start, start);
}
