// Formulario de votación: Knowledge Management Awards 2026.
import { API_URL, DEMO } from './config.js';
import { h, mascot } from './ui.js';
import { TEAM, sameName, firstName } from './content.js';

export const AWARDS = [
  { key: 'Problem Solver 🧠', name: 'Problem Solver', emo: '🧠', color: '#FFE14D', foco: 'Resolver',
    desc: 'Para quien desarmó los problemas más complejos: analizó a fondo, encontró la causa y propuso una salida práctica cuando el camino no estaba claro.' },
  { key: 'Creative Thinker 💡', name: 'Creative Thinker', emo: '💡', color: '#FF7A1A', foco: 'Inventar',
    desc: 'Para quien trajo ideas nuevas al producto: funcionalidades, soluciones elegantes o usos ingeniosos de la tecnología que nadie había imaginado.' },
  { key: 'Pattern Breaker 🧩', name: 'Pattern Breaker', emo: '🧩', color: '#FF5CA8', foco: 'Cuestionar',
    desc: 'Para quien se animó a preguntar "¿y si lo hacemos distinto?": desafió supuestos y cambió la forma en que encaramos un problema o un proceso.' },
  { key: 'Craft & Quality 🛠️', name: 'Craft & Quality', emo: '🛠️', color: '#2EE6D6', foco: 'Pulir',
    desc: 'Para quien elevó la calidad desde su oficio: código limpio, modelos robustos, diseños cuidados, prompts bien pensados, documentación clara.' },
  { key: 'Team Accelerator ⚡', name: 'Team Accelerator', emo: '⚡', color: '#4DA3FF', foco: 'Acompañar',
    desc: 'Para quien hizo crecer a otras personas: enseñó, compartió lo que sabe, respondió preguntas y se sentó con alguien a destrabar su trabajo.' },
  { key: 'Flow Enabler 🌊', name: 'Flow Enabler', emo: '🌊', color: '#B98CFF', foco: 'Ordenar',
    desc: 'Para quien hizo que el equipo funcionara mejor como sistema: coordinó, redujo fricción entre áreas y cuidó tiempos, acuerdos y procesos.' },
  { key: 'Good Vibes Engine 😄', name: 'Good Vibes Engine', emo: '😄', color: '#7CF29A', foco: 'Contagiar',
    desc: 'Para quien trajo humor, cercanía y energía positiva incluso bajo presión. La persona que hizo que trabajar juntos fuera más liviano y humano.' }
];

const KEY = 'premios2026';
const app = document.getElementById('app');
let st = { voter: '', votes: {}, sent: false, review: false };
try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* nada */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* nada */ } };
const nq = (x) => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Buscador de personas: muestra coincidencias al escribir; una sola elección. */
function picker({ id, label, value, exclude, onPick, placeholder }) {
  const input = h('input', { id, placeholder: placeholder || 'Escribe un nombre', autocomplete: 'off' });
  const list = h('div', { class: 'people' });
  const draw = () => {
    const q = input.value.trim();
    const names = TEAM.filter((n) => !(exclude && exclude() && sameName(n, exclude())));
    let shown = q ? names.filter((n) => nq(n).includes(nq(q))).slice(0, 10) : [];
    const chips = shown.map((n) => h('button', { type: 'button', class: 'chip', 'aria-pressed': value() === n ? 'true' : 'false', onclick: () => { onPick(n); input.value = ''; draw(); } }, n));
    if (value()) chips.unshift(h('button', { type: 'button', class: 'chip', 'aria-pressed': 'true', title: 'Quitar', onclick: () => { onPick(''); draw(); } }, value() + ' ✕'));
    if (q && !shown.length) chips.push(h('span', { class: 'hint' }, 'No encuentro ese nombre en el equipo.'));
    list.replaceChildren(...chips);
  };
  input.addEventListener('input', draw);
  draw();
  const el = h('div', { class: 'field' }, h('label', { for: id }, label), input, list);
  el.redraw = draw;
  return el;
}

