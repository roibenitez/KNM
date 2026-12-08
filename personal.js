// Pantallas personales: tu hilo, juego, galletita, horóscopo y diploma.
import { S, C, live, refresh } from './state.js';
import { api } from './api.js';
import { h, svgEl, withSpinner, wait } from './ui.js';
import { ROLES, SIGNS, roleName, roleColor, color, g, firstName } from './content.js';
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
  const featLabel = feat() ? 'feat. ' + (S.form === 'neutro' ? feat() : roleName(feat(), S.form)) : '';
  app().append(
    h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'Tu 2026 · Tu hilo'), h('h1', {}, `${firstName(S.name)}, esto es lo que encontré en tu hilo de 2026`))),
    h('div', { class: 'cards' },
      h('div', { class: 'card', style: `border-color:${roleColor(role())}` }, h('div', { class: 'card__k' }, 'Tu rol'),
        h('div', { class: 'card__role', style: `color:${roleColor(role())}` }, roleLabel), h('div', {}, featLabel), ficha),
      h('div', { class: 'card' }, h('div', { class: 'card__k' }, 'Tu aporte al conocimiento'), h('div', { class: 'card__role', style: 'font-size:26px' }, S.answers.km || '—'), kmSvg,
        h('div', { class: 'hint' }, `Lo que dejaste: “${S.answers.knowledge || '—'}”`)),
      h('div', { class: 'card' }, h('div', { class: 'card__k' }, 'Tu red de gracias'), egoSvg, h('div', { class: 'hint', id: 'thanks-hint' }, 'Las gracias van llegando a medida que el equipo responde.'))),
    h('div', { class: 'card', style: 'margin-top:18px;border-style:dashed' }, h('div', { class: 'card__k' }, 'Tu hilo generativo · único, hecho con tus respuestas'), thread),
    nextBar(onNext, 'Hacer una pausa →'));
  viz.myThread(thread, S.id, roleColor(role()));
  viz.ego(kmSvg, S.answers.km || 'KM', ['Crear', 'Documentar', 'Compartir', 'Conectar', 'Reusar'].filter((k) => k !== S.answers.km), 320, 170);
  withSpinner(personalText('ficha')).then((t) => { ficha.textContent = t || 'Este año sumaste hilos que sostienen la trama. Gracias por eso.'; });
  const drawThanks = async () => {
    const r = await api.me(S.id);
    const rec = (r && r.received) || [];
    viz.ego(egoSvg, 'Tú', rec.slice(0, 8).map((x) => x.from), 320, 220);
    document.getElementById('thanks-hint') && (document.getElementById('thanks-hint').textContent = rec.length ? `${rec.length} ${rec.length === 1 ? 'persona te dio' : 'personas te dieron'} las gracias${rec[0] && rec[0].why ? ` · “${rec[0].why}”` : ''}` : 'Las gracias van llegando a medida que el equipo responde.');
  };
  drawThanks();
  const t = setInterval(drawThanks, 15000);
  return () => clearInterval(t);
}

