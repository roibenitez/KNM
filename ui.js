// Utilidades de interfaz: elementos, conversación de la Trama y spinner.
import { SPINNER_MSGS } from './content.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v == null || v === false) return;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  });
  kids.flat().forEach((k) => { if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k)); });
  return el;
}
export const svgEl = (cls = 'viz') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', cls); return s; };
export const wait = (ms) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));

/* ---------- Conversación ---------- */
export function trama(log, text, big = false) {
  const m = h('div', { class: 'msg' + (big ? ' msg--big' : '') }, h('div', { class: 'msg__av', 'aria-hidden': 'true' }, 'T'), h('div', { class: 'msg__txt' }, text));
  log.append(m); m.scrollIntoView({ behavior: 'smooth', block: 'end' }); return m;
}
export async function typing(log, ms = 650) {
  const t = h('div', { class: 'typing', 'aria-label': 'La Trama está escribiendo' }, h('span'), h('span'), h('span'));
  log.append(t); await wait(ms); t.remove();
}
export function mine(log, text) { const m = h('div', { class: 'mine' }, text); log.append(m); return m; }

/* ---------- Spinner divertido ---------- */
let spinTimer = null, spinCount = 0;
export function spinner(on) {
  const el = document.getElementById('spinner'), msg = document.getElementById('spinner-msg');
  spinCount = Math.max(0, spinCount + (on ? 1 : -1));
  if (spinCount > 0) {
    el.hidden = false;
    if (!spinTimer) {
      let i = Math.floor(Math.random() * SPINNER_MSGS.length);
      msg.textContent = SPINNER_MSGS[i];
      spinTimer = setInterval(() => { i = (i + 1) % SPINNER_MSGS.length; msg.textContent = SPINNER_MSGS[i]; }, 2000);
    }
  } else { el.hidden = true; clearInterval(spinTimer); spinTimer = null; }
}
export async function withSpinner(promise, minMs = 1200) {
  spinner(true);
  try { const [r] = await Promise.all([promise, wait(minMs)]); return r; } finally { spinner(false); }
}

/* ---------- Carrusel ---------- */
export function carousel(slides, onRender) {
  let i = 0;
  const stage = h('div', { class: 'slide-wrap' });
  const dots = h('div', { class: 'dots', role: 'tablist' });
  const go = (k) => { i = (k + slides.length) % slides.length; draw(); };
  const prev = h('button', { class: 'arrow', 'aria-label': 'Visualización anterior', onclick: () => go(i - 1) }, '‹');
  const next = h('button', { class: 'arrow', 'aria-label': 'Visualización siguiente', onclick: () => go(i + 1) }, '›');
  const root = h('div', {}, h('div', { class: 'carousel' }, prev, stage, next), dots);
  root.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); });
  function draw() {
    const s = slides[i];
    const viz = svgEl();
    const head = h('div', { class: 'slide__h' });
    const card = h('div', { class: 'slide' }, h('div', { class: 'slide__k' }, `${i + 1} de ${slides.length} · ${s.kicker}`), head, viz, h('div', { class: 'slide__f' }, s.foot || ''));
    stage.replaceChildren(card);
    dots.replaceChildren(...slides.map((x, k) => h('button', { 'aria-label': x.kicker, 'aria-current': k === i ? 'true' : 'false', onclick: () => go(k) })));
    root.__current = { slide: s, viz, head };
    onRender && onRender(root.__current);
  }
  root.redraw = () => root.__current && onRender && onRender(root.__current);
  draw();
  return root;
}
