// Vistas colectivas: se actualizan solas mientras el resto del equipo responde.
import { TEAM_SIZE } from './config.js';
import { S, live, C, push, persist } from './state.js';
import { api } from './api.js';
import { h, svgEl, spinner, mascot } from './ui.js';
import { ROLES, KM, TEAM, SPECTRUM, roleColor, sameName, tilde, firstName } from './content.js';
import * as viz from './viz.js';

const app = () => document.getElementById('app');
const n = (d) => (d.people || []).length;
const answered = (d, key) => (d.people || []).filter((p) => p.a && p.a[key] != null && p.a[key] !== '').length;
const doneCount = (d) => (d.people || []).filter((p) => p.a && p.a.done2026).length;

function head(kicker, title, counterFn) {
  const counter = h('span', { class: 'live' }, '…');
  const el = h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, kicker), h('h1', {}, title)), counter);
  el.update = (d) => { counter.textContent = counterFn ? counterFn(d) : `${n(d)} de ${TEAM_SIZE} en la trama · se actualiza solo`; };
  return el;
}
const nextBar = (onNext, label = 'Seguir →') => h('div', { class: 'nextbar' }, h('button', { class: 'btn', onclick: onNext }, label));

/** Llama a la IA al entrar y cada minuto (el servidor decide si hay algo nuevo que procesar). */
function aiLoop() {
  api.refreshAI();
  const t = setInterval(() => api.refreshAI(), 75000 + Math.random() * 30000);
  return () => clearInterval(t);
}
/** Redibuja solo si los datos de esa visualización cambiaron. */
function once(el, data, fn) {
  const sig = JSON.stringify(data);
  if (el.__sig === sig) return;
  el.__sig = sig; fn();
}
const countBy = (arr) => arr.reduce((m, k) => { if (k != null && k !== '') m[k] = (m[k] || 0) + 1; return m; }, {});
const top = (obj, k = 6) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, k).map(([t, n]) => ({ t, n }));
const ai = (d) => d.ai || {};
const fix = (list) => (list || []).map((x) => ({ ...x, t: tilde(x.t) }));