/* ---------- Juego · Del bug a la feature ---------- */
export function game(onNext) {
  let round = 1, score = 0;
  const wrap = h('div');
  const leaders = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'Una pausa · Juego'), h('h1', {}, 'Del bug a la feature'))),
    h('p', { class: 'hint', style: 'font-size:17px' }, 'Acá no hay errores malos: cada bug del año dejó una feature. Une cada bug con lo que el equipo aprendió de él. 45 segundos por ronda, 2 rondas.'),
    h('div', { class: 'twocol' }, wrap, h('div', {}, h('div', { class: 'kicker' }, 'Ranking · detectives de aprendizajes'), leaders)));
  const stop = live((d) => {
    const l = ((d.game || {}).leaders || []).slice(0, 6);
    leaders.replaceChildren(...(l.length ? l.map((x, i) => h('div', { class: 'leader' }, h('span', {}, `${i + 1} · ${x.name}`), h('b', {}, `${x.score} pts`))) : [h('div', { class: 'hint' }, 'Todavía nadie terminó una ronda.')]));
  });
  const SAMPLE = [
    { bug: 'Lanzamos sin probar con usuarios reales', learned: 'Un test rápido con 5 personas ahorra semanas' },
    { bug: 'Dos equipos construyeron lo mismo', learned: 'Preguntar “¿alguien ya hizo esto?” antes de empezar' },
    { bug: 'La documentación quedó para el final… y no llegó', learned: 'Documentar mientras se hace' },
    { bug: 'Estimamos dos semanas y fueron seis', learned: 'Partir el trabajo en pedazos más chicos' },
    { bug: 'Una demo falló frente a todos', learned: 'Tener siempre un plan B grabado' },
    { bug: 'Un deploy un viernes a la tarde', learned: 'Los viernes son para documentar' },
    { bug: 'Un dato mal cargado nos costó una semana', learned: 'Validar los datos de entrada antes que nada' },
    { bug: 'Un prompt larguísimo que nadie entendía', learned: 'Instrucciones cortas y con ejemplos' }
  ];
  async function play() {
    const d = C.data || await refresh();
    let pool = ((d && d.ai && d.ai.gamePairs) || []).filter((p) => p.bug && p.learned);
    if (pool.length < 8) pool = pool.concat(SAMPLE.filter((s) => !pool.some((p) => p.bug === s.bug)));
    pool = pool.sort(() => Math.random() - .5);
    const pairs = pool.slice((round - 1) * 4, round * 4);
    const right = pairs.map((p, i) => ({ ...p, i })).sort(() => Math.random() - .5);
    let sel = null, matched = 0, left = 45, roundScore = 0;
    const bar = h('div', {}); const timer = h('div', { class: 'timer' }, bar);
    const status = h('div', { class: 'hint', 'aria-live': 'polite' }, `Ronda ${round} de 2 · Tus puntos: ${score}`);
    const L = pairs.map((p, i) => h('button', { class: 'gcard', onclick: (e) => { L.forEach((b) => b.setAttribute('aria-pressed', 'false')); sel = i; e.currentTarget.setAttribute('aria-pressed', 'true'); } }, p.bug));
    const R = right.map((p) => h('button', { class: 'gcard', onclick: (e) => {
      if (sel == null) { status.textContent = 'Primero elige un bug a la izquierda.'; return; }
      const btn = e.currentTarget;
      if (p.i === sel) {
        btn.classList.add('ok'); L[sel].classList.add('ok'); btn.disabled = true; L[sel].disabled = true; L[sel].setAttribute('aria-pressed', 'false');
        matched++; roundScore += 100 + left * 2; sel = null;
        status.textContent = matched === 4 ? '¡Ronda perfecta!' : '¡Correcto! Ese bug ya es una feature.';
        if (matched === 4) end();
      } else { btn.classList.remove('no'); void btn.offsetWidth; btn.classList.add('no'); status.textContent = 'Casi. Prueba con otro aprendizaje.'; }
    } }, p.learned));
    wrap.replaceChildren(h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, timer, status,
      h('div', { class: 'game' }, h('div', { class: 'game__col' }, h('div', { class: 'kicker' }, 'Bugs'), L), h('div', { class: 'game__mid' }, 'une con'), h('div', { class: 'game__col' }, h('div', { class: 'kicker' }, 'Aprendizajes'), R))));
    const tick = setInterval(() => { left--; bar.style.width = (left / 45 * 100) + '%'; if (left <= 0) end(); }, 1000);
    bar.style.width = '100%';
    let ended = false;
    async function end() {
      if (ended) return; ended = true; clearInterval(tick);
      score += roundScore;
      [...L, ...R].forEach((b) => { b.disabled = true; });
      await api.game(S.id, S.name, round, roundScore); refresh();
      const btn = round < 2 ? h('button', { class: 'btn', onclick: () => { round++; play(); } }, 'Siguiente ronda →')
        : h('div', {}, h('p', { class: 'slide__h' }, `Ningún bug fue en vano. Hiciste ${score} puntos.`), h('button', { class: 'btn', onclick: onNext }, 'Ver el ranking de buzzwords →'));
      wrap.append(h('div', { style: 'margin-top:16px' }, btn));
    }
  }
  play();
  return stop;
}

