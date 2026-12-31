{
/* Ask this page: finds the passage that best covers the question, quotes it and
   links to its place on the page. Below the cutoff it declines to answer.
   Runs in the browser; questions are not sent anywhere. */
const CUTOFF = .55;
const IGNORE = new Set(('a an and any anything are at be been can could did do does done ever for from give had has have he her him his how i in is it its ' +
  'know me my naresh of on or prabhu she so tell than that the their them there they this to us was we were what when where which who why will with would you your ' +
  'about write best interesting like main many most recent course handle platform platforms system systems take taken took experience experienced familiar good job kind project projects skill skills some thing things tool tools use used using work worked working build built').split(' '));
/* Words visitors use, and the words this page uses. */
const ALSO = {
  rag: 'embeddings retrieval semantic', retrieval: 'embeddings semantic', cloud: 'aws', amazon: 'aws', frontend: 'react', backend: 'node', database: 'postgresql sql', databases: 'postgresql sql',
  study: 'm.sc b.e', studied: 'm.sc b.e', degree: 'm.sc b.e', education: 'm.sc b.e', university: 'm.sc b.e', master: 'm.sc', masters: 'm.sc',
  live: 'based', living: 'based', located: 'based', location: 'based', move: 'relocating', relocate: 'relocating', contact: 'gmail', email: 'gmail', reach: 'gmail', hire: 'gmail',
  speak: 'english', language: 'english programming', languages: 'english programming', lead: 'led', leadership: 'led', llm: 'rag claude', llms: 'rag claude', ml: 'machine',
  courses: 'foundations', shipped: 'rollout', production: 'rollout', current: 'present', currently: 'present', logistics: 'shipments', evaluate: 'evaluation', evaluated: 'evaluation', security: 'row-level', privacy: 'gdpr-compliant', gdpr: 'gdpr-compliant'
};
/* Words that mean something else on this page, so only the replacement counts. */
const INSTEAD = { test: 'pytest unit', testing: 'pytest unit', scale: '40,000', biggest: '40,000', largest: '40,000', bachelor: 'b.e', bachelors: 'b.e', manager: '-' };
const stem = w => w.length > 4 ? w.replace(/(ing|ed|es|e|s)$/, '') : w;
const words = t => (t.toLowerCase().replace(/[’']s\b/g, '').match(/[a-z0-9+#äöüß][a-z0-9+#.,\-äöüß]*/g) || []).map(w => w.replace(/[.,\-]+$/, ''));
const clean = t => t.replace(/\s+/g, ' ').trim();

const passages = [];
const add = (el, name, weight, text = clean(el.textContent)) => passages.push({ el, name, weight, text, own: new Set(words(text).map(stem)), title: new Set(words(name).map(stem)) });
for (const item of document.querySelectorAll('.pick > li')) {
  const name = clean(item.querySelector('button').textContent), row = item.querySelector('.row'), more = item.querySelector('.more');
  for (const p of more.querySelectorAll('.sum')) add(p, name, 1);
  for (const p of more.querySelectorAll(':scope > ul > li')) add(p, name, .99);
  for (const p of more.querySelectorAll('.by')) add(p, name, .9);
  for (const g of more.querySelectorAll('.courses > div')) add(g, name, .8, `${clean(g.firstElementChild.textContent)}: ${[...g.querySelectorAll('li')].map(l => clean(l.textContent)).join(', ')}`);
  add(row, name, .95, [...row.querySelectorAll('p')].map(p => clean(p.textContent)).join(', '));
}
for (const d of document.querySelectorAll('#skills dl > div')) add(d, 'Skills', .85, `${d.children[0].textContent}: ${d.children[1].textContent}`);
add(document.querySelector('.mail'), 'Contact', 1);
add(document.querySelector('#contact p'), 'Contact', 1);
for (const a of document.querySelectorAll('#contact .links a')) add(a, 'Contact', 1.01, `${a.textContent}: ${a.href.replace(/^https:\/\/(www\.)?|\/$/g, '')}`);

const count = {};
for (const p of passages) for (const w of new Set([...p.own, ...p.title])) count[w] = (count[w] || 0) + 1;
const rarity = w => Math.log(1 + passages.length / (count[w] || .1));

function find(question) {
  const all = words(question);
  let terms = [...new Set(all.filter(w => !IGNORE.has(w)))];
  if (all.includes('programming')) terms = ['python', 'java', 'javascript', 'sql'];
  if (!terms.length) {
    const has = (...w) => w.some(x => all.includes(x));
    if (has('where')) terms = ['based'];
    else if (has('project', 'projects', 'build', 'built')) return passages.find(p => p.el.closest('#projects'));
    else if (has('experience', 'job', 'work', 'worked', 'working')) return passages.find(p => p.el.closest('#experience'));
    else if (has('skill', 'skills', 'tool', 'tools')) return passages.find(p => p.name === 'Skills');
    else return null;
  }
  const asked = terms.map(t => ({ t: INSTEAD[t] ? '' : stem(t), also: (INSTEAD[t] || ALSO[t] || '').split(' ').filter(Boolean).map(stem) }));
  const weight = a => count[a.t] || !a.also.length ? rarity(a.t) : Math.max(...a.also.map(rarity));
  const total = asked.reduce((s, a) => s + weight(a), 0);
  let best = null, top = 0;
  for (const p of passages) {
    let s = 0;
    for (const a of asked) s += weight(a) * (p.own.has(a.t) ? 1 : p.title.has(a.t) ? .95 : a.also.some(w => p.own.has(w)) ? .9 : 0);
    s = s / total * p.weight;
    if (s > top) { top = s; best = p; }
  }
  return top >= CUTOFF ? best : null;
}

const form = document.getElementById('ask'), box = form.querySelector('input'), out = document.getElementById('answer');
const clear = document.getElementById('clear');
const quote = out.querySelector('q'), none = out.querySelector('.none'), source = out.querySelector('button');
let hit = null;
const unmark = () => { for (const e of document.querySelectorAll('.cited')) e.classList.remove('cited'); };
function reset() {
  box.value = '';
  hit = null;
  out.hidden = clear.hidden = true;
  unmark();
  box.focus();
}
function answer() {
  clear.hidden = !box.value;
  if (!box.value.trim()) return;
  hit = find(box.value);
  out.hidden = false;
  quote.hidden = source.hidden = !hit;
  none.hidden = !!hit;
  quote.textContent = hit ? hit.text : '';
  source.textContent = hit ? `Source: ${hit.name}` : '';
}
box.addEventListener('input', () => clear.hidden = !box.value && out.hidden);
box.addEventListener('keydown', e => { if (e.key === 'Escape') reset(); });
clear.onclick = reset;
form.addEventListener('submit', e => { e.preventDefault(); answer(); });
for (const b of document.querySelectorAll('.try button')) b.onclick = () => { box.value = b.textContent; answer(); };
source.onclick = () => {
  unmark();
  const b = hit.el.closest('.more') && hit.el.closest('.pick > li').querySelector('button');
  if (b && b.getAttribute('aria-expanded') === 'false') b.click();
  hit.el.classList.add('cited');
  hit.el.scrollIntoView({ block: 'center' });
};
window.askPage = find;
}
