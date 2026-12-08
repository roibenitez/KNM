// Vistas colectivas: se actualizan solas mientras el resto del equipo responde.
import { TEAM_SIZE } from './config.js';
import { S, live, C, push, refresh } from './state.js';
import { api } from './api.js';
import { h, svgEl, carousel, spinner } from './ui.js';
import { ROLES, KM, TEAM, SPECTRUM, color, roleColor, sameName, firstName } from './content.js';
import * as viz from './viz.js';

const app = () => document.getElementById('app');
const n = (d) => (d.people || []).length;
const answered = (d, key) => (d.people || []).filter((p) => p.a && p.a[key] != null).length;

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
  const t = setInterval(() => api.refreshAI(), 60000);
  return () => clearInterval(t);
}
/** Redibuja solo si los datos de esa visualización cambiaron. */
function once(svg, data, fn) {
  const sig = JSON.stringify(data);
  if (svg.__sig === sig) return;
  svg.__sig = sig; fn();
}
const countBy = (arr) => arr.reduce((m, k) => { if (k != null && k !== '') m[k] = (m[k] || 0) + 1; return m; }, {});
const top = (obj, k = 6) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, k).map(([t, n]) => ({ t, n }));
const ai = (d) => d.ai || {};

function slidesView({ kicker, title, slides, onNext, counter, extra }) {
  const hd = head(kicker, title, counter);
  let data = C.data || { people: [] };
  const car = carousel(slides, (cur) => {
    cur.head.textContent = typeof cur.slide.headline === 'function' ? cur.slide.headline(data) : cur.slide.headline;
    cur.slide.render(cur.viz, data);
  });
  app().append(hd, car, extra || '', nextBar(onNext));
  let first = true;
  const stopAI = aiLoop();
  const stop = live((d) => {
    data = d; hd.update(d);
    if (first && !Object.keys(ai(d)).length) { spinner(true); setTimeout(() => spinner(false), 4000); }
    first = false; car.redraw();
  });
  return () => { stop(); stopAI(); };
}

const shortName = (n) => { const w = String(n).trim().split(/\s+/); return w.length > 1 ? `${w[0]} ${w[1][0]}.` : w[0]; };
const done = (d) => (d.people || []).filter((p) => p.a && p.a.done2026).length;

/* ---------- Lo que tejimos · lo que nos pasó ---------- */
export function recorrido(onNext) {
  const theme = (key, kicker, fallback, center) => ({
    kicker, foot: 'La IA agrupa las respuestas abiertas en temas · tamaño = cuántas personas lo mencionaron. Pregunta al grupo: ¿quién quiere contar su escena?',
    headline: (d) => (ai(d).headlines || {})[key] || fallback,
    render: (svg, d) => once(svg, ai(d)[key], () => viz.radial(svg, center, (ai(d)[key] || []).slice(0, 6), { label: kicker }))
  });
  return slidesView({
    kicker: 'Lo que tejimos en 2026', title: 'Nuestro 2026, desde donde cada quien lo vivió', onNext,
    counter: (d) => `${done(d)} de ${TEAM_SIZE} ya contaron su año · se actualiza solo`,
    slides: [
      theme('liked', 'Lo que nos gustó', 'Lo que más nos gustó', 'Nos gustó'),
      theme('hard', 'Lo que nos costó', 'Lo que más nos costó (sin culpas)', 'Nos costó'),
      theme('surprised', 'Lo que nos sorprendió', 'Lo que más nos sorprendió', 'Nos sorprendió')
    ]
  });
}

