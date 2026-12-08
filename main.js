// Orquestación: pasos de la experiencia, navegación y motor de conversación.
import { ACTIVE_PALETTE, DEMO, TEAM_SIZE } from './config.js';
import { S, persist, push, live, C } from './state.js';
import { h, trama, typing, mine, wait, svgEl } from './ui.js';
import { WELCOME, CH1, CH2, CH3, AGENDA, ROLES, TEAM, sameName, firstName } from './content.js';
import { computeRole } from './archetype.js';
import * as V from './views.js';
import * as P from './personal.js';
import { creditsNet } from './viz.js';

document.documentElement.dataset.theme = ACTIVE_PALETTE;
const app = document.getElementById('app');

/* ---------- Mapa de pasos ---------- */
export const STEPS = [
  { id: 'intro', nav: 'Inicio', run: intro },
  { id: 'welcome', nav: 'Inicio', run: () => chat('Antes de empezar', WELCOME, 'ch1') },
  { id: 'ch1', nav: 'Tu 2026', run: () => chat('Tu 2026 · Lo que viviste', CH1, 'ch2') },
  { id: 'ch2', nav: 'Tu 2026', run: () => chat('Tu 2026 · Cómo tejiste', CH2, 'hilo') },
  { id: 'hilo', nav: 'Tu 2026', run: () => P.tuHilo(next('spectrum')) },
  { id: 'spectrum', nav: 'Una pausa', run: () => V.spectrum(next('game')) },
  { id: 'game', nav: 'Una pausa', run: () => P.game(next('buzz')) },
  { id: 'buzz', nav: 'Una pausa', run: () => V.buzz(next('lights')) },
  { id: 'lights', nav: 'Lo que tejimos', run: () => V.lights(next('matrix')) },
  { id: 'matrix', nav: 'Lo que tejimos', run: () => V.matrixView(next('ch1view')) },
  { id: 'ch1view', nav: 'Lo que tejimos', run: () => V.recorrido(next('ch2view')) },
  { id: 'ch2view', nav: 'Lo que tejimos', run: () => V.nuestroAnio(next('ch3')) },
  { id: 'ch3', nav: '2027', run: () => chat('2027 · Lo que vamos a tejer', CH3, 'ch3view') },
  { id: 'ch3view', nav: '2027', run: () => V.futuro(next('fortune')) },
  { id: 'fortune', nav: '2027', run: () => P.fortune(next('horoscope')) },
  { id: 'horoscope', nav: '2027', run: () => P.horoscope(next('manifesto')) },
  { id: 'manifesto', nav: 'El cierre', run: () => V.manifesto(next('tapiz')) },
  { id: 'tapiz', nav: 'El cierre', run: () => V.tapizView(next('diploma')) },
  { id: 'diploma', nav: 'El cierre', run: () => P.diploma() }
];
const CHAT_STEPS = ['welcome', 'ch1', 'ch2', 'ch3'];
const NAVS = ['Inicio', 'Tu 2026', 'Una pausa', 'Lo que tejimos', '2027', 'El cierre'];

function next(id) { return () => go(id); }
let stopLive = null;
export function go(id) {
  if (!S.done.includes(S.step)) S.done.push(S.step);
  S.step = id; persist(); render();
  window.scrollTo({ top: 0 });
}
function render() {
  if (stopLive) { stopLive(); stopLive = null; }
  const step = STEPS.find((s) => s.id === S.step) || STEPS[0];
  drawNav(step);
  app.replaceChildren();
  const out = step.run();
  if (typeof out === 'function') stopLive = out;
  app.focus({ preventScroll: true });
}
export function setStop(fn) { stopLive = fn; }

function drawNav(step) {
  const nav = document.getElementById('nav');
  const reached = new Set(STEPS.filter((s) => S.done.includes(s.id) || s.id === S.step).map((s) => s.nav));
  nav.replaceChildren(...NAVS.map((n) => {
    // Se puede volver a ver las vistas de un momento ya recorrido (no a las preguntas).
    const target = STEPS.find((s) => s.nav === n && !CHAT_STEPS.includes(s.id) && (S.done.includes(s.id) || s.id === S.step));
    return h('button', { class: 'navpill' + (reached.has(n) ? ' done' : ''), 'aria-current': step.nav === n ? 'step' : null,
      disabled: !target || step.nav === n, onclick: () => target && go(target.id) }, n);
  }));
}

