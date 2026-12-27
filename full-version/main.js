{
/* The twelve letters of NARESH PRABHU. Every word below is spelled with
   the same twelve elements; nothing is swapped, they only move. */
const NAME = 'NARESHPRABHU';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const root = document.documentElement;
root.classList.add('js');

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
  return { ch, el, hop: 0, v: 0, key: '' };
});

const FS = 300;
function paint(l, o, rise = 1) {
  const wd = Math.round(o.wd * 4) / 4, wg = Math.round(o.wg / 4) * 4, key = wd + '|' + wg;
  if (key !== l.key) { l.key = key; l.el.style.fontVariationSettings = `"wdth" ${wd},"wght" ${wg}`; }
  const sy = o.cap / CAP / FS * rise, sx = o.w / (width(l.ch, wd, wg) * FS);
  const y = o.y + l.hop - BASE * FS * sy;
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

/* ---------- the story: five words, one alphabet ---------- */
const INK = [43, 15, 46], LILAC = [205, 186, 255], ORANGE = [255, 95, 46], BUTTER = [255, 223, 107], WHITE = [255, 255, 255];
const words = [
  { bg: ORANGE, fg: INK, tx: INK },
  { word: 'PHRASE',  use: [6, 5, 2, 1, 4, 3],    bg: LILAC,  fg: INK,    tx: INK,   wg: () => 760, amp: 60 },
  { word: 'HUSH',    use: [5, 11, 4, 10],        bg: INK,    fg: LILAC,  tx: WHITE, wg: () => 100, amp: 14 },
  { word: 'SHAPE',   use: [4, 5, 1, 6, 3],       bg: BUTTER, fg: INK,    tx: INK,   wg: () => 860, amp: 130 },
  { word: 'SHARPEN', use: [4, 5, 1, 2, 6, 3, 0], bg: WHITE,  fg: ORANGE, tx: INK,   wg: i => 100 + i * 133, amp: 40 },
];
for (const w of words) if (w.use) w.rest = [...NAME].map((_, i) => i).filter(i => !w.use.includes(i));

const story = $('top'), stage = $('stage'), caps = [...document.querySelectorAll('.cap')];
const letters = makeLetters($('glyphs')), tail = makeLetters($('end'));
let W = 0, H = 0, G = 0, capH = 0, p = 0, born = 0, seen = true, seenEnd = false;

function layout() {
  W = stage.clientWidth; H = stage.clientHeight;
  G = Math.max(W * .04, 16);
  capH = Math.max(...caps.map(c => c.offsetHeight)) + clamp(H * .04, 20, 40);
  for (const l of [...letters, ...tail]) l.el.style.fontSize = FS + 'px';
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
  const small = 24, top = 76 + small, w = W - G * 2, n = s.use.length;
  const chars = s.use.map(i => NAME[i]);
  const room = H - top - capH - 56;
  const cap = Math.min(room, capFor(s.word, w, 800, .6));
  const y = top + 28 + (room - cap) / 2 + cap;
  const pull = chars.map((_, i) => near(ptr.x - (G + w * (i + .5) / n), w * .16) * ptr.on);
  const shape = s.word === 'SHAPE' && !calm;
  const row = fit(chars, G, y, w, cap,
    pull.map((v, i) => v * s.amp + (shape ? 34 * Math.sin(now / 620 + i * 1.7) : 0)),
    pull.map((v, i) => clamp(s.wg(i) + v * (s.word === 'HUSH' ? 160 : 120), 100, 900)));
  if (s.word === 'PHRASE' && !calm) row.forEach((o, i) => { // spoken rhythm
    const b = .06 * (1 + Math.sin(now / 480 - i * .9)); o.cap *= 1 - b; o.y -= o.cap * b * .5;
  });
  const out = [];
  s.use.forEach((id, i) => { out[id] = row[i]; });
  // unused letters wait, small, under the navigation
  const fs = small / CAP;
  let x = G;
  for (const id of s.rest) {
    const lw = width(NAME[id], 100, 600) * fs;
    out[id] = { x, y: top, w: lw, cap: small, wd: 100, wg: 600 };
    x += lw + 5;
  }
  return out;
}

const state = (i, now) => i === 0
  ? twoLines(letters, G, 78, W - G * 2, H - 78 - capH - 26, 700, now)
  : oneWord(words[i], now);
const rgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t)))})`;

function drawStory(now, dt) {
  const range = story.offsetHeight - H;
  const goal = clamp(-story.getBoundingClientRect().top / range, 0, 1) * (words.length - 1);
  p = calm ? Math.round(goal) : mix(p, goal, 1 - Math.exp(-dt * 8));
  if (Math.abs(p - goal) < .0005) p = goal;
  const a = Math.min(words.length - 2, Math.floor(p)), f = p - a;
  const A = f < .8 ? state(a, now) : null, B = f > .2 ? state(a + 1, now) : null;
  letters.forEach((l, i) => {
    const late = ((i * 7) % 12) / 12 * .16;            // letters leave one after another
    const t = smooth((f - .24 - late) / .36);
    let o;
    if (t === 0 || !B) o = A ? A[i] : B[i];
    else if (t === 1 || !A) o = B[i];
    else {
      const u = A[i], v = B[i], arc = Math.sin(Math.PI * t), dir = i % 2 ? 1 : -1;
      o = { x: mix(u.x, v.x, t), y: mix(u.y, v.y, t) + dir * arc * H * .07, w: mix(u.w, v.w, t), cap: mix(u.cap, v.cap, t), wd: mix(u.wd, v.wd, t), wg: mix(u.wg, v.wg, t), r: dir * arc * 7 };
    }
    const rise = calm ? 1 : 1 - Math.pow(1 - clamp((now - born - i * 45) / 900, 0, 1), 4);
    paint(l, o, Math.max(rise, .02));
  });
  const c = smooth((f - .32) / .36), s = words[a], n = words[a + 1];
  stage.style.background = rgb(s.bg, n.bg, c);
  stage.style.color = c < .5 ? `rgb(${s.tx})` : `rgb(${n.tx})`;
  letters[0].el.parentNode.style.color = rgb(s.fg, n.fg, c);
  caps.forEach((el, i) => {
    const d = p - i, o = clamp((.42 - Math.abs(d)) / .14, 0, 1);
    el.style.opacity = o;
    el.style.transform = `translateY(${(-d * 60).toFixed(1)}px)`;
  });
}

function drawEnd(now) {
  const host = $('end'), b = host.getBoundingClientRect(), w = b.width, h = b.height;
  const save = ptr.x, saveY = ptr.y;
  ptr.x -= b.left; ptr.y -= b.top;
  if (w < 760) twoLines(tail, 0, 0, w, h - 16, 700, now).forEach((o, i) => paint(tail[i], o));
  else {
    const chars = [...NAME], gap = w * .03, cap = Math.min(h * .86, capFor(NAME, w - gap, 700));
    const pull = chars.map((_, i) => near(ptr.x - w * (i + .5) / 12, w * .12) * ptr.on);
    fit(chars, 0, h - 28, w - gap, cap, pull.map(v => v * 100), pull.map(v => mix(560, 900, v)))
      .forEach((o, i) => { if (i > 5) o.x += gap; paint(tail[i], o); });
  }
  ptr.x = save; ptr.y = saveY;
}

/* ---------- hops: press a letter key, or click the letters ---------- */
const kick = (l, v) => { if (!calm) l.v -= v; };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1) return;
  for (const l of [...letters, ...tail]) if (l.ch === e.key.toUpperCase()) kick(l, 900);
});
for (const [host, set] of [[$('glyphs'), letters], [$('end'), tail]])
  host.addEventListener('pointerdown', e => {
    for (const l of set) {
      const b = l.el.getBoundingClientRect(), d = Math.abs(e.clientX - b.left - b.width / 2);
      setTimeout(kick, d * .35, l, 760 * near(d, innerWidth * .4));
    }
  });
function spring(set, dt) {
  for (const l of set) {
    if (!l.v && !l.hop) continue;
    l.v += (-190 * l.hop - 13 * l.v) * dt; l.hop += l.v * dt;
    if (Math.abs(l.v) < 1 && Math.abs(l.hop) < .2) l.v = l.hop = 0;
  }
}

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

/* ---------- headings gain weight, one letter at a time ---------- */
for (const h of document.querySelectorAll('.big')) {
  const text = h.textContent;
  let i = 0;
  const sr = document.createElement('span'), art = document.createElement('span');
  sr.className = 'sr'; sr.textContent = text; art.ariaHidden = 'true';
  text.split(' ').forEach((word, k) => {
    if (k) art.append(' ');
    const w = document.createElement('span'); w.className = 'w';
    for (const ch of word) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; c.style.setProperty('--i', i++); w.append(c); }
    art.append(w);
  });
  h.replaceChildren(sr, art);
}
function lockHeadings() { // reserve the final widths so nothing reflows
  const cs = [...document.querySelectorAll('.big .c')];
  for (const c of cs) { c.style.width = ''; c.style.transition = 'none'; c.style.fontVariationSettings = '"wght" 800'; }
  const w = cs.map(c => c.getBoundingClientRect().width / parseFloat(getComputedStyle(c).fontSize));
  cs.forEach((c, i) => { c.style.width = w[i] + 'em'; c.style.fontVariationSettings = ''; });
  document.body.offsetWidth;
  for (const c of cs) c.style.transition = '';
}

/* ---------- timeline ---------- */
const today = new Date(), now0 = today.getFullYear() + today.getMonth() / 12;
const Y0 = 2016, Y1 = Math.max(2028, Math.ceil(now0)), pct = y => (y - Y0) / (Y1 - Y0) * 100;
const path = [
  [2016 + 7 / 12, 2020 + 5 / 12, 'B.E. Computer Science', 'KLE Technological University', '2016 to 2020'],
  [2019.5, 2019 + 10 / 12, 'Summer intern', 'DheWish Industrie', 'Jul to Oct 2019'],
  [2020 + 7 / 12, 2023.75, 'Software developer', 'Accenture', '2020 to 2023'],
  [2023.75, now0, 'M.Sc. AI and Machine Learning', 'TU Darmstadt', '2023 to now'],
  [2026 + 2 / 12, now0, 'AI developer, working student', 'HEAT', 'Mar 2026 to now'],
];
$('line').innerHTML = path.map(([a, b, t, d, y]) =>
  `<li><div class="track"><i style="left:${pct(a)}%;width:${pct(b) - pct(a)}%"></i></div><div><h3>${t}</h3><p>${d}</p><span>${y}</span></div></li>`).join('');
for (let y = Y0; y < Y1; y += 2) {
  const s = document.createElement('span'); s.textContent = y; s.style.left = pct(y) + '%'; $('years').append(s);
}

/* ---------- grounded or silent: the demo ---------- */
const asks = [
  { q: 'Must a chatbot say it is one?', src: 'Article 50, page 82',
    t: ['… ', 'the natural persons concerned are informed that they are interacting with an AI system, unless this is obvious', ' …'],
    a: 'Yes, unless it is obvious.', c: '[p. 82]' },
  { q: 'What are the fines?', src: 'Article 99, page 115',
    t: ['… ', 'administrative fines of up to EUR 35 000 000 or, if the offender is an undertaking, up to 7 % of its total worldwide annual turnover', ' …'],
    a: 'For prohibited practices, up to €35 million or 7% of turnover, whichever is higher.', c: '[p. 115]' },
  { q: 'Does my team need AI training?', src: 'Article 4, page 51',
    t: ['… ', 'take measures to ensure, to their best extent, a sufficient level of AI literacy of their staff', ' …'],
    a: 'Yes, you must take measures to build AI literacy.', c: '[p. 51]' },
  { q: 'Apple pie recipe?', src: 'No matching passage',
    t: ['', '', ''],
    a: 'Not found in the source.', c: '' },
];
let typing = 0;
function ask(i, animate = true) {
  const d = asks[i], sheet = $('sheet'), m = document.createElement('mark'), b = document.createElement('b');
  document.querySelectorAll('#qs button').forEach((el, k) => el.setAttribute('aria-pressed', k === i));
  $('src').textContent = d.src;
  m.textContent = d.t[1];
  $('quote').replaceChildren(d.t[0], ...(d.t[1] ? [m] : []), d.t[2]);
  sheet.classList.remove('lit'); sheet.classList.toggle('quiet', !d.c);
  sheet.offsetWidth; sheet.classList.add('lit');
  b.textContent = d.c;
  clearTimeout(typing);
  const show = () => $('ans').replaceChildren(d.a + ' ', b);
  if (!animate || calm) return show();
  $('ans').textContent = '';
  typing = setTimeout(() => { show(); $('ans').animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' }); }, 650);
}
asks.forEach((d, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = d.q; b.onclick = () => ask(i); $('qs').append(b);
});
ask(0, false);

$('copy').onclick = async e => {
  let ok = true;
  try { await navigator.clipboard.writeText('nareshprabhu13@gmail.com'); } catch { ok = false; }
  e.target.textContent = ok ? 'Copied' : 'Select the address to copy';
  setTimeout(() => e.target.textContent = 'Copy email', 2000);
};

/* ---------- run ---------- */
const enter = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); enter.unobserve(e.target); } }, { rootMargin: '0px 0px -12% 0px' });
const watch = new IntersectionObserver(es => { for (const e of es) e.target === stage ? seen = e.isIntersecting : seenEnd = e.isIntersecting; });

let then = 0;
function frame(now) {
  const dt = Math.min(.05, (now - then) / 1000 || .016);
  then = now;
  movePointer(now, dt);
  if (seen) { spring(letters, dt); drawStory(now, dt); }
  if (seenEnd) { spring(tail, dt); drawEnd(now); }
  drawNames(dt);
  requestAnimationFrame(frame);
}
function start() {
  measure(); layout(); lockHeadings(); sizeNames();
  born = performance.now();
  ptr.x = ptr.tx = innerWidth / 2; ptr.y = ptr.ty = innerHeight / 2;
  document.querySelectorAll('.big,li').forEach(el => enter.observe(el));
  watch.observe(stage); watch.observe($('end'));
  let lastW = innerWidth;
  addEventListener('resize', () => { layout(); if (innerWidth !== lastW) { lastW = innerWidth; sizeNames(); } });
  requestAnimationFrame(frame);
}
Promise.race([
  Promise.all([document.fonts.load('700 100px Anybody', NAME), document.fonts.load('600 17px "Instrument Sans"')]),
  new Promise(r => setTimeout(r, 3000)),
]).then(start, start);
}
