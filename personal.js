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
const ROLE_TXT = {
  'Exploración': 'Abres caminos: pruebas, prototipas y traes al equipo lo que todavía no tiene nombre.',
  'Conexión': 'Unes personas e ideas: sabes quién sabe qué y haces que el conocimiento llegue a destino.',
  'Arquitectura': 'Le das forma a lo complejo: ordenas, diseñas el flujo y dejas estructuras que otros pueden usar.',
  'Tejido': 'Sostienes la trama: acompañas, destrabas y cuidas que nadie quede solo con un problema.'
};
const KM_TXT = {
  'Crear': 'Generaste algo que no existía. El equipo hoy tiene más porque te animaste a hacerlo.',
  'Documentar': 'Dejaste por escrito lo que sabíamos. Alguien lo va a usar sin saber que fuiste tú.',
  'Compartir': 'Enseñaste y mostraste cómo se hace. Lo que sabes ya vive también en otras personas.',
  'Conectar': 'Llevaste el saber a quien lo necesitaba. Varias ideas llegaron a destino gracias a ti.',
  'Reusar': 'Aprovechaste lo que ya existía, y así el equipo ganó tiempo para lo nuevo.'
};
export function tuHilo(onNext) {
  const ficha = h('p', { style: 'margin:0' }, '…');
  const mx = svgEl('pmatrix');
  const teamLine = h('p', { class: 'teamline' }, '…');
  // Las gracias que esta persona recibió del equipo (se muestra solo si hay alguna).
  const thanksList = h('div', { class: 'thanks' });
  const thanksTitle = h('div', { class: 'card__k' }, 'Las gracias que recibiste');
  const thanksCard = h('div', { class: 'card', style: 'grid-column: 1 / -1', hidden: true }, thanksTitle, thanksList);
  api.me(S.id).then((r) => {
    const got = ((r && r.received) || []).filter((t) => t && (t.why || t.from));
    if (!got.length) return;
    thanksTitle.textContent = got.length === 1 ? 'Una gracia que recibiste' : `Las ${got.length} gracias que recibiste`;
    thanksList.replaceChildren(...got.map((t) => h('div', { class: 'thanks__item' },
      h('p', { class: 'thanks__why' }, t.why ? `“${t.why}”` : '¡Gracias!'), h('div', { class: 'thanks__from' }, '— ' + (t.from || 'Alguien del equipo')))));
    thanksCard.hidden = false;
  }).catch(() => {});
  const roleLabel = roleName(role(), S.form);
  const featLabel = alma(feat(), S.form);
  app().append(
    h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'Tu cierre · Tu hilo'), h('h1', {}, `${firstName(S.name)}, esto es lo que encontré en tu hilo de 2026`))),
    h('div', { class: 'cards cards--two' },
      h('div', { class: 'card', style: `border-color:${roleColor(role())}` }, h('div', { class: 'card__k' }, 'Tu rol'),
        h('div', { class: 'card__role', style: `color:${roleColor(role())}` }, roleLabel), h('div', {}, featLabel), ficha,
        h('div', { class: 'role-what' }, h('div', { class: 'card__k' }, 'Qué significa este rol'), h('p', { style: 'margin:0' }, ROLE_TXT[role()] || ''))),
      h('div', { class: 'card' }, h('div', { class: 'card__k' }, 'Tu lugar en la trama'), teamLine, mx,
        h('div', { class: 'hint' }, 'Arriba: explorar · abajo: sostener · izquierda: ideas y sistemas · derecha: personas. Cada punto es alguien del equipo, con el color de su rol.')),
      h('div', { class: 'card', style: 'grid-column: 1 / -1' }, h('div', { class: 'card__k' }, 'Tu aporte al conocimiento'), h('div', { class: 'card__role', style: 'color:var(--c-arq)' }, S.answers.km || '—'),
        h('p', { style: 'margin:0;font-size:18px' }, KM_TXT[S.answers.km] || 'Así le diste forma al conocimiento del equipo este año.')),
      thanksCard),
    nextBar(onNext, 'Consultar al oráculo →'));
  const stopMx = live((d) => {
    const others = (d.people || []).filter((p) => p.id !== S.id && p.role);
    viz.personalMatrix(mx, { x: S.x, y: S.y, role: role() }, others);
    // "Somos un equipo X% <rol>": el rol más común del equipo (contándote).
    const all = others.map((p) => p.role).concat(role() ? [role()] : []);
    if (!all.length) { teamLine.textContent = ''; return; }
    const cnt = {}; all.forEach((r) => { cnt[r] = (cnt[r] || 0) + 1; });
    const [topR, topN] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    const pct = (n) => Math.round((n / all.length) * 100);
    const mine = role() && role() !== topR ? ` Tu rol, ${role()}, es el ${pct(cnt[role()] || 0)}% del equipo.` : (role() ? ' Y tú eres parte de esa mayoría.' : '');
    teamLine.replaceChildren(h('b', {}, `Somos un equipo ${pct(topN)}% ${topR}.`), mine);
  });
  withSpinner(personalText('ficha')).then((t) => { ficha.textContent = t || 'Este año sumaste hilos que sostienen la trama. Gracias por eso.'; });
  return stopMx;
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
    const team = f.fromTeam !== false;
    box.replaceChildren(h('div', { class: 'cookie__burst' }, h('div', { html: CRACK }), ...bits), h('div', { class: 'cookie__paper' }, `“${f.text}”`),
      h('div', { class: 'hint' }, `Números de la suerte: ${(f.lucky || [4, 8, 15]).join(' · ')} · ` + (team ? 'Lo escribió alguien de la trama, pensando en quien lo necesite.' : 'Mientras llegan los consejos del equipo, Knowledcito te dejó este.')));
    buddy.replaceChildren(mascot('party', 64), h('p', { class: 'say__txt' }, team ? '¡Crack! Este consejo viajó hasta ti desde alguien del equipo. Guárdalo para enero.' : '¡Crack! Todavía no llegaron consejos del equipo, así que te dejé uno mío. Si vuelves más tarde, puede tocarte uno de alguien de la trama.'));
    if (team) { S.fortune = f; persist(); }
  };
  if (S.fortune) show(S.fortune, false);
  else box.append(h('button', { class: 'cookie__btn', 'aria-label': 'Romper la galletita', html: COOKIE, onclick: async () => {
    const r = await withSpinner(api.fortune(S.id), 900);
    show((r && r.fortune) || { text: 'Pide ayuda antes de lo que crees necesario: alguien en la trama ya resolvió eso.', lucky: [7, 14, 21], fromTeam: false }, true);
    refresh();
  } }), h('div', { class: 'hint', style: 'font-size:18px' }, 'Haz clic para romperla'));
  return live((d) => { const f = d.fortunes || {}; crumbs.textContent = f.opened ? `${f.opened} ${f.opened === 1 ? 'galletita abierta' : 'galletitas abiertas'} en el equipo` : ''; });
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
    const roi = await withSpinner(roiMessage(), 600);
    const gr = roi ? '' : await personalText('gratitude');
    const svg = buildPostal({ gratitude: gr, roi });
    const dl = h('button', { class: 'btn', onclick: () => downloadPNG(svg) }, 'Descargar mi postal');
    const pdf = h('button', { class: 'btn btn--ghost', onclick: () => printSVG(svg) }, 'Guardar como PDF');
    S.finished = true; persist();
    holder.replaceChildren(svg, h('div', { class: 'row' }, dl, pdf),
      h('section', { class: 'the-end' }, h('div', { class: 'the-end__confetti', 'aria-hidden': 'true' }, Array.from({ length: 24 }, (_, i) => h('i', { style: `--x:${(i * 37) % 100}%;--d:${(i % 6) * .25}s;--c:${['#FFE14D', '#FF7A1A', '#2EE6D6', '#FF5CA8'][i % 4]}` }))),
        mascot('party', 110), h('div', { class: 'kicker' }, 'Fin del recorrido'), h('h2', { class: 'the-end__t' }, 'Esta es nuestra trama 2026'),
        h('p', { class: 'the-end__p' }, 'Gracias por tejerla con nosotros. ¡Nos vemos en 2027!')));
  })();
}