/* ---------- Intro ---------- */
function intro() {
  const viz = svgEl();
  const count = h('div', { class: 'counter' }, '…');
  app.append(h('section', { class: 'intro' },
    h('div', {},
      h('div', { class: 'kicker' }, 'Knowledge Management 2026'),
      h('h1', {}, 'Te damos la bienvenida a la trama'),
      h('p', { class: 'lead' }, 'Vamos a recorrer juntos lo que pasó este año, persona a persona. Y con todo eso, vamos a tejer algo que todavía no existe.'),
      h('div', { class: 'agenda' }, AGENDA.map(([a, b]) => h('div', {}, h('b', {}, a), b))),
      h('button', { class: 'btn', onclick: () => go('welcome') }, 'Empezar →'),
      h('p', { class: 'privacy' }, 'Tus respuestas se guardan para armar las visualizaciones del equipo durante esta sesión y se borran después del evento. Lo que escribas sobre errores y consejos se comparte solo de forma anónima.' +
        (DEMO ? ' · Modo demo: los datos del equipo son simulados.' : ''))),
    h('div', {}, viz, count, h('div', { class: 'hint' }, 'Cada punto es alguien del equipo que ya entró; las líneas son gracias que ya se dieron'))));
  return live((d) => {
    const ppl = d.people || [];
    count.textContent = `${ppl.length} / ${TEAM_SIZE} en la trama`;
    creditsNet(viz, ppl);
  });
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
    if (have != null && have !== '') continue; // ya respondida (por ejemplo, si recargó la página)
    await typing(log);
    trama(log, q.ask(ctx()), q.big);
    const { value, label } = await askWidget(log, q);
    mine(log, label);
    await saveAnswer(q, value);
    await typing(log, 500);
    trama(log, q.react(value, ctx(), label));
  }
  steps.forEach((s) => { s.classList.add('done'); s.classList.remove('now'); });
  await wait(700);
  log.append(h('div', { class: 'answer' }, h('button', { class: 'btn', onclick: () => go(nextStep) }, 'Seguir →')));
  log.lastChild.querySelector('button').focus();
}
const ctx = () => ({ name: firstName(S.name), form: S.form });
const SIDE = { name: 'Tu nombre', form: 'Cómo nombrarte', song: 'Tu canción', liked: 'Lo que te gustó', hard: 'Lo que te costó',
  surprised: 'Lo que te sorprendió', q_tuesday: 'Tu martes', q_phrase: 'Tu frase', q_object: 'Tu objeto', km: 'Tu aporte al conocimiento',
  knowledge: 'Un conocimiento que dejaste', buzz: 'Tu buzzword', bug: 'Un bug que te enseñó algo', thanks: 'Tus gracias', word2027: 'Tu palabra 2027',
  leave: 'Lo que dejas', attract: 'Lo que atraes', desire: 'Un deseo para el equipo', bold: 'Animarnos a…', advice: 'Tu consejo anónimo' };

async function saveAnswer(q, value) {
  if (q.key === 'name') return push({ name: value });
  if (q.key === 'form') { S.answers._form = true; return push({ form: value }); }
  const answers = q.key === 'bug' ? { bug: value.bug, learned: value.learned, bugOk: value.bugOk } : { [q.key]: value };
  if (q.key === 'thanks') answers.done2026 = true; // terminó su 2026: se enciende su punto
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
    } else if (q.type === 'bug') {
      const b = h('textarea', { id: 'f-bug', rows: 2, maxlength: 300, placeholder: 'Algo que salió mal (sin nombres)' });
      const l = h('textarea', { id: 'f-learned', rows: 2, maxlength: 300, placeholder: 'Lo que aprendiste' });
      const ok = h('input', { type: 'checkbox', id: 'f-bugok', checked: true });
      const send = () => {
        if (!b.value.trim() || !l.value.trim()) { err.textContent = 'Completa los dos campos: el bug y lo que aprendiste.'; return; }
        done({ bug: b.value.trim(), learned: l.value.trim(), bugOk: ok.checked ? 'si' : 'no' }, `Bug: ${b.value.trim()} → ${l.value.trim()}`);
      };
      box.append(h('div', { class: 'field' }, h('label', { for: 'f-bug' }, 'El bug'), b), h('div', { class: 'field' }, h('label', { for: 'f-learned' }, 'Lo que aprendiste'), l),
        h('label', { class: 'row hint', for: 'f-bugok' }, ok, 'Pueden usarlo en el juego, de forma anónima (la IA le quita cualquier detalle que identifique a alguien)'), err,
        h('div', { class: 'row' }, h('button', { class: 'btn', onclick: send }, 'Enviar')));
    } else if (q.type === 'people') {
      const chosen = new Map(); // nombre → id (si ya entró)
      const search = h('input', { id: 'f-search', placeholder: 'Escribe un nombre', autocomplete: 'off' });
      const list = h('div', { class: 'people' });
      const why = h('textarea', { id: 'f-why', rows: 2, maxlength: 300, placeholder: 'Gracias por… (solo lo verán esas personas)' });
      const toggle = (name, id) => {
        if (chosen.has(name)) chosen.delete(name);
        else if (chosen.size < 3) chosen.set(name, id || '');
        else { err.textContent = 'Hasta 3 personas.'; return; }
        err.textContent = ''; draw();
      };
      const draw = () => {
        const joined = (C.data && C.data.people) || [];
        const me = S.name;
        const names = TEAM.filter((n) => !sameName(n, me));
        joined.forEach((p) => { if (p.name && !sameName(p.name, me) && !names.some((n) => sameName(n, p.name))) names.push(p.name); });
        const qn = search.value.trim();
        const shown = names.filter((n) => !qn || n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(qn.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
        const chips = shown.map((n) => {
          const p = joined.find((x) => sameName(x.name, n));
          return h('button', { class: 'chip', 'aria-pressed': chosen.has(n) ? 'true' : 'false', onclick: () => toggle(n, p && p.id) }, n);
        });
        if (qn.length > 2 && !shown.length) chips.push(h('button', { class: 'chip', onclick: () => { toggle(qn); search.value = ''; draw(); } }, `Agradecer a “${qn}”`));
        [...chosen.keys()].filter((n) => !shown.includes(n)).forEach((n) => chips.unshift(h('button', { class: 'chip', 'aria-pressed': 'true', onclick: () => toggle(n) }, n)));
        list.replaceChildren(...chips);
      };
      const stop = live(draw);
      search.addEventListener('input', draw);
      const send = () => {
        if (!chosen.size) { err.textContent = 'Elige al menos una persona.'; return; }
        stop();
        done([...chosen].map(([toName, to]) => ({ to, toName, why: why.value.trim() })), 'Gracias a ' + [...chosen.keys()].map(firstName).join(', '));
      };
      box.append(h('div', { class: 'field' }, h('label', { for: 'f-search' }, 'Personas del equipo (hasta 3)'), search), list,
        h('div', { class: 'field' }, h('label', { for: 'f-why' }, '¿Por qué?'), why), err, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: send }, 'Enviar gracias')));
    }
    log.append(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'end' });
  });
}

render();