/* ---------- Piezas de los tableros ---------- */
function kpi(label) {
  const num = h('div', { class: 'kpi__n' }, '0');
  const el = h('div', { class: 'kpi' }, num, h('div', { class: 'kpi__l' }, label));
  el.set = (v) => {
    if (typeof v !== 'number') { num.textContent = v; return; }
    const from = Number(num.dataset.v || 0); num.dataset.v = v;
    if (from === v) { num.textContent = v; return; }
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 900); num.textContent = Math.round(from + (v - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  return el;
}
function panel(title, span, ...body) {
  const sub = h('div', { class: 'panel__sub' });
  const el = h('section', { class: 'panel', style: `--span:${span}` }, h('h2', { class: 'panel__t' }, title), sub, ...body);
  el.sub = (t) => { sub.textContent = t || ''; };
  return el;
}
const waiting = (txt = 'Esperando las primeras respuestas…') => h('div', { class: 'waiting' }, h('i'), h('i'), h('i'), h('span', {}, txt));
function fillRank(box, items, opts) {
  items = items.slice().sort((a, b) => b.n - a.n);
  once(box, items, () => box.replaceChildren(items.length ? viz.rankList(items, opts) : waiting()));
}
const panelSvg = (h2 = 420) => { const s = svgEl('viz'); s.style.height = 'auto'; s.style.aspectRatio = `1000 / ${h2}`; return s; };

/* ---------- Home y puerta de resultados: la constelación ---------- */
function shortNames(names) {
  const first = (n) => String(n).trim().split(/\s+/);
  const base = names.map((n) => { const w = first(n); return w.length > 1 ? `${w[0]} ${w[1][0]}.` : w[0]; });
  return names.map((n, i) => base.filter((b) => b === base[i]).length > 1 ? first(n).slice(0, 2).join(' ') : base[i]);
}
function constellationScreen({ kicker, title, say, button, celebrate }) {
  const svg = svgEl('constellation');
  const count = h('div', { class: 'big' }, '…');
  const msg = h('p', { class: 'say__txt' }, say);
  const legend = h('div', { class: 'legend' }, ROLES.map((r) => h('span', {}, h('i', { style: `background:${roleColor(r)}` }), r)),
    h('span', {}, 'El color de cada estrella es su rol en la trama'));
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, kicker), h('h1', {}, title)),
    h('div', { class: 'home__count' }, count, h('span', { class: 'hint' }, `de ${TEAM_SIZE} estrellas encendidas`))),
  h('div', { class: 'say' + (celebrate ? ' say--big' : '') }, mascot(celebrate ? 'party' : 'mystic', celebrate ? 96 : 72), msg), svg, legend, h('div', { class: 'nextbar' }, button));
  if (celebrate) svg.classList.add('constellation--celebrate');
  return live((d) => {
    const ppl = d.people || [];
    const roster = TEAM.map((name) => ({ name, p: ppl.find((x) => sameName(x.name, name)) }));
    ppl.filter((x) => x.name && !TEAM.some((nm) => sameName(x.name, nm))).forEach((p) => roster.push({ name: p.name, p }));
    const shorts = shortNames(roster.map((r) => r.name));
    const me = S.name ? (roster.find((r) => sameName(r.name, S.name)) || {}).name : null;
    viz.constellation(svg, roster.map((r, i) => ({ name: r.name, short: shorts[i], on: !!(r.p && r.p.a && r.p.a.done2026) || (r.name === me && !!S.answers.done2026), role: (r.p && r.p.role) || (r.name === me ? S.role : '') })), me);
    const k = doneCount(d); count.textContent = k;
    if (k >= TEAM_SIZE) msg.textContent = '¡La constelación está completa! Todo el equipo ya tejió su parte.';
  });
}
export function home(go) {
  const finished = !!S.answers.done2026;
  const label = finished ? 'Ver los resultados →' : S.name ? 'Seguir con mis respuestas →' : 'Encender mi estrella →';
  return constellationScreen({
    kicker: 'Knowledge Management 2026', title: 'La constelación del equipo',
    say: finished ? 'Tu estrella ya brilla. Mira cómo se van encendiendo las demás.' : 'Cada estrella es alguien del equipo. Se enciende cuando termina sus respuestas. ¿Encendemos la tuya?',
    button: h('button', { class: 'btn', onclick: () => go(finished ? 'gate' : (S.qstep || 'welcome')) }, label)
  });
}
export function gate(onNext) {
  const first = !S.celebrated && !!S.answers.done2026;
  if (first) { S.celebrated = true; persist(); }
  return constellationScreen({
    kicker: 'Los resultados', title: first ? '¡Tu estrella se encendió!' : '¿Ya estamos todos?', celebrate: first,
    say: first ? `¡Gracias, ${firstName(S.name)}! Tu estrella ya brilla en la constelación del equipo. Mira cómo se van encendiendo las demás y, cuando quieras, vemos los resultados.`
      : 'Antes de mirar lo que tejimos, esperemos a que se enciendan las últimas estrellas. Los resultados se actualizan solos, así que también puedes entrar ya.',
    button: h('button', { class: 'btn', onclick: onNext }, 'Ver los resultados →')
  });
}

/* ---------- Matriz de roles ---------- */
export function matrixView(onNext) {
  const hd = head('Los resultados', 'La matriz de la trama', (d) => `${(d.people || []).filter((p) => p.role).length} de ${TEAM_SIZE} ya tienen su rol · se actualiza solo`);
  const svg = svgEl('viz'); svg.style.height = 'auto';
  const lines = h('div', { class: 'headlines' });
  const legend = h('div', { class: 'legend' }, ROLES.map((r) => h('span', {}, h('i', { style: `background:${roleColor(r)}` }), r)),
    h('span', {}, 'Arriba: explorar · abajo: sostener · izquierda: ideas y sistemas · derecha: personas'));
  app().append(hd, h('div', { class: 'twocol' }, h('div', {}, svg, legend), h('div', {}, h('div', { class: 'kicker' }, 'Knowledcito comenta en vivo'), lines)), nextBar(onNext, 'Ver los kudos →'));
  return live((d) => {
    hd.update(d);
    const ppl = (d.people || []).filter((p) => p.role);
    viz.matrix(svg, ppl, S.id);
    const c = countBy(ppl.map((p) => p.role)); const t = top(c, 4); const tot = ppl.length || 1;
    const msgs = [];
    if (t[0]) msgs.push(`Somos un equipo ${Math.round(t[0].n / tot * 100)}% ${t[0].t}.`);
    if (t[t.length - 1] && t.length > 1) msgs.push(`${t[t.length - 1].t} es la constelación más chiquita… y la más buscada.`);
    const last = ppl[ppl.length - 1]; if (last) msgs.push(`Acaba de aterrizar ${last.name}.`);
    msgs.push('Cada línea une a personas que respondieron parecido.');
    lines.replaceChildren(...msgs.map((m) => h('div', {}, m)));
  });
}

