// Orquestación: pasos de la experiencia, navegación y motor de conversación.
import { ACTIVE_PALETTE, DEMO, TEAM_SIZE } from './config.js';
import { S, persist, push, live, C, resetAll } from './state.js';
import { h, trama, typing, mine, wait, mascot } from './ui.js';
import { WELCOME, CH1, CH2, CH3, AGENDA, TEAM, MASCOT, sameName, firstName } from './content.js';
import { computeRole } from './archetype.js';
import * as V from './views.js';
import * as P from './personal.js';

document.documentElement.dataset.theme = ACTIVE_PALETTE;
const app = document.getElementById('app');

/* ---------- Mapa de pasos ---------- */
// night: se muestra con la paleta de noche (resultados y cierre). q: es una pantalla de preguntas.
export const STEPS = [
  { id: 'intro', nav: 'Inicio', run: intro },
  { id: 'home', nav: 'Inicio', night: true, run: () => V.home(go) },
  { id: 'welcome', nav: 'Tus respuestas', q: true, run: () => chat('Antes de empezar', WELCOME, 'ch1') },
  { id: 'ch1', nav: 'Tus respuestas', q: true, run: () => chat('Tu 2026 · Lo que viviste', CH1, 'ch2') },
  { id: 'ch2', nav: 'Tus respuestas', q: true, run: () => chat('Tu 2026 · Cómo tejiste', CH2, 'spectrum') },
  { id: 'spectrum', nav: 'Tus respuestas', q: true, run: () => V.spectrum(next('ch3')) },
  { id: 'ch3', nav: 'Tus respuestas', q: true, run: () => chat('2027 · Lo que vamos a tejer', CH3, 'gate') },
  { id: 'gate', nav: 'Resultados', night: true, run: () => V.gate(next('board2026')) },
  { id: 'board2026', nav: 'Resultados', night: true, run: () => V.board2026(next('kudos')) },
  { id: 'kudos', nav: 'Resultados', night: true, run: () => V.kudos(next('manifesto')) },
  { id: 'manifesto', nav: 'Resultados', night: true, run: () => V.manifesto(next('tapiz')) },
  { id: 'tapiz', nav: 'Resultados', night: true, run: () => V.tapizView(next('hilo')) },
  { id: 'hilo', nav: 'Tu cierre', night: true, run: () => P.tuHilo(next('oracle')) },
  { id: 'oracle', nav: 'Tu cierre', night: true, run: () => P.oracle(next('fortune')) },
  { id: 'fortune', nav: 'Tu cierre', night: true, run: () => P.fortune(next('diploma')) },
  { id: 'diploma', nav: 'Tu cierre', night: true, run: () => P.diploma() }
];
const NAVS = ['Inicio', 'Tus respuestas', 'Resultados', 'Tu cierre'];

function next(id) { return () => go(id); }
let stopLive = null;
// Pantallas que ya no existen: quien había quedado ahí sigue desde la siguiente.
const MOVED = { matrix: 'kudos', board2027: 'manifesto' };
if (MOVED[S.step]) S.step = MOVED[S.step];
export function go(id, fromHistory = false) {
  if (MOVED[id]) id = MOVED[id];
  if (!STEPS.some((s) => s.id === id)) id = 'intro';
  if (!S.done.includes(S.step)) S.done.push(S.step);
  S.step = id; persist();
  if (!fromHistory) history.pushState({ step: id }, '');
  render();
  window.scrollTo({ top: 0 });
}
// El botón "atrás" del navegador también funciona.
history.replaceState({ step: S.step }, '');
window.addEventListener('popstate', (e) => { if (e.state && e.state.step) go(e.state.step, true); });
function render() {
  if (stopLive) { stopLive(); stopLive = null; }
  const step = STEPS.find((s) => s.id === S.step) || STEPS[0];
  if (step.q && !S.answers.done2026) { S.qstep = step.id; persist(); }
  if (step.night && S.answers.done2026) P.prefetch(); // la IA escribe ficha, oráculo y mensaje mientras se ven los resultados
  document.documentElement.dataset.mode = step.night ? 'night' : 'day';
  drawNav(step);
  app.replaceChildren();
  const idx = STEPS.indexOf(step);
  if (idx > 0) app.append(h('button', { class: 'backbtn', onclick: () => go(STEPS[idx - 1].id) }, '← Atrás'));
  const out = step.run();
  if (typeof out === 'function') stopLive = out;
  app.focus({ preventScroll: true });
}
export function setStop(fn) { stopLive = fn; }