/* ---------- Capítulo 2 ---------- */
export function matrixView(onNext) {
  const hd = head('Lo que tejimos en 2026', 'La matriz de la trama', (d) => `${(d.people || []).filter((p) => p.role).length} de ${TEAM_SIZE} ya tienen su rol · se actualiza solo`);
  const svg = svgEl('viz'); svg.style.height = 'auto';
  const lines = h('div', { class: 'headlines' });
  const legend = h('div', { class: 'legend' }, ROLES.map((r) => h('span', {}, h('i', { style: `background:${roleColor(r)}` }), r)),
    h('span', {}, 'Arriba: explorar · abajo: sostener · izquierda: ideas y sistemas · derecha: personas'));
  app().append(hd, h('div', { class: 'twocol' }, h('div', {}, svg, legend), h('div', {}, h('div', { class: 'kicker' }, 'La Trama comenta en vivo'), lines)), nextBar(onNext, 'Ver lo que nos pasó →'));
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

export function nuestroAnio(onNext) {
  const cols = () => viz.palette();
  return slidesView({
    kicker: 'Lo que tejimos en 2026', title: 'Así quedó tejido 2026', onNext,
    slides: [
      { kicker: 'La trama del equipo', foot: 'Cada punto es una persona, agrupada por su rol. Las punteadas unen roles distintos que se agradecieron.',
        headline: (d) => { const t = top(countBy((d.people || []).map((p) => p.role)), 1)[0]; return t ? `${n(d)} hilos, 4 constelaciones. La más grande: ${t.t}` : 'La trama del equipo'; },
        render: (svg, d) => {
          const byId = new Map((d.people || []).map((p) => [p.id, p]));
          const cross = viz.thanksPairs(d.people || []).filter(([a, b]) => byId.get(a).role !== byId.get(b).role);
          viz.clusterNet(svg, ROLES.map((r) => ({ key: r, label: r, color: roleColor(r), items: (d.people || []).filter((p) => p.role === r).map((p) => ({ id: p.id, label: p.name })) })), { cross, label: 'Personas por rol' });
        } },
      { kicker: 'Nuestro aporte al conocimiento', foot: 'Cinco núcleos del ciclo de Knowledge Management. Cada punto es una persona.',
        headline: (d) => (ai(d).headlines || {}).km || (() => { const t = top(countBy((d.people || []).map((p) => (p.a || {}).km)), 1)[0]; return t ? `Nuestro verbo del año: ${t.t.toLowerCase()}` : 'Nuestro aporte al conocimiento'; })(),
        render: (svg, d) => viz.clusterNet(svg, KM.map((k, i) => ({ key: k, label: k, color: cols()[i], items: (d.people || []).filter((p) => (p.a || {}).km === k).map((p) => ({ id: p.id, label: p.name })) })), { label: 'Aporte al conocimiento' }) },
      { kicker: 'Créditos', foot: 'Cada línea va de quien agradece a quien recibe. Los puntos más grandes recibieron más gracias.',
        headline: (d) => `${viz.thanksPairs(d.people || []).length} agradecimientos cruzaron el equipo`,
        render: (svg, d) => viz.creditsNet(svg, d.people || []) },
      { kicker: 'Canciones que nos conectan', foot: 'La IA agrupa por canción y por género. La playlist del equipo suena en las pausas.',
        headline: (d) => { const s = (ai(d).songs || [])[0]; return s ? `“${s.t}” unió a ${s.n} personas` : 'Canciones que nos conectan'; },
        render: (svg, d) => once(svg, ai(d).songs, () => viz.radial(svg, 'Playlist', (ai(d).songs || top(countBy((d.people || []).map((p) => (p.a || {}).song)))).slice(0, 6), { label: 'Canciones del equipo' })) }
    ]
  });
}

/* ---------- Intermedio · ranking ---------- */
export function buzz(onNext) {
  const hd = head('Una pausa · Ranking en vivo', 'La buzzword del año es…', (d) => `${answered(d, 'buzz')} votos · cada punto es un voto`);
  const board = h('div', { class: 'headlines' });
  const comment = h('div', { class: 'headlines' });
  app().append(hd, h('div', { class: 'twocol' }, board, h('div', {}, h('div', { class: 'kicker' }, 'La Trama comenta'), comment)), nextBar(onNext, 'Ver cómo va la trama →'));
  const stopAI = aiLoop();
  const stop = live((d) => {
    hd.update(d);
    const rows = (ai(d).buzz && ai(d).buzz.length ? ai(d).buzz : top(countBy((d.people || []).map((p) => (p.a || {}).buzz)))).slice(0, 6);
    const max = rows[0] ? rows[0].n : 1; const cols = viz.palette();
    board.replaceChildren(...rows.map((r, i) => h('div', { style: 'display:flex;gap:14px;align-items:center;background:transparent;padding:4px 0' },
      h('b', { style: `width:190px;font-size:${i ? 18 : 24}px` }, r.t),
      h('span', { style: 'display:flex;flex-wrap:wrap;gap:4px;flex:1' }, Array.from({ length: r.n }, () => h('i', { style: `width:13px;height:13px;border-radius:50%;display:inline-block;background:${cols[i % 5]}` }))),
      h('span', {}, String(r.n)))));
    comment.replaceChildren(h('div', {}, ai(d).buzzComment || (rows[0] ? `“${rows[0].t}” va ganando. ${max > 5 ? 'Nadie se sorprende.' : 'Todavía hay partido.'}` : 'Esperando los primeros votos…')));
  });
  return () => { stop(); stopAI(); };
}

/* ---------- Capítulo 3 ---------- */
export function futuro(onNext) {
  return slidesView({
    kicker: '2027 · Lo que vamos a tejer', title: 'La trama de 2027 empieza acá', onNext,
    counter: (d) => `${answered(d, 'word2027')} de ${TEAM_SIZE} ya miraron hacia 2027 · se actualiza solo`,
    slides: [
      { kicker: 'La palabra de 2027', foot: 'Tamaño = cuántas personas eligieron esa palabra.',
        headline: (d) => { const t = top(countBy((d.people || []).map((p) => ((p.a || {}).word2027 || '').toLowerCase())), 1)[0]; return t ? `Nuestra palabra es “${t.t}”` : 'La palabra de 2027'; },
        render: (svg, d) => { const w = top(countBy((d.people || []).map((p) => ((p.a || {}).word2027 || '').toLowerCase())), 9); once(svg, w, () => viz.radial(svg, w[0] ? w[0].t : '2027', w.slice(1), { label: 'Palabras para 2027' })); } },
      { kicker: 'De 2026 a 2027', foot: 'A la izquierda lo que soltamos; a la derecha lo que buscamos. Grosor = cantidad de personas.',
        headline: (d) => { const a = ai(d); return a.leave && a.leave[0] && a.attract && a.attract[0] ? `Soltamos “${a.leave[0].t}” para hacerle lugar a “${a.attract[0].t}”` : 'Lo que soltamos y lo que buscamos'; },
        render: (svg, d) => once(svg, [ai(d).leave, ai(d).attract, ai(d).flows], () => viz.bipartite(svg, (ai(d).leave || []).slice(0, 4), (ai(d).attract || []).slice(0, 4), (ai(d).flows || []).slice())) },
      { kicker: 'El mapa de deseos', foot: 'La IA clasifica cada deseo en un territorio.',
        headline: (d) => ai(d).desiresHeadline || 'El mapa de deseos',
        render: (svg, d) => { const de = ai(d).desires || {}; const cols = viz.palette(); once(svg, de, () => { svg.__nodes = null; viz.clusterNet(svg, Object.keys(de).map((k, i) => ({ key: k, label: k, color: cols[i], items: Array.from({ length: de[k] }, (_, j) => ({ id: k + j, label: k })) })), { label: 'Deseos por territorio' }); }); } },
      { kicker: 'Termómetro de audacia', foot: 'Los puntitos son quienes propusieron algo parecido.',
        headline: (d) => { const b = (ai(d).bold || []).slice().sort((x, y) => y.pos - x.pos)[0]; return b ? `La idea más audaz: “${b.t}”` : 'Termómetro de audacia'; },
        render: (svg, d) => once(svg, ai(d).bold, () => viz.axisNet(svg, (ai(d).bold || []).slice(0, 5))) },
      { kicker: 'Tensiones creativas', foot: 'Al medio, quienes quieren las dos cosas. Pregunta al grupo: ¿con cuál lado se quedan?',
        headline: (d) => ai(d).tension ? 'Queremos dos cosas que tiran para lados distintos' : 'Buscando tensiones creativas…',
        render: (svg, d) => once(svg, ai(d).tension, () => ai(d).tension ? viz.tensionNet(svg, ai(d).tension) : d3.select(svg).selectAll('*').remove()) }
    ]
  });
}

/* ---------- Cierre ---------- */
export function manifesto(onNext) {
  const hd = head('El cierre', 'Nuestro manifiesto 2027', () => 'Escrito por la IA con los deseos de todo el equipo');
  const lines = h('div', { style: 'display:flex;flex-direction:column;gap:14px' });
  const hidden = h('div', { class: 'card', style: 'border-style:dashed' }, h('div', { class: 'card__k' }, 'El hilo oculto'), h('div', { class: 'slide__h' }, '…'));
  let k = 0, shown = [];
  const more = h('button', { class: 'btn btn--ghost', onclick: () => { k++; draw(); } }, 'Siguiente línea');
  app().append(hd, h('div', { class: 'twocol' }, h('div', {}, lines, h('div', { class: 'row', style: 'margin-top:18px' }, more)), hidden), nextBar(onNext, 'Ver el tapiz →'));
  function draw() {
    const m = shown;
    lines.replaceChildren(...m.slice(0, k + 1).map((l, i) => h('div', { style: `display:flex;justify-content:space-between;gap:16px;align-items:baseline;font-family:\'Space Grotesk\', Inter, sans-serif;font-size:${i === k ? 34 : 22}px;font-weight:700;opacity:${i === k ? 1 : .55};animation:rise .5s` },
      h('span', {}, l.line), h('span', { class: 'hint', style: 'white-space:nowrap' }, `nace de ${l.n} deseos`))));
    more.disabled = k >= m.length - 1;
    if (k >= m.length - 1 && m.length) hidden.querySelector('.slide__h').textContent = shown.hidden || 'Todavía buscando un patrón…';
  }
  const stopAI = aiLoop();
  const stop = live((d) => {
    hd.update(d);
    const m = ai(d).manifesto || [];
    if (!m.length) { lines.replaceChildren(h('div', { class: 'hint' }, 'La IA está escribiendo el manifiesto con los deseos del equipo…')); return; }
    shown = m; shown.hidden = ai(d).hidden; draw();
  });
  return () => { stop(); stopAI(); };
}

export function tapizView(onNext) {
  const hd = head('El cierre', 'Esta es la trama que tejimos', (d) => `${(d.people || []).filter((p) => p.role).length} hilos`);
  const svg = svgEl('viz'); svg.style.height = 'auto';
  const legend = h('div', { class: 'legend' }, ROLES.map((r) => h('span', {}, h('i', { style: `background:${roleColor(r)}` }), r)),
    h('span', {}, 'Cada hilo es una persona, desde que llegó · grosor = aporte al conocimiento · el tuyo es el más grueso'));
  app().append(hd, svg, legend, nextBar(onNext, 'Recibir mi diploma →'));
  return live((d) => { hd.update(d); viz.tapiz(svg, d.people || [], S.id); });
}

/* ---------- Una pausa · preguntas de espectro ---------- */
export function spectrum(onNext) {
  const hd = head('Una pausa · ¿Dónde te ubicas?', 'Preguntas de espectro', (d) => `${answered(d, 'sp1')} de ${TEAM_SIZE} ya se ubicaron · se actualiza solo`);
  const rows = SPECTRUM.map((q) => {
    const track = h('div', { class: 'spec__track' });
    const btns = Array.from({ length: 5 }, (_, k) => h('button', { class: 'spec__pos', 'aria-label': `${q.title}: posición ${k + 1} de 5`,
      'aria-pressed': S.answers[q.key] === k ? 'true' : 'false', onclick: async () => {
        btns.forEach((b, j) => b.setAttribute('aria-pressed', j === k ? 'true' : 'false'));
        await push({ answers: { [q.key]: k } }); refresh();
      } }));
    const dotsRow = h('div', { class: 'spec__dots' });
    const el = h('div', { class: 'spec' }, h('div', { class: 'spec__title' }, q.title),
      h('div', { class: 'spec__ends' }, h('span', {}, q.left), h('span', {}, q.right)),
      h('div', { class: 'spec__line' }, btns), dotsRow);
    el.draw = (d) => {
      const cols = Array.from({ length: 5 }, () => []);
      (d.people || []).forEach((p) => { const v = (p.a || {})[q.key]; if (v != null && cols[v]) cols[v].push(p); });
      dotsRow.replaceChildren(...cols.map((list) => h('div', { class: 'spec__col' }, list.map((p) => h('i', {
        class: 'spec__dot' + (p.id === S.id ? ' me' : ''), title: p.name, style: `background:${roleColor(p.role)}` })))));
    };
    return el;
  });
  app().append(hd, h('p', { class: 'hint', style: 'font-size:17px;margin-top:0' }, 'Elige dónde te ubicas en cada línea. Tu punto se enciende junto al del resto del equipo.'),
    h('div', { class: 'specs' }, rows), nextBar(onNext, 'Ir al juego →'));
  return live((d) => { hd.update(d); rows.forEach((r) => r.draw(d)); });
}

/* ---------- Puntos que se encienden ---------- */
export function lights(onNext) {
  const hd = head('Antes de mirar lo que tejimos', 'La trama se está completando', (d) => `${done(d)} de ${TEAM_SIZE} ya terminaron su 2026 · se actualiza solo`);
  const grid = h('div', { class: 'lights' });
  const msg = h('p', { class: 'slide__h', style: 'text-align:center' }, '…');
  app().append(hd, grid, msg, nextBar(onNext, 'Ver lo que tejimos en 2026 →'));
  return live((d) => {
    hd.update(d);
    const ppl = d.people || [];
    const roster = TEAM.map((name) => ({ name, p: ppl.find((x) => sameName(x.name, name)) }));
    ppl.filter((x) => !TEAM.some((n) => sameName(x.name, n))).forEach((p) => roster.push({ name: p.name, p }));
    grid.replaceChildren(...roster.map(({ name, p }) => {
      const on = p && p.a && p.a.done2026;
      return h('div', { class: 'light' + (on ? ' on' : '') + (p && p.id === S.id ? ' me' : '') },
        h('i', { style: on ? `background:${roleColor(p.role)};box-shadow:0 0 18px ${roleColor(p.role)}` : '' }), h('span', { title: name }, shortName(name)));
    }));
    const n = done(d);
    msg.textContent = n >= TEAM_SIZE ? '¡La trama está completa!' : n > TEAM_SIZE * .8 ? 'Ya casi: faltan los últimos hilos.' : 'Cada punto se enciende cuando alguien termina de contar su 2026.';
  });
}