/* ---------- Tablero 2026 ---------- */
export function board2026(onNext) {
  const hd = head('Los resultados', 'Así tejimos 2026', (d) => `${doneCount(d)} de ${TEAM_SIZE} ya respondieron · se actualiza solo`);
  const k1 = kpi('personas contaron su año'), k2 = kpi('kudos cruzaron el equipo'), k3 = kpi('buzzwords distintas'), k4 = kpi('la buzzword del año');
  k4.classList.add('kpi--word');
  const themes = [['liked', 'Lo que más nos gustó'], ['hard', 'Lo que más nos costó'], ['surprised', 'Lo que nos sorprendió']]
    .map(([key, t]) => { const box = h('div'); const p = panel(t, 4, box); p.key = key; p.box = box; return p; });
  const credits = panelSvg(); const pCredits = panel('La red de gracias', 12, credits, h('div', { class: 'hint' }, 'Cada línea va de quien agradece a quien recibe. Pasa el mouse por un punto para ver quién es.'));
  const buzzBox = h('div'); const pBuzz = panel('Ranking de buzzwords', 6, buzzBox);
  const kmBox = h('div'); const pKm = panel('Nuestro aporte al conocimiento', 6, kmBox);
  const specBox = h('div', { class: 'specs specs--res' }); const pSpec = panel('Cómo somos · preguntas de espectro', 12, specBox);
  app().append(hd, h('div', { class: 'board' }, h('div', { class: 'kpis', style: '--span:12' }, k1, k2, k3, k4), ...themes, pBuzz, pKm, pCredits, pSpec), nextBar(onNext, 'Ver la matriz de roles →'));
  let first = true;
  const stopAI = aiLoop();
  const stop = live((d) => {
    hd.update(d);
    const ppl = d.people || []; const A = ai(d);
    if (first && !Object.keys(A).length) { spinner(true); setTimeout(() => spinner(false), 3000); }
    first = false;
    const pairs = viz.thanksPairs(ppl);
    const buzz = fix(A.buzz && A.buzz.length ? A.buzz : top(countBy(ppl.map((p) => (p.a || {}).buzz))));
    k1.set(doneCount(d)); k2.set(pairs.length); k3.set(new Set(ppl.map((p) => String((p.a || {}).buzz || '').trim().toLowerCase()).filter(Boolean)).size);
    k4.set(buzz[0] ? buzz[0].t : '…');
    themes.forEach((p) => { fillRank(p.box, fix(A[p.key]).slice(0, 5)); p.sub(tilde((A.headlines || {})[p.key] || '')); });
    if (ppl.length) viz.creditsNet(credits, ppl);
    pCredits.sub(pairs.length ? `${pairs.length} kudos cruzaron el equipo` : '');
    fillRank(buzzBox, buzz.slice(0, 6)); pBuzz.sub(A.buzzComment || '');
    const km = countBy(ppl.map((p) => (p.a || {}).km));
    fillRank(kmBox, KM.map((t) => ({ t, n: km[t] || 0 })).filter((x) => x.n).sort((a, b) => b.n - a.n));
    pKm.sub((A.headlines || {}).km || '');
    if (!specBox.children.length) specBox.replaceChildren(...SPECTRUM.map((q) => specResult(q)));
    once(specBox, ppl.map((p) => [p.id, p.role, (p.a || {}).sp1, (p.a || {}).sp2, (p.a || {}).sp3, (p.a || {}).sp4]), () => [...specBox.children].forEach((el) => el.draw(ppl)));
  });
  return () => { stop(); stopAI(); };
}
function specResult(q, ppl) {
  const svg = svgEl('swarm');
  const el = h('div', { class: 'spec' }, h('div', { class: 'spec__title' }, q.title),
    h('div', { class: 'spec__ends' }, h('span', {}, h('b', { class: 'emo' }, q.le), ' ', q.left), h('span', {}, q.right, ' ', h('b', { class: 'emo' }, q.re))), svg);
  el.draw = (people) => viz.spectrumSwarm(svg, people, q.key, S.id);
  return el;
}

