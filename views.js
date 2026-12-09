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
  app().append(hd, line, h('div', { class: 'panel wordnet__wrap' }, net, legend), h('div', { class: 'board', style: 'margin-top:16px' }, pTen), nextBar(onNext, 'Ver nuestro manifiesto →'));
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

/* ---------- Cierre colectivo ---------- */
export function manifesto(onNext) {
  const hd = head('Los resultados', 'Nuestro manifiesto 2027', () => 'Un borrador hecho con las palabras del equipo, para seguir escribiéndolo juntos');
  const lines = h('div', { class: 'mlines' });
  let k = 0, shown = [];
  const more = h('button', { class: 'btn btn--ghost', onclick: () => { k++; draw(); } }, 'Siguiente línea');
  app().append(hd, lines, h('div', { class: 'row', style: 'margin-top:18px' }, more), nextBar(onNext, 'Ver el tapiz →'));
  function draw() {
    lines.replaceChildren(...shown.slice(0, k + 1).map((l, i) => h('div', { class: 'mline' + (i === k ? ' mline--now' : '') }, h('span', {}, l.line))));
    more.disabled = k >= shown.length - 1;
  }
  const stopAI = aiLoop();
  const stop = live((d) => {
    hd.update(d);
    const m = ai(d).manifesto || [];
    if (!m.length) { lines.replaceChildren(h('div', { class: 'hint' }, 'Knowledcito está juntando las palabras del equipo…')); return; }
    shown = m; draw();
  });
  return () => { stop(); stopAI(); };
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
