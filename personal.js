// Pantallas personales: tu hilo, oráculo, galletita y diploma.
import { S, C, live, refresh, persist } from './state.js';
import { api } from './api.js';
import { h, svgEl, withSpinner, wait, mascot, mascotSVG } from './ui.js';
import { ROLES, SIGNS, ROLE_FORMS, roleName, roleColor, color, g, alma, firstName } from './content.js';
import * as viz from './viz.js';

const app = () => document.getElementById('app');
const nextBar = (onNext, label = 'Seguir →') => h('div', { class: 'nextbar' }, h('button', { class: 'btn', onclick: onNext }, label));
const role = () => S.role || 'Tejido';
const feat = () => S.feat && S.feat !== S.role ? S.feat : '';

async function personalText(kind) {
  if (S.personal && S.personal[kind]) return S.personal[kind];
  const r = await api.personal(S.id, kind);
  S.personal = Object.assign(S.personal || {}, { [kind]: r && r.text });
  return r && r.text;
}

/* ---------- Tu hilo ---------- */
export function tuHilo(onNext) {
  const ficha = h('p', { style: 'margin:0' }, '…');
  const egoSvg = svgEl('ego'); egoSvg.style.width = '100%';
  const thread = svgEl('thread'); thread.style.width = '100%';
  const kmSvg = svgEl('km'); kmSvg.style.width = '100%';
  const roleLabel = roleName(role(), S.form);
  const featLabel = alma(feat(), S.form);
  app().append(
    h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'Tus respuestas · Tu hilo'), h('h1', {}, `${firstName(S.name)}, esto es lo que encontré en tu hilo de 2026`))),
    h('div', { class: 'cards' },
      h('div', { class: 'card', style: `border-color:${roleColor(role())}` }, h('div', { class: 'card__k' }, 'Tu rol'),
        h('div', { class: 'card__role', style: `color:${roleColor(role())}` }, roleLabel), h('div', {}, featLabel), ficha),
      h('div', { class: 'card' }, h('div', { class: 'card__k' }, 'Tu aporte al conocimiento'), h('div', { class: 'card__role', style: 'font-size:26px' }, S.answers.km || '—'), kmSvg,
        h('div', { class: 'hint' }, 'Así le diste forma al conocimiento del equipo este año.')),
      h('div', { class: 'card' }, h('div', { class: 'card__k' }, 'Tu red de gracias'), egoSvg, h('div', { class: 'hint', id: 'thanks-hint' }, 'Las gracias van llegando a medida que el equipo responde.'))),
    h('div', { class: 'card', style: 'margin-top:18px;border-style:dashed' }, h('div', { class: 'card__k' }, 'Tu hilo generativo · único, hecho con tus respuestas'), thread),
    nextBar(onNext, 'Ver la constelación del equipo →'));
  viz.myThread(thread, S.id, roleColor(role()));
  viz.ego(kmSvg, S.answers.km || 'KM', ['Crear', 'Documentar', 'Compartir', 'Conectar', 'Reusar'].filter((k) => k !== S.answers.km), 320, 170);
  withSpinner(personalText('ficha')).then((t) => { ficha.textContent = t || 'Este año sumaste hilos que sostienen la trama. Gracias por eso.'; });
  const drawThanks = async () => {
    const r = await api.me(S.id);
    const rec = (r && r.received) || [];
    viz.ego(egoSvg, 'Tú', rec.slice(0, 8).map((x) => x.from), 320, 220);
    document.getElementById('thanks-hint') && (document.getElementById('thanks-hint').textContent = rec.length ? (rec[0] && rec[0].why ? `“${rec[0].why}”` : 'Ya te están llegando gracias.') : 'Las gracias que te den van a aparecer acá.');
  };
  drawThanks();
  const t = setInterval(drawThanks, 15000);
  return () => clearInterval(t);
}