/* ---------- Galletita de la fortuna ---------- */
const COOKIE = `<svg width="300" height="210" viewBox="0 0 200 140" aria-hidden="true"><path d="M20 100 Q100 -10 180 100 Q140 80 100 120 Q60 80 20 100 Z" fill="#E8B04B" stroke="#A8741E" stroke-width="3"/><path d="M100 120 Q98 80 100 45" fill="none" stroke="#A8741E" stroke-width="2"/></svg>`;
const CRACK = `<svg width="340" height="196" viewBox="0 0 260 150" aria-hidden="true"><path d="M10 110 Q60 20 110 95 Q80 90 60 125 Q35 100 10 110 Z" fill="#E8B04B" stroke="#A8741E" stroke-width="3"/><path d="M150 95 Q200 20 250 110 Q225 100 200 125 Q180 90 150 95 Z" fill="#E8B04B" stroke="#A8741E" stroke-width="3"/></svg>`;
export function fortune(onNext) {
  const box = h('div', { class: 'cookie' });
  const crumbs = h('div', { class: 'hint' });
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, '2027 · Una galletita para ti'), h('h1', {}, `${firstName(S.name)}, alguien del equipo te dejó algo`))), box, h('div', { style: 'text-align:center' }, crumbs), nextBar(onNext, 'Ver tu horóscopo →'));
  const show = (f) => {
    box.replaceChildren(h('div', { html: CRACK }), h('div', { class: 'cookie__paper' }, `“${f.text}”`),
      h('div', { class: 'hint' }, `Números de la suerte: ${(f.lucky || [4, 8, 15]).join(' · ')} · Lo escribió alguien de la trama, pensando en quien lo necesite.`));
    S.fortune = f;
  };
  if (S.fortune) show(S.fortune);
  else box.append(h('button', { class: 'cookie__btn', 'aria-label': 'Romper la galletita', html: COOKIE, onclick: async () => {
    const r = await withSpinner(api.fortune(S.id), 900);
    show((r && r.fortune) || { text: 'Pide ayuda antes de lo que crees necesario: alguien en la trama ya resolvió eso.', lucky: [7, 14, 21] });
    refresh();
  } }), h('div', { class: 'hint', style: 'font-size:18px' }, 'Haz clic para romperla'));
  return live((d) => { const f = d.fortunes || {}; crumbs.textContent = `${f.opened || 0} galletitas abiertas en el equipo`; });
}

/* ---------- Horóscopo tech 2027 ---------- */
export function horoscope(onNext) {
  const mine = h('div', { class: 'card', style: `border-color:${roleColor(role())};border-width:3px` }, h('div', { class: 'card__k' }, 'Tu horóscopo 2027'),
    h('div', { class: 'card__role' }, 'Signo ' + (S.form === 'neutro' ? role() : roleName(role(), S.form))), h('p', { class: 'slide__h', id: 'horo' }, '…'), h('div', { class: 'hint', id: 'lucky' }));
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, '2027 · Para sacar una sonrisa'), h('h1', {}, 'Lo que dicen los astros para 2027'))),
    mine, h('div', { class: 'kicker', style: 'margin:24px 0 10px' }, 'Los cuatro signos de la trama'),
    h('div', { class: 'cards' }, ROLES.map((r) => h('div', { class: 'card' }, h('div', { class: 'card__role', style: `font-size:22px;color:${roleColor(r)}` }, 'Signo ' + r), h('p', { style: 'margin:0' }, `“${SIGNS[r]}”`)))),
    nextBar(onNext, 'Ir al cierre →'));
  withSpinner(personalText('horoscope')).then((t) => {
    const txt = typeof t === 'object' && t ? t.text : t;
    document.getElementById('horo').textContent = `“${txt || SIGNS[role()]}”`;
    document.getElementById('lucky').textContent = typeof t === 'object' && t && t.lucky ? 'Número de la suerte: ' + t.lucky : '';
  });
}

/* ---------- Diploma ---------- */
export function diploma() {
  const holder = h('div', { class: 'diploma-wrap' }, h('div', { class: 'hint' }, 'Preparando tu diploma…'));
  app().append(h('div', { class: 'view__head' }, h('div', {}, h('div', { class: 'kicker' }, 'El cierre'), h('h1', {}, `Gracias, ${firstName(S.name)}`))), holder);
  (async () => {
    const [gr, me] = await withSpinner(Promise.all([personalText('gratitude'), api.me(S.id), personalText('horoscope')]), 1500);
    const rec = (me && me.received) || [];
    const horo = S.personal && S.personal.horoscope; const horoTxt = typeof horo === 'object' && horo ? horo.text : horo;
    const svg = buildDiploma({ gratitude: gr, received: rec.length, horoscope: horoTxt });
    const dl = h('button', { class: 'btn', onclick: () => downloadPNG(svg) }, 'Descargar imagen');
    const pdf = h('button', { class: 'btn btn--ghost', onclick: () => printSVG(svg) }, 'Guardar como PDF');
    holder.replaceChildren(svg, h('div', { class: 'row' }, dl, pdf), h('p', { class: 'hint' }, 'Gracias por tejer este año con nosotros. Nos vemos en 2027.'));
  })();
}