/* ---------- Tablero de kudos ---------- */
export function kudos(onNext) {
  const hd = head('Los resultados', 'Kudos del equipo', (d) => `${allKudos(d).length} kudos · se actualiza solo`);
  const wall = h('div', { class: 'ribbons' });
  app().append(hd, h('div', { class: 'say' }, mascot('party', 64), h('p', { class: 'say__txt' }, 'Estos son los kudos que nos dimos este año. Pasa el mouse sobre una cinta para frenarla y leer con calma: alguno es para ti.')),
    wall, nextBar(onNext, 'Ver nuestro 2027 →'));
  const card = (k, cols) => h('article', { class: 'kudo', style: `--k:${cols[k.seed % 5]}` },
    h('div', { class: 'kudo__to' }, 'Para ', h('b', {}, k.to)), h('p', { class: 'kudo__why' }, `“${k.why}”`), h('div', { class: 'kudo__from' }, `de ${k.from}`));
  return live((d) => {
    hd.update(d);
    const list = allKudos(d);
    once(wall, list.map((k) => k.key), () => {
      if (!list.length) { wall.replaceChildren(waiting('Esperando los primeros kudos…')); return; }
      const cols = viz.palette();
      const nRows = list.length < 6 ? 1 : list.length < 16 ? 2 : 3;
      const rows = Array.from({ length: nRows }, () => []);
      list.forEach((k, i) => rows[i % nRows].push(k));
      wall.replaceChildren(...rows.map((r, i) => {
        // Se duplica la fila para que la cinta dé la vuelta sin cortes.
        const track = h('div', { class: 'ribbon__track', style: `animation-duration:${Math.max(30, r.length * 9)}s;animation-direction:${i % 2 ? 'reverse' : 'normal'}` },
          r.map((k) => card(k, cols)), r.map((k) => { const c = card(k, cols); c.setAttribute('aria-hidden', 'true'); return c; }));
        return h('div', { class: 'ribbon' }, track);
      }));
    });
  });
}
function allKudos(d) {
  const out = [];
  (d.people || []).forEach((p) => ((p.a && p.a.thanks) || []).forEach((t, i) => {
    if (!t || !t.why || !t.toName) return;
    const key = p.id + ':' + i + ':' + t.toName;
    let sd = 0; for (const ch of key) sd = (sd * 31 + ch.charCodeAt(0)) | 0;
    out.push({ key, seed: Math.abs(sd), to: t.toName, why: t.why, from: p.name || 'Alguien del equipo' });
  }));
  return out.sort((a, b) => a.seed - b.seed); // orden mezclado y estable: no agrupa por persona
}