/** Pide por adelantado los textos de la IA (ficha, oráculo y mensaje de Roi) mientras la persona mira los resultados. */
let prefetched = false;
export function prefetch() {
  if (prefetched || !S.answers.done2026) return;
  prefetched = true;
  setTimeout(() => { personalText('ficha').then(() => personalText('horoscope')).then(() => roiMessage()).catch(() => { prefetched = false; }); }, 1500);
}

/** Mensaje personal de Roi para esta persona (pestaña "mensajes" de la Sheet). */
async function roiMessage() {
  if (S.personal && S.personal.roi) return S.personal.roi;
  const r = await api.personal(S.id, 'roi');
  const t = r && r.text;
  if (t) S.personal = Object.assign(S.personal || {}, { roi: t });
  return t;
}

function wrapText(text, max) {
  const words = String(text || '').split(/\s+/); const lines = []; let cur = '';
  words.forEach((w) => { if ((cur + ' ' + w).trim().length > max) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; });
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function buildPostal({ gratitude, roi }) {
  const W = 1200, H = 800;
  const DAY = { 'Exploración': '#F2B705', 'Conexión': '#FF7A1A', 'Arquitectura': '#13BFB0', 'Tejido': '#FF5CA8' };
  const rc = DAY[role()] || '#FF7A1A', navy = '#0B1F66', muted = '#5A678F';
  const roleTxt = roleName(role(), S.form).replace('Rol: ', '') + (feat() ? ' ' + alma(feat(), S.form) : '');
  const hello = g(S.form, 'Querida', 'Querido', 'Hola') + ' ' + firstName(S.name) + ':';
  const msg = roi || gratitude || 'Gracias por cada hilo que sumaste a esta trama. El equipo es más fuerte porque estuviste.';
  let lines = wrapText(msg, 31);
  if (lines.length > 8) { lines = lines.slice(0, 8); lines[7] = lines[7].replace(/\s*\S*$/, '') + '…'; }
  const sign = '— Roi y Knowledcito';
  const rnd = (() => { let x = 0; for (const c of S.id) x = (x * 31 + c.charCodeAt(0)) | 0; x = Math.abs(x) || 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  const stars = Array.from({ length: 40 }, () => `<circle cx="${50 + rnd() * 520}" cy="${170 + rnd() * 260}" r="${(0.8 + rnd() * 2).toFixed(1)}" fill="#fff" opacity="${(0.3 + rnd() * 0.6).toFixed(2)}"/>`).join('');
  const grid = Array.from({ length: 14 }, (_, i) => `<line x1="${30 + i * 40}" y1="30" x2="${30 + i * 40}" y2="770" stroke="#fff" stroke-opacity=".05"/>`).join('') +
    Array.from({ length: 19 }, (_, i) => `<line x1="30" y1="${30 + i * 40}" x2="590" y2="${30 + i * 40}" stroke="#fff" stroke-opacity=".05"/>`).join('');
  // Pequeña constelación del equipo, con la estrella de esta persona destacada.
  const pts = Array.from({ length: 11 }, (_, i) => ({ x: 80 + (i % 6) * 88 + rnd() * 40, y: 270 + Math.floor(i / 6) * 120 + rnd() * 60 }));
  const meP = { x: 300, y: 340 };
  const near = (p) => pts.filter((q) => q !== p).sort((a, b) => (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2)).slice(0, 2);
  const lines2 = pts.concat([meP]).flatMap((p) => near(p).map((q) => `<line x1="${p.x.toFixed(0)}" y1="${p.y.toFixed(0)}" x2="${q.x.toFixed(0)}" y2="${q.y.toFixed(0)}" stroke="#fff" stroke-opacity=".3" stroke-width="1.5"/>`)).join('');
  const cols = ['#FFE14D', '#FF7A1A', '#2EE6D6', '#FF5CA8'];
  const constel = `<g>${lines2}${pts.map((p, i) => `<circle cx="${p.x.toFixed(0)}" cy="${p.y.toFixed(0)}" r="5" fill="${cols[i % 4]}"/>`).join('')}
    <circle cx="${meP.x}" cy="${meP.y}" r="26" fill="none" stroke="#FFE14D" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M${meP.x} ${meP.y - 20} L${meP.x + 4} ${meP.y - 4} L${meP.x + 20} ${meP.y} L${meP.x + 4} ${meP.y + 4} L${meP.x} ${meP.y + 20} L${meP.x - 4} ${meP.y + 4} L${meP.x - 20} ${meP.y} L${meP.x - 4} ${meP.y - 4} Z" fill="${rc}"/>
    <text x="${meP.x + 34}" y="${meP.y + 6}" font-family="Inter, sans-serif" font-size="15" font-weight="700" fill="#FFE14D">tu estrella</text></g>`;
  const addr = [['Para', S.name], ['Palabra 2027', S.answers.word2027 || '—'], ['Buzzword', S.answers.buzz || '—'], ['Tu aporte', S.answers.km || '—']];
  const hand = `font-family="Caveat, 'Segoe Print', 'Bradley Hand', cursive"`;
  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Postal 2026 de ${esc(S.name)}">
  <rect x="6" y="10" width="${W - 12}" height="${H - 12}" rx="28" fill="#000" opacity=".18"/>
  <rect x="0" y="0" width="${W - 6}" height="${H - 8}" rx="28" fill="#FFFDF6"/>
  <rect x="30" y="30" width="560" height="${H - 68}" rx="20" fill="${navy}"/>
  <g>${grid}</g><g>${stars}</g>
  <text x="70" y="120" font-family="Archivo, 'Space Grotesk', Inter, sans-serif" font-size="72" font-weight="900" fill="#FFE14D">Saludos</text>
  <text x="70" y="190" font-family="Archivo, 'Space Grotesk', Inter, sans-serif" font-size="58" font-weight="900" fill="#FFFFFF">desde 2026</text>
  ${constel}
  <rect x="70" y="${H - 190}" width="${Math.min(470, 24 + roleTxt.length * 9.6)}" height="40" rx="20" fill="${rc}"/>
  <text x="90" y="${H - 164}" font-family="Inter, sans-serif" font-size="17" font-weight="700" fill="${navy}">${esc(roleTxt)}</text>
  <text x="70" y="${H - 104}" font-family="Inter, sans-serif" font-size="17" font-weight="700" fill="#FFFFFF">Esta es nuestra trama 2026 · ¡Nos vemos en 2027!</text>
  <text x="70" y="${H - 80}" font-family="Inter, sans-serif" font-size="13" fill="#B8C4EE">Knowledge Management Product Portfolio Team</text>
  <g transform="translate(450, ${H - 250})">${mascotSVG('party', 120).replace('<svg ', '<svg x="0" y="0" ')}</g>
  <line x1="630" y1="80" x2="630" y2="${H - 90}" stroke="#D5D9E6" stroke-width="2"/>
  <g transform="translate(1030, 50)">
    <rect width="120" height="146" fill="#FFFFFF" stroke="${navy}" stroke-width="2" stroke-dasharray="5 4"/>
    <rect x="10" y="10" width="100" height="126" fill="#FFE14D"/>
    <g transform="translate(14, 14)">${mascotSVG('happy', 92).replace('<svg ', '<svg x="0" y="0" ')}</g>
    <text x="60" y="124" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" font-weight="800" fill="${navy}">KM · 2026</text>
  </g>
  <g opacity=".55" fill="none" stroke="${navy}" stroke-width="2">
    <circle cx="990" cy="150" r="54"/><circle cx="990" cy="150" r="44"/>
    <path d="M820 120 q15 -10 30 0 t30 0 t30 0 t30 0 M820 140 q15 -10 30 0 t30 0 t30 0 t30 0 M820 160 q15 -10 30 0 t30 0 t30 0 t30 0"/>
  </g>
  <text x="990" y="146" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="800" fill="${navy}" opacity=".7">KM · DIC</text>
  <text x="990" y="164" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="800" fill="${navy}" opacity=".7">2026</text>
  <text x="660" y="262" ${hand} font-size="38" font-weight="700" fill="${navy}">${esc(hello)}</text>
  ${lines.map((l, i) => `<text x="660" y="${302 + i * 33}" ${hand} font-size="29" fill="${navy}">${esc(l)}</text>`).join('')}
  <text x="660" y="${302 + lines.length * 33 + 14}" ${hand} font-size="32" font-weight="700" fill="${rc === '#F2B705' ? '#D99A00' : rc}">${esc(sign)}</text>
  ${addr.map(([k, v], i) => `<text x="660" y="${H - 190 + i * 40}" font-family="Inter, sans-serif" font-size="11" font-weight="700" letter-spacing="1.5" fill="${muted}">${esc(k.toUpperCase())}</text>
    <text x="830" y="${H - 190 + i * 40}" font-family="Inter, sans-serif" font-size="18" font-weight="600" fill="${navy}">${esc(String(v).slice(0, 30))}</text>
    <line x1="660" y1="${H - 180 + i * 40}" x2="1140" y2="${H - 180 + i * 40}" stroke="#D5D9E6" stroke-width="1.5"/>`).join('')}
</svg>`;
  const doc = new DOMParser().parseFromString(svgStr, 'image/svg+xml');
  return document.importNode(doc.documentElement, true);
}

function downloadPNG(svg) {
  const data = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 2400; c.height = 1600;
    c.getContext('2d').drawImage(img, 0, 0, 2400, 1600);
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