/* ---------- Galletita de la fortuna ---------- */
const COOKIE = `<svg width="300" height="210" viewBox="0 0 200 140" aria-hidden="true"><path d="M20 100 Q100 -10 180 100 Q140 80 100 120 Q60 80 20 100 Z" fill="#E8B04B" stroke="#A8741E" stroke-width="3"/><path d="M100 120 Q98 80 100 45" fill="none" stroke="#A8741E" stroke-width="2"/></svg>`;
const CRACK = `<svg width="340" height="196" viewBox="0 0 260 150" aria-hidden="true"><path d="M10 110 Q60 20 110 95 Q80 90 60 125 Q35 100 10 110 Z" fill="#E8B04B" stroke="#A8741E" stroke-width="3"/><path d="M150 95 Q200 20 250 110 Q225 100 200 125 Q180 90 150 95 Z" fill="#E8B04B" stroke="#A8741E" stroke-width="3"/></svg>`;
export function fortune(onNext) {
  const box = h('div', { class: 'cookie' });
  const crumbs = h('div', { class: 'hint' });
  const say = h('p', { class: 'say__txt' }, 'Adentro hay un consejo que alguien del equipo escribió para quien lo necesite. ¿Lo rompemos?');
  const buddy = h('div', { class: 'say' }, mascot('curious', 64), say);
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'Tu cierre · Una galletita para ti'), h('h1', {}, `${firstName(S.name)}, alguien del equipo te dejó algo`))),
    buddy, box, h('div', { style: 'text-align:center' }, crumbs), nextBar(onNext, 'Ver mi postal →'));
  const show = (f, burst) => {
    const bits = burst ? Array.from({ length: 14 }, (_, i) => h('i', { class: 'crumb', style: `--a:${i / 14 * 360}deg;--d:${70 + (i % 4) * 22}px;animation-delay:${(i % 3) * 40}ms` })) : [];
    box.replaceChildren(h('div', { class: 'cookie__burst' }, h('div', { html: CRACK }), ...bits), h('div', { class: 'cookie__paper' }, `“${f.text}”`),
      h('div', { class: 'hint' }, `Números de la suerte: ${(f.lucky || [4, 8, 15]).join(' · ')} · Lo escribió alguien de la trama, pensando en quien lo necesite.`));
    buddy.replaceChildren(mascot('party', 64), h('p', { class: 'say__txt' }, '¡Crack! Este consejo viajó hasta ti. Guárdalo para enero.'));
    S.fortune = f; persist();
  };
  if (S.fortune) show(S.fortune, false);
  else box.append(h('button', { class: 'cookie__btn', 'aria-label': 'Romper la galletita', html: COOKIE, onclick: async () => {
    const r = await withSpinner(api.fortune(S.id), 900);
    show((r && r.fortune) || { text: 'Pide ayuda antes de lo que crees necesario: alguien en la trama ya resolvió eso.', lucky: [7, 14, 21] }, true);
    refresh();
  } }), h('div', { class: 'hint', style: 'font-size:18px' }, 'Haz clic para romperla'));
  return live((d) => { const f = d.fortunes || {}; crumbs.textContent = `${f.opened || 0} galletitas abiertas en el equipo`; });
}