/* ---------- Tablero 2027: red de palabras ---------- */
export function board2027(onNext) {
  const hd = head('Los resultados', 'La trama de 2027 empieza acá', (d) => `${answered(d, 'word2027')} de ${TEAM_SIZE} ya miraron hacia 2027 · se actualiza solo`);
  const net = svgEl('wordnet');
  const line = h('p', { class: 'wordnet__line' }, '…');
  const legend = h('div', { class: 'legend' }, h('span', {}, h('i', { style: `background:${'var(--c-exp)'}` }), 'Nuestra palabra para 2027'),
    h('span', {}, h('i', { style: 'background:var(--c-arq)' }), 'Lo que queremos atraer'), h('span', {}, 'Cada línea une la palabra y el deseo de una misma persona'));
  const ten = panelSvg(); const pTen = panel('Tensiones creativas', 12, ten); pTen.hidden = true;
  app().append(hd, line, h('div', { class: 'panel wordnet__wrap' }, net, legend), h('div', { class: 'board', style: 'margin-top:16px' }, pTen), nextBar(onNext, 'Ver nuestro árbol 2027 →'));
  const stopAI = aiLoop();
  const label = (s, max) => { const t = tilde(String(s || '').trim().replace(/\s+/g, ' ').toLowerCase()); const c = t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t; return c.charAt(0).toUpperCase() + c.slice(1); };
  const stop = live((d) => {
    hd.update(d);
    const ppl = d.people || []; const A = ai(d);
    const nodes = new Map(); const links = new Map();
    const add = (id, t, type) => { const n = nodes.get(id) || { id, t, type, n: 0 }; n.n++; nodes.set(id, n); };
    ppl.forEach((p) => {
      const a = p.a || {}; const w = a.word2027 ? label(a.word2027, 22) : ''; const at = a.attract ? label(a.attract, 30) : '';
      if (w) add('w:' + w.toLowerCase(), w, 'w');
      if (at) add('a:' + at.toLowerCase(), at, 'a');
      if (w && at) { const k = 'w:' + w.toLowerCase() + '|a:' + at.toLowerCase(); links.set(k, (links.get(k) || 0) + 1); }
    });
    const list = [...nodes.values()];
    const L = [...links.entries()].map(([k, n]) => { const [s, t] = k.split('|'); return { source: s, target: t, n }; });
    once(net, [list.map((x) => x.id + x.n), L.map((x) => x.source + x.target + x.n)], () => viz.wordNet(net, list, L));
    const topW = list.filter((x) => x.type === 'w').sort((a, b) => b.n - a.n)[0];
    const topA = list.filter((x) => x.type === 'a').sort((a, b) => b.n - a.n)[0];
    line.replaceChildren(...(topW ? [h('span', {}, 'Nuestra palabra: '), h('b', {}, topW.t)] : [h('span', {}, 'Esperando las primeras palabras…')]),
      ...(topA ? [h('span', { class: 'sep' }, ' · '), h('span', {}, 'Lo que más queremos atraer: '), h('b', { class: 'b2' }, topA.t)] : []));
    pTen.hidden = !A.tension;
    once(ten, A.tension, () => A.tension ? viz.tensionNet(ten, { ...A.tension, a: tilde(A.tension.a), b: tilde(A.tension.b) }) : d3.select(ten).selectAll('*').remove());
    pTen.sub(A.tension ? 'Al medio, quienes quieren las dos cosas. ¿Con cuál lado se quedan?' : '');
  });
  return () => { stop(); stopAI(); };
}