function drawNav(step) {
  const nav = document.getElementById('nav');
  const seen = (s) => S.done.includes(s.id) || s.id === S.step;
  nav.replaceChildren(...NAVS.map((n) => {
    let target;
    if (n === 'Inicio') target = STEPS.find((s) => s.id === 'home');
    else if (n === 'Tus respuestas') target = S.answers.done2026 ? null : STEPS.find((s) => s.id === (S.qstep || 'welcome'));
    else target = STEPS.find((s) => s.nav === n && seen(s));
    const reached = STEPS.some((s) => s.nav === n && seen(s));
    const ok = !!target && (n === 'Inicio' || reached);
    return h('button', { class: 'navpill' + (reached ? ' done' : ''), 'aria-current': step.nav === n ? 'step' : null,
      disabled: !ok || step.id === (target && target.id), onclick: () => ok && go(target.id) }, n);
  }));
}

/* ---------- Intro ---------- */
function intro() {
  const count = h('div', { class: 'counter' }, '…');
  app.append(h('section', { class: 'intro' },
    h('div', {},
      h('div', { class: 'kicker' }, 'Knowledge Management Product Portfolio Team'),
      h('h1', {}, 'Te damos la bienvenida a nuestra trama 2026'),
      h('p', { class: 'lead' }, 'Fue un año exigente, y lo sostuvimos juntos. Vamos a mirar lo que logramos, persona a persona, y a tejer con eso algo que todavía no existe.'),
      h('div', { class: 'agenda' }, AGENDA.map(([a, b]) => h('div', {}, h('b', {}, a), b))),
      h('button', { class: 'btn', onclick: () => go('home') }, 'Empezar →'),
      h('p', { class: 'privacy' }, 'Son unos 12 minutos. Tus respuestas se guardan para armar las visualizaciones del equipo y se borran después del evento. Tus kudos se ven con tu firma; tu consejo viaja anónimo.' +
        (DEMO ? ' · Modo demo: los datos del equipo son simulados.' : '')),
      S.name ? h('button', { class: 'linkbtn', onclick: () => resetAll() }, `¿No eres ${firstName(S.name)}? Empezar de nuevo en este navegador`) : ''),
    h('div', { class: 'intro__mascot' }, mascot('happy', 200), h('div', { class: 'bubble' }, `¡Hola! Soy ${MASCOT}. Te acompaño en todo el recorrido.`), count)));
  return live((d) => { count.textContent = `${(d.people || []).length} / ${TEAM_SIZE} en la trama`; });
}