/* ---------- Oráculo 2027 ---------- */
const GLYPHS = {
  'Exploración': '<path d="M0,-22 L5,-5 L22,0 L5,5 L0,22 L-5,5 L-22,0 L-5,-5Z" fill="currentColor"/>',
  'Conexión': '<circle cx="-8" cy="0" r="11" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="8" cy="0" r="11" fill="none" stroke="currentColor" stroke-width="4"/>',
  'Arquitectura': '<path d="M0,-19 L18,13 L-18,13Z M0,-19 L0,13 M-9,-3 L9,-3" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>',
  'Tejido': '<path d="M-20,-7 Q-10,-19 0,-7 T20,-7 M-20,7 Q-10,19 0,7 T20,7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'
};
export function oracle(onNext) {
  const R = 300, mine = Math.max(0, ROLES.indexOf(role()));
  const signName = (r) => S.form === 'neutro' ? r : ROLE_FORMS[r][S.form];
  const rand = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  const stars = Array.from({ length: 46 }, () => { const a = rand() * 6.283, d = 40 + rand() * 120; return [R + Math.cos(a) * d, R + Math.sin(a) * d, .8 + rand() * 1.8]; });
  const ticks = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 6.283; const r1 = i % 4 ? 262 : 252; return `<line x1="${R + Math.cos(a) * r1}" y1="${R + Math.sin(a) * r1}" x2="${R + Math.cos(a) * 270}" y2="${R + Math.sin(a) * 270}"/>`; }).join('');
  const medals = ROLES.map((r, i) => {
    const a = (-90 + i * 90) * Math.PI / 180, x = R + Math.cos(a) * 205, y = R + Math.sin(a) * 205;
    return `<g class="medal${i === mine ? ' medal--mine' : ''}" data-x="${x}" data-y="${y}" transform="translate(${x},${y})" style="color:${roleColor(r)}">
      <circle r="52" class="medal__bg"/><g transform="translate(0,-12)">${GLYPHS[r]}</g>
      <text y="30" text-anchor="middle" class="medal__t">${signName(r)}</text></g>`;
  }).join('');
  const wheel = h('div', { class: 'oracle__wheel', html: `<svg viewBox="0 0 600 600" role="img" aria-label="Rueda del oráculo con los cuatro signos de la trama">
    <circle cx="${R}" cy="${R}" r="290" class="oracle__disc"/>
    <g class="oracle__spin">
      <circle cx="${R}" cy="${R}" r="270" class="oring"/><circle cx="${R}" cy="${R}" r="140" class="oring"/>
      <g class="oticks">${ticks}</g>
      <g class="ostars">${stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
      ${ROLES.map((r, i) => { const a = (-90 + i * 90) * Math.PI / 180; return `<line class="oline" x1="${R}" y1="${R}" x2="${R + Math.cos(a) * 150}" y2="${R + Math.sin(a) * 150}"/>`; }).join('')}
      ${medals}
    </g>
    <text x="${R}" y="${R + 14}" text-anchor="middle" class="oracle__year">2027</text>
    <path d="M${R - 14},10 L${R + 14},10 L${R},34 Z" class="oracle__pin"/>
  </svg>` });
  const card = h('div', { class: 'oracle__card', hidden: true },
    h('div', { class: 'card__k' }, 'Tu signo en la trama'), h('div', { class: 'card__role', style: `color:${roleColor(role())}` }, 'Signo ' + signName(role())),
    h('p', { class: 'oracle__txt', id: 'horo' }, '…'), h('div', { class: 'hint', id: 'lucky' }));
  const ask = h('button', { class: 'btn', onclick: () => consult(true) }, 'Consultar al oráculo ✨');
  const next = nextBar(onNext, 'Abrir mi galletita →'); next.hidden = true;
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'Tu cierre · El oráculo'), h('h1', {}, 'Lo que dicen los astros para 2027'))),
    h('div', { class: 'oracle' }, wheel, h('div', { class: 'oracle__side' },
      h('div', { class: 'say' }, mascot('mystic', 64), h('p', { class: 'say__txt' }, `${firstName(S.name)}, el oráculo de la trama ya leyó tus respuestas. Gira la rueda para descubrir tu profecía.`)),
      h('div', { class: 'row' }, ask), card)), next);
  const text = personalText('horoscope');
  async function consult(animate) {
    ask.disabled = true;
    const svg = d3.select(wheel).select('svg');
    const turn = -mine * 90 - (animate ? 720 : 0);
    const dur = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 3200 : 0;
    svg.select('g.oracle__spin').transition().duration(dur).ease(d3.easeCubicOut)
      .attrTween('transform', () => (t) => `rotate(${turn * t} ${R} ${R})`);
    svg.selectAll('g.medal').transition().duration(dur).ease(d3.easeCubicOut)
      .attrTween('transform', function () { const x = this.dataset.x, y = this.dataset.y; return (t) => `translate(${x},${y}) rotate(${-turn * t})`; });
    await wait(dur + 200);
    wheel.classList.add('oracle__wheel--done');
    const t = await withSpinner(text, 300);
    const txt = typeof t === 'object' && t ? t.text : t;
    card.querySelector('#horo').textContent = `“${txt || SIGNS[role()]}”`;
    card.querySelector('#lucky').textContent = typeof t === 'object' && t && t.lucky ? 'Número de la suerte: ' + t.lucky : '';
    card.hidden = false; ask.hidden = true; next.hidden = false;
    S.oracleSeen = true; persist();
  }
  if (S.oracleSeen) consult(false);
}

/* ---------- Diploma ---------- */
export function diploma() {
  const holder = h('div', { class: 'diploma-wrap' }, h('div', { class: 'hint' }, 'Preparando tu postal…'));
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'Tu cierre · Tu postal'), h('h1', {}, `Tu 2026 en una postal, ${firstName(S.name)}`))), holder);
  (async () => {
    const [gr, me] = await withSpinner(Promise.all([personalText('gratitude'), api.me(S.id), personalText('horoscope')]), 1500);
    const rec = (me && me.received) || [];
    const horo = S.personal && S.personal.horoscope; const horoTxt = typeof horo === 'object' && horo ? horo.text : horo;
    const svg = buildDiploma({ gratitude: gr, horoscope: horoTxt });
    const dl = h('button', { class: 'btn', onclick: () => downloadPNG(svg) }, 'Descargar imagen');
    const pdf = h('button', { class: 'btn btn--ghost', onclick: () => printSVG(svg) }, 'Guardar como PDF');
    holder.replaceChildren(svg, h('div', { class: 'row' }, dl, pdf), h('div', { class: 'say' }, mascot('party', 64), h('p', { class: 'say__txt' }, 'Gracias por tejer este año con nosotros. Guárdala de recuerdo… y ahora sí, ¡vamos a la entrega de diplomas!')));
  })();
}

