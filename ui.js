// Utilidades de interfaz: elementos, mascota, conversación de Knowledcito y spinner.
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

/* ---------- Knowledcito, la mascota ---------- */
/** Ovillo con ojos. mood: 'happy' | 'curious' | 'party' | 'mystic'. Devuelve el SVG como texto. */
export function mascotSVG(mood = 'happy', size = 64) {
  const eye = (x) => mood === 'party'
    ? `<path d="M${x - 7} 66 q7 -9 14 0" fill="none" stroke="#0A0F2C" stroke-width="4" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="64" rx="${mood === 'curious' ? 8 : 7}" ry="${mood === 'curious' ? 9.5 : 8.5}" fill="#0A0F2C"/>
       <circle cx="${x + 2.6}" cy="60.5" r="2.8" fill="#fff"/><circle cx="${x - 2.4}" cy="67.5" r="1.3" fill="#fff"/>`;
  const mouth = mood === 'curious' ? '<ellipse cx="58" cy="76" rx="3" ry="3.6" fill="#0A0F2C"/>'
    : mood === 'party' ? '<path d="M51 72 q7 10 14 0 z" fill="#0A0F2C"/><path d="M54.5 75.5 q3.5 3 7 0" fill="#FF7AA8"/>'
    : '<path d="M53 73 q2.5 3.5 5 0 q2.5 3.5 5 0" fill="none" stroke="#0A0F2C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
  const extra = mood === 'party' ? '<g><rect x="4" y="96" width="6" height="6" rx="1" fill="#FFE14D" transform="rotate(20 7 99)"/><circle cx="110" cy="100" r="4" fill="#2EE6D6"/><rect x="102" y="8" width="6" height="6" rx="1" fill="#FF7A1A" transform="rotate(-25 105 11)"/><circle cx="8" cy="10" r="3.5" fill="#FF5CA8"/></g>'
    : mood === 'mystic' ? '<path d="M104 4 l2.5 6.5 6.5 2.5 -6.5 2.5 -2.5 6.5 -2.5 -6.5 -6.5 -2.5 6.5 -2.5z" fill="#FFE14D"/><path d="M10 6 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFE14D"/>' : '';
  return `<svg class="mascot mascot--${mood}" width="${size}" height="${size}" viewBox="0 0 116 116" aria-hidden="true">
  ${extra}
  <path d="M86 94 q12 8 6 16" fill="none" stroke="#4DA3FF" stroke-width="4" stroke-linecap="round"/>
  <circle cx="58" cy="62" r="40" fill="#4DA3FF"/>
  <g fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"><path d="M26 46 Q58 30 90 48"/><path d="M30 90 Q58 98 86 90"/><path d="M42 26 Q30 52 34 80"/></g>
  <path d="M16 60 C16 16 100 16 100 60" fill="none" stroke="#FF5CA8" stroke-width="6" stroke-linecap="round"/>
  <rect x="8" y="52" width="16" height="26" rx="8" fill="#FF5CA8"/><rect x="92" y="52" width="16" height="26" rx="8" fill="#FF5CA8"/>
  ${eye(44)}${eye(72)}${mouth}
  <ellipse cx="32" cy="76" rx="6" ry="3.6" fill="#FF8FB8" opacity=".9"/><ellipse cx="84" cy="76" rx="6" ry="3.6" fill="#FF8FB8" opacity=".9"/>
</svg>`;
}
export const mascot = (mood, size) => h('span', { class: 'mascot-wrap', html: mascotSVG(mood, size) });

/* ---------- Conversación ---------- */
export function trama(log, text, big = false, mood = 'happy') {
  const m = h('div', { class: 'msg' + (big ? ' msg--big' : '') }, h('div', { class: 'msg__av', 'aria-hidden': 'true', html: mascotSVG(mood, 48) }), h('div', { class: 'msg__txt' }, text));
  log.append(m); m.scrollIntoView({ behavior: 'smooth', block: 'end' }); return m;
}
export async function typing(log, ms = 650) {
  const t = h('div', { class: 'typing', 'aria-label': 'Knowledcito está escribiendo' }, h('span'), h('span'), h('span'));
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