/* ---------- Motor de conversación ---------- */
async function chat(title, questions, nextStep) {
  const log = h('div', { class: 'chat__log', 'aria-live': 'polite' });
  const side = h('aside', { class: 'chat__side' }, h('h2', {}, title));
  const steps = questions.map((q) => h('div', { class: 'step' }, SIDE[q.key] || q.label || q.key));
  side.append(...steps);
  app.append(h('section', { class: 'chat' }, side, log));

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    steps.forEach((s, k) => { s.classList.toggle('done', k < i); s.classList.toggle('now', k === i); });
    const have = q.key === 'name' ? S.name || null : q.key === 'form' ? (S.answers._form ? S.form : null) : S.answers[q.key];
    if (q.type === 'kudos' && !(Array.isArray(have) && have.length)) { await kudosFlow(log, q); continue; }
    if (have != null && have !== '') { // ya respondida (por ejemplo, si recargó la página): se muestra como recuerdo
      trama(log, q.ask(ctx())); mine(log, labelFor(q, have));
      continue;
    }
    await typing(log);
    trama(log, q.ask(ctx()), q.big);
    const { value, label } = await askWidget(log, q);
    mine(log, label);
    await saveAnswer(q, value);
    await typing(log, 500);
    trama(log, q.react(value, ctx(), label));
  }
  steps.forEach((s) => { s.classList.add('done'); s.classList.remove('now'); });
  if (nextStep === 'gate') { trama(log, `¡Terminaste, ${firstName(S.name)}! Vamos a ver cómo se enciende tu estrella.`, false, 'party'); }
  await wait(700);
  log.append(h('div', { class: 'answer' }, h('button', { class: 'btn', onclick: () => go(nextStep) }, 'Seguir →')));
  log.lastChild.querySelector('button').focus();
}
const ctx = () => ({ name: firstName(S.name), form: S.form });
/** Gracias de a una persona por vez (hasta 3): cada una se guarda como un kudo. */
async function kudosFlow(log, q) {
  const list = [];
  for (let k = 0; k < 3; k++) {
    await typing(log);
    trama(log, k === 0 ? q.ask(ctx()) : '¿A quién más le das las gracias?', k === 0);
    const { value, label } = await askWidget(log, { ...q, type: 'people', exclude: list.map((x) => x.toName) });
    mine(log, label);
    list.push(value);
    await push({ answers: { thanks: list.slice() } });
    await typing(log, 500);
    trama(log, `Listo: tu kudo para ${firstName(value.toName)} ya está en el tablero.`);
    if (k === 2) break;
    const more = await askWidget(log, { type: 'choice', options: [['si', 'Sí, a alguien más'], ['no', 'No, sigamos']] });
    mine(log, more.label);
    if (more.value === 'no') break;
  }
  await typing(log, 500);
  trama(log, q.react());
}
function labelFor(q, v) {
  if (q.type === 'choice') { const o = (q.options || []).find(([k]) => String(k) === String(v)); return o ? o[1] : String(v); }
  if (q.type === 'kudos') return 'Kudos para ' + (Array.isArray(v) ? v.map((t) => firstName(t.toName)).join(', ') : '…');
  return String(v);
}
const SIDE = { name: 'Tu nombre', form: 'Cómo nombrarte', liked: 'Lo que te gustó', hard: 'Lo que te costó',
  surprised: 'Lo que te sorprendió', q_tuesday: 'Tu martes', q_phrase: 'Tu frase', q_object: 'Tu objeto', km: 'Tu aporte al conocimiento',
  buzz: 'Tu buzzword', thanks: 'Tus gracias', word2027: 'Tu palabra 2027',
  attract: 'Lo que atraes', advice: 'Tu consejo anónimo' };

async function saveAnswer(q, value) {
  if (q.key === 'name') return push({ name: value });
  if (q.key === 'form') { S.answers._form = true; return push({ form: value }); }
  const answers = { [q.key]: value };
  if (q.key === 'advice') answers.done2026 = true; // terminó todas sus respuestas: se enciende su estrella
  if (q.role) {
    const all = { ...S.answers, ...answers };
    if (['q_tuesday', 'q_phrase', 'q_object'].every((k) => all[k] != null)) {
      const r = computeRole(all);
      return push({ answers, role: r.role, feat: r.feat, x: r.x, y: r.y });
    }
  }
  return push({ answers });
}