function wrapText(text, max) {
  const words = String(text || '').split(/\s+/); const lines = []; let cur = '';
  words.forEach((w) => { if ((cur + ' ' + w).trim().length > max) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; });
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function buildDiploma({ gratitude, horoscope }) {
  const W = 1200, H = 850;
  // El diploma siempre va en fondo claro (para imprimir), con los colores de la paleta de día.
  const DAY = { 'Exploración': '#F2B705', 'Conexión': '#FF7A1A', 'Arquitectura': '#13BFB0', 'Tejido': '#FF5CA8' };
  const rc = DAY[role()] || '#FF7A1A', bg = '#FFFFFF', ink = '#0B1F66', muted = '#46557F', navy = '#0B1F66';
  const roleTxt = roleName(role(), S.form).replace('Rol: ', '') + (feat() ? ' ' + alma(feat(), S.form) : '');
  const body = wrapText(`${g(S.form, 'Tejiste 2026 como', 'Tejiste 2026 como', 'Tejiste 2026 desde')} ${roleTxt} y aportaste al conocimiento del equipo desde ${S.answers.km ? S.answers.km.toLowerCase() : 'tu lugar'}. ${gratitude || ''}`, 78);
  const thread = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  viz.myThread(thread, S.id, rc, 560, 90, ['#FF5CA8', '#0B1F66']);
  const paths = thread.innerHTML;
  const y0 = 400 + body.length * 32;
  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Postal 2026 de ${esc(S.name)}">
    <rect width="${W}" height="${H}" fill="${bg}"/>
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="${navy}" stroke-width="6"/>
  <rect x="38" y="38" width="${W - 76}" height="${H - 76}" fill="none" stroke="${rc}" stroke-width="1.5"/>
  <rect x="24" y="24" width="${W - 48}" height="56" fill="${navy}"/>
  <text x="${W / 2}" y="59" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-size="19" font-weight="700" fill="#FFE14D" letter-spacing="1.5">KNOWLEDGE MANAGEMENT PRODUCT PORTFOLIO TEAM · NUESTRA TRAMA 2026</text>
  <text x="${W / 2}" y="170" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-size="58" font-weight="700" fill="${ink}">Una postal de tu 2026</text>
  <text x="${W / 2}" y="225" text-anchor="middle" font-family="Inter, sans-serif" font-size="22" fill="${muted}">Para</text>
  <text x="${W / 2}" y="292" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-size="60" font-weight="700" fill="${navy}">${esc(S.name)}</text>
  <line x1="${W / 2 - 260}" y1="312" x2="${W / 2 + 260}" y2="312" stroke="${rc}" stroke-width="4"/>
  ${body.map((l, i) => `<text x="${W / 2}" y="${362 + i * 32}" text-anchor="middle" font-family="Inter, sans-serif" font-size="22" fill="${ink}">${esc(l)}</text>`).join('')}
  <g transform="translate(110, ${y0})">${paths}</g>
  <text x="140" y="${y0 + 120}" font-family="Inter, sans-serif" font-size="15" fill="${muted}">Tu hilo, hecho con tu año</text>
  <g font-family="Inter, sans-serif" font-size="19" fill="${ink}">
    <text x="720" y="${y0 + 30}">Tu aporte al conocimiento: ${esc(S.answers.km || '—')}</text>
    <text x="720" y="${y0 + 62}">Tu palabra 2027: ${esc(S.answers.word2027 || '—')}</text>
    <text x="720" y="${y0 + 94}">Tu canción 2026: ${esc((S.answers.song || '—').slice(0, 34))}</text>
  </g>
  ${wrapText(horoscope ? 'El oráculo dice: “' + horoscope + '”' : '', 90).slice(0, 2).map((l, i) => `<text x="${W / 2}" y="${H - 116 + i * 24}" text-anchor="middle" font-family="Inter, sans-serif" font-size="17" font-style="italic" fill="${muted}">${esc(l)}</text>`).join('')}
  <text x="${W / 2}" y="${H - 56}" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" fill="${muted}">Knowledge Management Product Portfolio Team · diciembre 2026</text>
  <g transform="translate(${W - 150}, ${H - 150})">${mascotSVG('party', 96).replace('<svg ', '<svg x="0" y="0" ')}</g>
</svg>`;
  const doc = new DOMParser().parseFromString(svgStr, 'image/svg+xml');
  return document.importNode(doc.documentElement, true);
}

function downloadPNG(svg) {
  const data = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 2400; c.height = 1700;
    c.getContext('2d').drawImage(img, 0, 0, 2400, 1700);
    const a = document.createElement('a'); a.download = `postal-trama-2026-${(S.name || 'equipo').replace(/\s+/g, '-')}.png`; a.href = c.toDataURL('image/png'); a.click();
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data);
}
function printSVG(svg) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!doctype html><title>Postal · ${esc(S.name)}</title><style>@page{size:landscape;margin:0}body{margin:0}svg{width:100vw;height:auto}</style>${new XMLSerializer().serializeToString(svg)}<script>onload=()=>print()<\/script>`);
  w.document.close();
}