function render() {
  app.replaceChildren();
  if (st.sent) return thanks();
  if (st.review) return review();
  const err = h('div', { class: 'err', role: 'alert' });
  const cards = [];
  const who = picker({ id: 'f-voter', label: 'Tu nombre (solo lo ve quien organiza, para evitar votos duplicados)', placeholder: 'Busca tu nombre',
    value: () => st.voter, onPick: (n) => { st.voter = n; AWARDS.forEach((a) => { if (st.votes[a.key] && sameName(st.votes[a.key].nominee, n)) delete st.votes[a.key]; }); save(); cards.forEach((c) => c.redraw()); } });
  AWARDS.forEach((a, i) => {
    const v = () => (st.votes[a.key] || {}).nominee || '';
    const why = h('textarea', { id: 'why-' + i, rows: 2, maxlength: 400, placeholder: 'Opcional: ¿por qué?' });
    why.value = (st.votes[a.key] || {}).why || '';
    why.addEventListener('input', () => { st.votes[a.key] = { ...(st.votes[a.key] || {}), why: why.value }; save(); });
    const pk = picker({ id: 'pick-' + i, label: 'Mi voto', value: v, exclude: () => st.voter,
      onPick: (n) => { st.votes[a.key] = { ...(st.votes[a.key] || {}), nominee: n }; err.textContent = ''; save(); } });
    const card = h('section', { class: 'award', style: `--k:${a.color}` },
      h('div', { class: 'award__head' }, h('span', { class: 'award__emo', 'aria-hidden': 'true' }, a.emo), h('div', {}, h('div', { class: 'award__n' }, `Categoría ${i + 1} de ${AWARDS.length} · ${a.foco}`), h('h2', {}, a.name))),
      h('p', { class: 'award__d' }, a.desc), pk, h('div', { class: 'field' }, h('label', { for: 'why-' + i }, 'Por qué (opcional)'), why));
    card.redraw = pk.redraw;
    cards.push(card);
  });
  const btn = h('button', { class: 'btn', type: 'button', onclick: check }, 'Revisar mis votos →');
  app.append(
    h('section', { class: 'awards-hero' }, mascot('party', 120), h('div', {},
      h('div', { class: 'kicker' }, 'Knowledge Management Awards 2026'),
      h('h1', {}, 'Reconozcamos a quienes pusieron cabeza, manos y corazón'),
      h('p', { class: 'lead' }, 'Este espacio es para reconocer a quienes hicieron que los productos de conocimiento avancen y funcionen cada vez mejor para el negocio y sus usuarios. Son 7 premios, cada uno con un foco distinto. Elige a una persona por categoría (puedes repetir nombres si lo sientes así). Toma unos 5 minutos.'))),
    h('section', { class: 'award award--who' }, h('h2', {}, '¿Quién vota?'), who,
      h('p', { class: 'hint' }, 'Tus votos son confidenciales: nadie del equipo ve a quién votaste. No puedes votar por tu propio nombre. Si votas de nuevo, queda tu último envío.')),
    ...cards, err, h('div', { class: 'nextbar' }, btn));

  function check() {
    if (!st.voter) { err.textContent = 'Elige tu nombre arriba antes de seguir.'; who.querySelector('input').focus(); return; }
    const miss = AWARDS.filter((a) => !(st.votes[a.key] || {}).nominee);
    if (miss.length) { err.textContent = `Te falta votar en: ${miss.map((a) => a.name).join(', ')}.`; return; }
    if (AWARDS.some((a) => sameName(st.votes[a.key].nominee, st.voter))) { err.textContent = 'No puedes votar por tu propio nombre.'; return; }
    st.review = true; save(); render(); window.scrollTo({ top: 0 });
  }
}

/** Última pantalla antes de enviar: resumen con "Cambiar mis votos" o "Enviar". */
function review() {
  const err = h('div', { class: 'err', role: 'alert' });
  const back = h('button', { class: 'btn btn--ghost', type: 'button', onclick: () => { st.review = false; save(); render(); } }, '← Cambiar mis votos');
  const go = h('button', { class: 'btn', type: 'button', onclick: send }, 'Enviar mis votos');
  app.append(h('section', { class: 'awards-hero' }, mascot('curious', 120), h('div', {},
    h('div', { class: 'kicker' }, 'Knowledge Management Awards 2026 · Último paso'),
    h('h1', {}, `${firstName(st.voter)}, revisa tus votos`),
    h('p', { class: 'lead' }, 'Si está todo bien, envíalos. Si quieres ajustar algo, vuelve a cambiarlos.'))),
  summary(true), err, h('div', { class: 'nextbar' }, back, go));
  async function send() {
    go.disabled = true; back.disabled = true; go.textContent = 'Enviando…'; err.textContent = '';
    const payload = { action: 'vote', voter: st.voter, votes: Object.fromEntries(AWARDS.map((a) => [a.key, { nominee: st.votes[a.key].nominee, why: (st.votes[a.key].why || '').trim() }])) };
    let r = null;
    try {
      if (DEMO) { await new Promise((ok) => setTimeout(ok, 700)); r = { ok: true }; }
      else r = await (await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), redirect: 'follow' })).json();
    } catch (e) { r = null; }
    if (r && r.ok) { st.sent = true; st.review = false; save(); render(); window.scrollTo({ top: 0 }); }
    else { go.disabled = false; back.disabled = false; go.textContent = 'Enviar mis votos'; err.textContent = (r && r.error) || 'No se pudo enviar. Revisa tu conexión y prueba de nuevo.'; }
  }
}

function summary(withWhy) {
  return h('section', { class: 'award award--who' }, h('h2', {}, 'Tus votos'),
    h('ul', { class: 'myvotes' }, AWARDS.map((a) => {
      const v = st.votes[a.key] || {};
      return h('li', {}, h('span', {}, `${a.emo} ${a.name}`), h('span', { class: 'myvotes__who' }, h('b', {}, v.nominee || '—'), withWhy && v.why ? h('small', {}, `“${v.why}”`) : ''));
    })));
}

function thanks() {
  app.append(h('section', { class: 'awards-hero' }, mascot('party', 140), h('div', {},
    h('div', { class: 'kicker' }, 'Knowledge Management Awards 2026'),
    h('h1', {}, `¡Gracias, ${firstName(st.voter)}! Tus votos ya están`),
    h('p', { class: 'lead' }, 'Los resultados se conocen en la entrega de premios del encuentro de cierre de año.'))),
  summary(false),
  h('p', { class: 'hint' }, '¿Te equivocaste? ', h('button', { class: 'linkbtn', type: 'button', onclick: () => { st.sent = false; st.review = false; save(); render(); } }, 'Volver a votar'), ' (queda tu último envío).'));
}

render();