function wrapText(text, max) {
  const words = String(text || '').split(/\s+/); const lines = []; let cur = '';
  words.forEach((w) => { if ((cur + ' ' + w).trim().length > max) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; });
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function buildDiploma({ gratitude, received, horoscope }) {
  const W = 1200, H = 850; const rc = roleColor(role());
  const bg = color('--bg') || '#fff', ink = color('--ink') || '#1a1a1a', muted = color('--muted') || '#666';
  const roleTxt = roleName(role(), S.form).replace('Rol: ', '') + (feat() ? ' feat. ' + (S.form === 'neutro' ? feat() : roleName(feat(), S.form)) : '');
  const body = wrapText(`${g(S.form, 'Por tejer 2026 como', 'Por tejer 2026 como', 'Por tejer 2026 desde')} ${roleTxt} y por aportar al conocimiento del equipo desde ${S.answers.km || 'tu lugar'}. ${gratitude || ''}`, 78);
  const thread = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  viz.myThread(thread, S.id, rc, 560, 90);
  const paths = thread.innerHTML;
  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Diploma de agradecimiento de ${esc(S.name)}">
  <defs><linearGradient id="dg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#FF5A1F"/><stop offset=".35" stop-color="#E8336D"/><stop offset=".65" stop-color="#7B4FD6"/><stop offset="1" stop-color="#005CFF"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="${bg}"/>
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="url(#dg)" stroke-width="6"/>
  <rect x="38" y="38" width="${W - 76}" height="${H - 76}" fill="none" stroke="${rc}" stroke-width="1.5"/>
  <rect x="24" y="24" width="${W - 48}" height="56" fill="url(#dg)"/>
  <text x="${W / 2}" y="60" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-size="22" font-weight="700" fill="#FFFFFF" letter-spacing="2">KNOWLEDGE MANAGEMENT · NUESTRA TRAMA 2026</text>
  <text x="${W / 2}" y="170" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-size="58" font-weight="700" fill="${ink}">Diploma de agradecimiento</text>
  <text x="${W / 2}" y="225" text-anchor="middle" font-family="Inter, sans-serif" font-size="22" fill="${muted}">Se otorga a</text>
  <text x="${W / 2}" y="292" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-size="60" font-weight="700" fill="${rc}">${esc(S.name)}</text>
  <line x1="${W / 2 - 260}" y1="312" x2="${W / 2 + 260}" y2="312" stroke="${ink}" stroke-width="2"/>
  ${body.map((l, i) => `<text x="${W / 2}" y="${362 + i * 32}" text-anchor="middle" font-family="Inter, sans-serif" font-size="22" fill="${ink}">${esc(l)}</text>`).join('')}
  <g transform="translate(110, ${400 + body.length * 32})">${paths}</g>
  <text x="140" y="${520 + body.length * 32}" font-family="Inter, sans-serif" font-size="15" fill="${muted}">Tu hilo, hecho con tu año</text>
  <g font-family="Inter, sans-serif" font-size="19" fill="${ink}">
    <text x="720" y="${430 + body.length * 32}">${received} ${received === 1 ? 'persona te dio' : 'personas te dieron'} las gracias</text>
    <text x="720" y="${462 + body.length * 32}">Tu palabra 2027: ${esc(S.answers.word2027 || '—')}</text>
    <text x="720" y="${494 + body.length * 32}">Tu canción 2026: ${esc((S.answers.song || '—').slice(0, 34))}</text>
  </g>
  ${wrapText(horoscope ? 'Tu horóscopo 2027: “' + horoscope + '”' : '', 90).slice(0, 2).map((l, i) => `<text x="${W / 2}" y="${H - 108 + i * 24}" text-anchor="middle" font-family="Inter, sans-serif" font-size="17" font-style="italic" fill="${muted}">${esc(l)}</text>`).join('')}
  <text x="${W / 2}" y="${H - 52}" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" fill="${muted}">Equipo de Knowledge Management · diciembre 2026</text>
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
    const a = document.createElement('a'); a.download = `diploma-trama-2026-${(S.name || 'equipo').replace(/\s+/g, '-')}.png`; a.href = c.toDataURL('image/png'); a.click();
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data);
}
function printSVG(svg) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!doctype html><title>Diploma · ${esc(S.name)}</title><style>@page{size:landscape;margin:0}body{margin:0}svg{width:100vw;height:auto}</style>${new XMLSerializer().serializeToString(svg)}<script>onload=()=>print()<\/script>`);
  w.document.close();
}