/* ---------- Árbol 2027: cada bolita es el mensaje de una persona ---------- */
const hashStr = (t) => { let x = 2166136261; for (const c of String(t)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
const nice = (s, max) => { const t = tilde(String(s || '').trim().replace(/\s+/g, ' ').toLowerCase()); const c = t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t; return c.charAt(0).toUpperCase() + c.slice(1); };
/** Huecos para colgar bolitas dentro del árbol, repartidos de arriba abajo en un orden estable y mezclado. */
const SLOTS = (() => {
  const out = [];
  for (let y = 168; y <= 600; y += 40) {
    const half = (y - 70) / 540 * 245 - 36;
    const cols = Math.max(1, Math.floor((half * 2) / 46) + 1);
    for (let i = 0; i < cols; i++) {
      const x = 300 - half + (cols === 1 ? half : (i * 2 * half) / (cols - 1));
      out.push({ x, y: y + ((i % 2) ? 8 : -6), k: hashStr(`${x}|${y}`) });
    }
  }
  return out.sort((a, b) => a.k - b.k);
})();
const BALL_COLORS = ['var(--c-exp)', 'var(--c-con)', 'var(--c-arq)', 'var(--c-tej)', '#FFFFFF'];

export function manifesto(onNext) {
  const hd = head('Los resultados', 'Nuestro árbol 2027', (d) => d.__words ? `${d.__words} deseos colgados · ${d.__people} personas · se actualiza solo` : 'Esperando los primeros deseos… · se actualiza solo');
  const svg = svgEl('tree');
  svg.setAttribute('viewBox', '0 0 600 700'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Árbol de Navidad: cada bolita es un deseo del equipo para 2027, más grande cuantas más personas lo eligieron');
  const hint = h('p', { class: 'tree__hint' }, 'Cada bolita es un deseo para 2027: cuanto más grande, más personas lo eligieron. Pasa el cursor por una bolita para ver cuántas.');
  app().append(hd, hint, h('div', { class: 'panel tree__panel' }, svg), nextBar(onNext, 'Ver el tapiz →'));

  const tree = d3.select(svg);
  const base = tree.append('g');
  base.append('rect').attr('x', 276).attr('y', 610).attr('width', 48).attr('height', 56).attr('rx', 6).attr('fill', '#7A4B2A');
  [[70, 300], [200, 440], [330, 610]].forEach(([tp, bottom]) => {
    const hw = (bottom - 70) / 540 * 245;
    base.append('path').attr('d', `M300 ${tp} L${300 + hw} ${bottom} Q300 ${bottom + 18} ${300 - hw} ${bottom} Z`).attr('fill', '#1E8C6B').attr('stroke', '#16B38A').attr('stroke-width', 2);
  });
  [[200, 300], [330, 450], [450, 590]].forEach(([y1, y2]) => {
    const w1 = (y1 - 70) / 540 * 245 - 10, w2 = (y2 - 70) / 540 * 245 - 10;
    base.append('path').attr('d', `M${300 - w1} ${y1} Q300 ${(y1 + y2) / 2 + 30} ${300 + w2} ${y2}`).attr('fill', 'none').attr('stroke', '#FFE14D').attr('stroke-width', 2.5).attr('stroke-dasharray', '2 7').attr('stroke-linecap', 'round').attr('opacity', .7);
  });
  const gBalls = tree.append('g');
  const gStar = tree.append('g').attr('class', 'tree__star');
  gStar.append('path').attr('d', d3.symbol(d3.symbolStar, 2600)()).attr('transform', 'translate(300 62)').attr('fill', '#FFE14D').attr('stroke', '#FFF6B3').attr('stroke-width', 2);
  const starTxt = gStar.append('text').attr('x', 348).attr('y', 58).attr('class', 'tree__startxt');
  const starSub = gStar.append('text').attr('x', 348).attr('y', 80).attr('class', 'tree__starsub');

  const stop = live((d) => {
    const ppl = (d.people || []).filter((p) => p.a && (p.a.word2027 || p.a.attract));
    const words = new Map();
    ppl.forEach((p) => [p.a.word2027, p.a.attract].forEach((w) => {
      const t = nice(w, 26); if (!t) return;
      const k = t.toLowerCase(); const o = words.get(k) || { id: k, t, n: 0, mine: false };
      o.n++; if (p.id === S.id) o.mine = true; words.set(k, o);
    }));
    const list = [...words.values()].sort((x, y) => y.n - x.n || hashStr(x.id) - hashStr(y.id));
    d.__words = list.length; d.__people = ppl.length; hd.update(d);
    const topW = list[0];
    starTxt.text(topW ? topW.t : '').style('font-size', topW && topW.t.length > 12 ? '18px' : null); starSub.text(topW ? `el deseo más repetido · ${topW.n}` : '');
    const rest = list.slice(1, 60);
    once(svg, rest.map((b) => b.id + b.n + b.mine), () => {
      const max = Math.max(1, ...rest.map((b) => b.n));
      // Se cuelgan por filas, de abajo (donde el árbol es ancho) hacia arriba: las más repetidas abajo, sin pisarse.
      const halfAt = (y) => (y - 70) / 540 * 245 - 12;
      let nodes, sc = 1.06, fits = false;
      // Si no entran, se achica todo un poco y se vuelve a colgar.
      while (!fits && sc > .45) {
        sc *= .94;
        nodes = rest.map((b) => ({ ...b, r: (11 + 19 * Math.sqrt(b.n / max)) * sc, tw: (b.t.length * 9.6 + 8) * sc, fs: 17 * sc }));
        let i = 0, base = 588;
        while (i < nodes.length && base > 205) {
          const row = []; let used = 0, rmax = 0;
          const room = 2 * halfAt(base - 18 * sc);
          while (i < nodes.length) {
            const b = nodes[i]; const w = Math.max(2 * b.r, b.tw) + 10 * sc;
            if (row.length && used + w > room) break;
            row.push({ b, w }); used += w; rmax = Math.max(rmax, b.r); i++;
          }
          const y = base - rmax; const gap = Math.max(0, (2 * halfAt(y) - used) / (row.length + 1));
          let x = 300 - halfAt(y) + gap;
          row.forEach(({ b, w }, k) => { b.x = x + w / 2; b.y = y + (k % 2 ? -5 : 4) * sc; x += w + gap; });
          base = y - rmax - 12 * sc;
        }
        fits = i >= nodes.length;
      }
      const sel = gBalls.selectAll('g.ball').data(nodes, (b) => b.id);
      sel.exit().remove();
      const en = sel.enter().append('g').attr('class', 'ball').attr('tabindex', 0)
        .on('click', function () { const on = this.classList.contains('on'); gBalls.selectAll('g.ball').classed('on', false); this.classList.toggle('on', !on); });
      en.append('title');
      en.on('mouseenter', function () { d3.select(this).raise(); });
      en.append('line').attr('class', 'ball__hook').attr('stroke', '#FFE14D').attr('stroke-width', 2);
      en.append('circle').attr('class', 'ball__c');
      en.append('circle').attr('class', 'ball__shine').attr('fill', '#fff').attr('opacity', .7);
      en.append('text').attr('class', 'ball__t');
      const all = en.merge(sel).classed('ball--lbl', true).classed('ball--mine', (b) => b.mine)
        .attr('aria-label', (b) => `${b.t}: ${b.n} ${b.n === 1 ? 'persona' : 'personas'}`);
      all.transition().duration(600).attr('transform', (b) => `translate(${b.x} ${b.y})`);
      all.select('title').text((b) => `${b.t} · ${b.n} ${b.n === 1 ? 'persona' : 'personas'}`);
      all.select('.ball__hook').attr('y1', (b) => -b.r - 7).attr('y2', (b) => -b.r);
      all.select('.ball__c').transition().duration(600).attr('r', (b) => b.r).attr('fill', (b) => BALL_COLORS[hashStr(b.id) % BALL_COLORS.length]);
      all.select('.ball__shine').attr('r', (b) => Math.max(2.5, b.r * .25)).attr('cx', (b) => -b.r * .35).attr('cy', (b) => -b.r * .35);
      all.select('.ball__t').attr('y', (b) => b.fs * .35).style('font-size', (b) => b.fs + 'px').text((b) => b.t);
      // Las bolitas con etiqueta van al frente para que su palabra no quede tapada.
    });
  });
  return () => { stop(); };
}

export function tapizView(onNext) {
  const hd = head('Los resultados', 'Esta es la trama que tejimos', (d) => `${(d.people || []).filter((p) => p.role).length} hilos`);
  const svg = svgEl('viz'); svg.style.height = 'auto';
  const legend = h('div', { class: 'legend' }, ROLES.map((r) => h('span', {}, h('i', { style: `background:${roleColor(r)}` }), r)),
    h('span', {}, 'Cada hilo es una persona · grosor = aporte al conocimiento · el tuyo es el más grueso'));
  app().append(hd, svg, legend, nextBar(onNext, 'Ver tu hilo →'));
  return live((d) => { hd.update(d); viz.tapiz(svg, d.people || [], S.id); });
}

/* ---------- Preguntas de espectro ---------- */
export function spectrum(onNext) {
  const err = h('div', { class: 'err', role: 'alert' });
  const rows = SPECTRUM.map((q) => {
    const btns = Array.from({ length: 5 }, (_, k) => h('button', { class: 'spec__pos', 'aria-label': `${q.title}: posición ${k + 1} de 5`,
      'aria-pressed': S.answers[q.key] === k ? 'true' : 'false', onclick: () => {
        btns.forEach((b, j) => b.setAttribute('aria-pressed', j === k ? 'true' : 'false'));
        err.textContent = '';
        push({ answers: { [q.key]: k } });
      } }));
    return h('div', { class: 'spec' }, h('div', { class: 'spec__title' }, q.title),
      h('div', { class: 'spec__ends' }, h('span', {}, h('b', { class: 'emo' }, q.le), ' ', q.left), h('span', {}, q.right, ' ', h('b', { class: 'emo' }, q.re))),
      h('div', { class: 'spec__line' }, btns));
  });
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'Tus respuestas · Cuatro preguntas rápidas'), h('h1', {}, '¿Dónde te ubicas?'))),
    h('div', { class: 'say' }, mascot('curious', 64), h('p', { class: 'say__txt' }, 'Sin pensarlo mucho: toca el punto de cada línea que más se parece a ti. Al final vas a ver dónde quedó todo el equipo.')),
    h('div', { class: 'specs' }, rows), err,
    h('div', { class: 'nextbar' }, h('button', { class: 'btn', onclick: () => {
      const miss = SPECTRUM.filter((q) => S.answers[q.key] == null);
      if (miss.length) { err.textContent = `Te falta ubicarte en: ${miss.map((q) => q.title).join(', ')}.`; return; }
      onNext();
    } }, 'Seguir →')));
}