function askWidget(log, q) {
  return new Promise((resolve) => {
    const box = h('div', { class: 'answer' });
    const err = h('div', { class: 'err', role: 'alert' });
    const done = (value, label) => { box.remove(); resolve({ value, label: label ?? String(value) }); };
    if (q.type === 'choice') {
      const opts = h('div', { class: 'opts' }, q.options.map(([v, t]) => h('button', { class: 'opt', onclick: () => done(v, t) }, t)));
      box.append(opts);
      if (q.other) {
        const inp = h('input', { id: 'other-' + q.key, placeholder: 'Otra…' });
        box.append(h('div', { class: 'field' }, h('label', { for: inp.id }, 'O escribe la tuya'), inp),
          h('div', { class: 'row' }, h('button', { class: 'btn btn--ghost', onclick: () => inp.value.trim() ? done(inp.value.trim()) : (err.textContent = 'Escribe una palabra o elige una opción.') }, 'Usar la mía')), err);
      }
    } else if (q.type === 'text' || q.type === 'textarea') {
      const id = 'f-' + q.key;
      const inp = q.type === 'text' ? h('input', { id, placeholder: q.placeholder, maxlength: 160, autocomplete: 'off' }) : h('textarea', { id, placeholder: q.placeholder, rows: 3, maxlength: 600 });
      const send = () => { const v = inp.value.trim(); if (!v) { err.textContent = 'Escribe algo antes de seguir (aunque sea corto).'; return; } done(v); };
      inp.addEventListener('input', () => { err.textContent = ''; });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (q.type === 'text' || e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } });
      box.append(h('div', { class: 'field' }, h('label', { for: id }, q.label), inp), err, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: send }, 'Enviar')));
      setTimeout(() => inp.focus(), 50);
    } else if (q.type === 'people') {
      let chosen = null; // { name, id }
      const search = h('input', { id: 'f-search', placeholder: 'Escribe un nombre', autocomplete: 'off' });
      const list = h('div', { class: 'people' });
      const why = h('textarea', { id: 'f-why', rows: 3, maxlength: 300, placeholder: 'Gracias por…' });
      const pick = (name, id) => { chosen = chosen && chosen.name === name ? null : { name, id: id || '' }; err.textContent = ''; draw(); };
      const draw = () => {
        const joined = (C.data && C.data.people) || [];
        const skip = (n) => sameName(n, S.name) || (q.exclude || []).some((x) => sameName(x, n));
        const names = TEAM.filter((n) => !skip(n));
        joined.forEach((p) => { if (p.name && !skip(p.name) && !names.some((n) => sameName(n, p.name))) names.push(p.name); });
        const nq = (x) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const qn = search.value.trim();
        const shown = names.filter((n) => !qn || nq(n).includes(nq(qn)));
        const chips = shown.map((n) => {
          const p = joined.find((x) => sameName(x.name, n));
          return h('button', { class: 'chip', 'aria-pressed': chosen && chosen.name === n ? 'true' : 'false', onclick: () => pick(n, p && p.id) }, n);
        });
        if (qn.length > 2 && !shown.length) chips.push(h('button', { class: 'chip', onclick: () => { pick(qn); search.value = ''; draw(); } }, `Agradecer a “${qn}”`));
        if (chosen && !shown.includes(chosen.name)) chips.unshift(h('button', { class: 'chip', 'aria-pressed': 'true', onclick: () => pick(chosen.name) }, chosen.name));
        list.replaceChildren(...chips);
      };
      const stop = live(draw);
      search.addEventListener('input', draw);
      why.addEventListener('input', () => { err.textContent = ''; });
      const send = () => {
        if (!chosen) { err.textContent = 'Elige a una persona.'; return; }
        if (!why.value.trim()) { err.textContent = 'Escribe por qué le das las gracias (aunque sea corto).'; return; }
        stop();
        done({ to: chosen.id, toName: chosen.name, why: why.value.trim() }, `Para ${firstName(chosen.name)}: “${why.value.trim()}”`);
      };
      box.append(h('div', { class: 'field' }, h('label', { for: 'f-search' }, 'Una persona del equipo'), search), list,
        h('div', { class: 'field' }, h('label', { for: 'f-why' }, '¿Por qué? Se verá en el tablero de kudos, con tu firma'), why), err,
        h('div', { class: 'row' }, h('button', { class: 'btn', onclick: send }, 'Enviar kudo')));
    }
    log.append(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'end' });
  });
}

render();
