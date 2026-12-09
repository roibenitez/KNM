// Visualizaciones en red con D3. Todas dibujan en un <svg> con viewBox 1000×420.
import { color, roleColor, ROLES, sameName } from './content.js';

const W = 1000, H = 420;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let tipEl;
function tip(ev, text) {
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; document.body.appendChild(tipEl); }
  if (!text) { tipEl.hidden = true; return; }
  tipEl.hidden = false; tipEl.textContent = text;
  tipEl.style.left = ev.clientX + 12 + 'px'; tipEl.style.top = ev.clientY + 12 + 'px';
}
function base(svgEl, label) {
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', label);
  return svg;
}
function hash(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }
function seeded(seed) { let s = seed || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
export const palette = () => ['--c-exp', '--c-con', '--c-arq', '--c-tej', '--c-km'].map(color);

/** Grupos con un núcleo cada uno; cada punto es una persona o una respuesta. Mantiene posiciones entre actualizaciones. */
export function clusterNet(svgEl, groups, opts = {}) {
  const svg = base(svgEl, opts.label || 'Red por grupos');
  const k = groups.length || 1;
  const centers = groups.map((g, i) => ({ x: W * (i + 0.5) / k, y: H / 2 - 14 }));
  const prev = svgEl.__nodes || new Map();
  const hubs = groups.map((g, i) => ({ id: 'hub:' + g.key, hub: true, label: g.label, color: g.color, fx: centers[i].x, fy: centers[i].y, n: g.items.length }));
  const nodes = [...hubs];
  const links = [];
  groups.forEach((g, i) => g.items.forEach((it) => {
    const old = prev.get(it.id);
    const n = { id: it.id, label: it.label, color: g.color, gi: i, x: old ? old.x : centers[i].x + (Math.random() - .5) * 40, y: old ? old.y : centers[i].y + (Math.random() - .5) * 40, fresh: !old };
    nodes.push(n); links.push({ source: 'hub:' + g.key, target: it.id });
  }));
  (opts.cross || []).slice(0, 24).forEach(([a, b]) => { if (nodes.find((n) => n.id === a) && nodes.find((n) => n.id === b)) links.push({ source: a, target: b, cross: true }); });
  svgEl.__nodes = new Map(nodes.filter((n) => !n.hub).map((n) => [n.id, n]));

  const r = Math.min(W / k, H) * 0.34;
  let gL = svg.select('g.links'); if (gL.empty()) { gL = svg.append('g').attr('class', 'links'); svg.append('g').attr('class', 'nodes'); svg.append('g').attr('class', 'labels'); }
  const gN = svg.select('g.nodes'), gT = svg.select('g.labels');
  const link = gL.selectAll('line').data(links, (d) => (d.source.id || d.source) + '>' + (d.target.id || d.target))
    .join('line').attr('stroke', (d) => d.cross ? color('--muted') : color('--line')).attr('stroke-opacity', (d) => d.cross ? .35 : .9)
    .attr('stroke-dasharray', (d) => d.cross ? '4 4' : null).attr('stroke-width', 1.2);
  const node = gN.selectAll('circle').data(nodes, (d) => d.id).join(
    (enter) => enter.append('circle').attr('r', 0).call((e) => e.transition().duration(reduced ? 0 : 700).attr('r', (d) => d.hub ? 14 : 6.5)),
    (update) => update, (exit) => exit.remove())
    .attr('fill', (d) => d.hub ? color('--bg') : d.color).attr('stroke', (d) => d.hub ? d.color : 'none').attr('stroke-width', 4)
    .on('mousemove', (ev, d) => tip(ev, d.hub ? `${d.label} · ${d.n}` : d.label)).on('mouseleave', (ev) => tip(ev, null));
  gT.selectAll('text').data(hubs, (d) => d.id).join('text').attr('text-anchor', 'middle').attr('font-weight', 700).attr('font-size', 17)
    .attr('x', (d) => d.fx).attr('y', (d) => d.fy + r + 30).text((d) => `${d.label} · ${d.n}`);

  if (svgEl.__sim) svgEl.__sim.stop();
  const ctr = (d) => centers[d.gi] || centers[0] || { x: W / 2, y: H / 2 };
  const sim = d3.forceSimulation(nodes);
  svgEl.__sim = sim;
  sim.force('link', d3.forceLink(links).id((d) => d.id).distance((d) => d.cross ? 300 : 24 + Math.random() * r * .7).strength((d) => d.cross ? 0.002 : .5))
    .force('charge', d3.forceManyBody().strength(-14))
    .force('collide', d3.forceCollide((d) => d.hub ? 20 : 8.5))
    .force('x', d3.forceX((d) => ctr(d).x).strength(.06))
    .force('y', d3.forceY((d) => ctr(d).y).strength(.08))
    .on('tick', () => {
      nodes.forEach((n) => { if (!n.hub) { n.x = Math.max(10, Math.min(W - 10, n.x)); n.y = Math.max(10, Math.min(H - 40, n.y)); } });
      link.attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y).attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y);
      node.attr('cx', (d) => d.x).attr('cy', (d) => d.y);
    });
  sim.alpha(reduced ? 0.01 : 0.6).restart();
  if (reduced) { sim.stop(); for (let i = 0; i < 200; i++) sim.tick(); sim.on('tick')(); }
}

/** Red radial: un centro y temas alrededor (tamaño = cuántas veces se mencionó). */
export function radial(svgEl, center, items, opts = {}) {
  const svg = base(svgEl, opts.label || 'Red radial'); svg.selectAll('*').remove();
  const cols = palette(); const max = d3.max(items, (d) => d.n) || 1;
  const cx = W / 2, cy = H / 2 - 8;
  const pts = items.map((d, i) => {
    const a = i / items.length * Math.PI * 2 - Math.PI / 2;
    return { ...d, x: cx + Math.cos(a) * W * .33, y: cy + Math.sin(a) * H * .34, r: 10 + 26 * d.n / max, c: cols[i % cols.length] };
  });
  svg.append('g').selectAll('line').data(pts).join('line').attr('x1', cx).attr('y1', cy).attr('x2', cx).attr('y2', cy)
    .attr('stroke', (d) => d.c).attr('stroke-opacity', .45).attr('stroke-width', (d) => 1 + 6 * d.n / max)
    .transition().duration(reduced ? 0 : 800).attr('x2', (d) => d.x).attr('y2', (d) => d.y);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (pts.length > 2 && hash(a.t + b.t) % 3 === 0) svg.append('line').attr('x1', a.x).attr('y1', a.y).attr('x2', b.x).attr('y2', b.y).attr('stroke', color('--muted')).attr('stroke-opacity', .3).attr('stroke-dasharray', '4 4');
  }
  const g = svg.append('g').selectAll('g').data(pts).join('g').attr('transform', (d) => `translate(${d.x},${d.y})`);
  g.append('circle').attr('r', 0).attr('fill', (d) => d.c).transition().delay((d, i) => reduced ? 0 : 300 + i * 90).duration(500).attr('r', (d) => d.r);
  g.append('text').attr('text-anchor', 'middle').attr('y', (d) => d.r + 20).attr('font-size', 16).attr('font-weight', 600).text((d) => d.t);
  g.append('text').attr('text-anchor', 'middle').attr('y', 5).attr('font-size', 13).attr('font-weight', 700).attr('fill', '#fff').text((d) => d.n);
  const R = Math.max(46, Math.min(80, String(center).length * 9));
  svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', R).attr('fill', color('--ink'));
  svg.append('text').attr('x', cx).attr('y', cy + 7).attr('text-anchor', 'middle').attr('font-size', 20).attr('font-weight', 700).style('fill', color('--bg')).text(center);
}

/** Dos columnas unidas: lo que se suelta → lo que se busca (grosor = personas). */
export function bipartite(svgEl, left, right, flows) {
  const svg = base(svgEl, 'Red de dos columnas'); svg.selectAll('*').remove();
  const lx = 300, rx = W - 300; const max = d3.max(flows, (d) => d.n) || 1;
  const ly = left.map((d, i) => H * (i + .5) / left.length), ry = right.map((d, i) => H * (i + .5) / right.length);
  if (!flows.length) left.forEach((d, i) => flows.push({ from: i, to: i % right.length, n: 1 }));
  svg.append('g').selectAll('path').data(flows.filter((f) => left[f.from] && right[f.to])).join('path').attr('fill', 'none')
    .attr('stroke', color('--accent')).attr('stroke-opacity', .35).attr('stroke-width', (d) => 3 + 22 * d.n / max)
    .attr('d', (d) => `M${lx},${ly[d.from]} C${W / 2},${ly[d.from]} ${W / 2},${ry[d.to]} ${rx},${ry[d.to]}`);
  const nl = d3.max(left, (d) => d.n) || 1, nr = d3.max(right, (d) => d.n) || 1;
  left.forEach((d, i) => {
    svg.append('circle').attr('cx', lx).attr('cy', ly[i]).attr('r', 10 + 16 * d.n / nl).attr('fill', color('--c-exp'));
    svg.append('text').attr('x', lx - 36).attr('y', ly[i] + 6).attr('text-anchor', 'end').attr('font-size', 24).attr('font-weight', 600).text(d.t);
  });
  right.forEach((d, i) => {
    svg.append('circle').attr('cx', rx).attr('cy', ry[i]).attr('r', 10 + 16 * d.n / nr).attr('fill', color('--c-arq'));
    svg.append('text').attr('x', rx + 36).attr('y', ry[i] + 6).attr('font-size', 24).attr('font-weight', 600).text(d.t);
  });
}

/** Ideas sobre un eje de prudente a audaz; los puntitos son quienes propusieron algo parecido. */
export function axisNet(svgEl, items) {
  const svg = base(svgEl, 'Termómetro de audacia'); svg.selectAll('*').remove();
  const rand = seeded(7); const y = H / 2;
  const grad = svg.append('defs').append('linearGradient').attr('id', 'audacia');
  grad.append('stop').attr('offset', 0).attr('stop-color', color('--c-km'));
  grad.append('stop').attr('offset', 1).attr('stop-color', color('--c-exp'));
  svg.append('rect').attr('x', 40).attr('y', y - 4).attr('width', W - 80).attr('height', 8).attr('rx', 4).attr('fill', 'url(#audacia)');
  svg.append('text').attr('x', 40).attr('y', H - 14).attr('font-size', 14).text('Prudente');
  svg.append('text').attr('x', W - 40).attr('y', H - 14).attr('text-anchor', 'end').attr('font-size', 14).text('Audaz');
  const max = d3.max(items, (d) => d.n) || 1;
  items.forEach((d, i) => {
    const x = 60 + d.pos * (W - 120), r = 10 + 18 * d.n / max, c = d3.interpolateRgb(color('--c-km'), color('--c-exp'))(d.pos);
    for (let k = 0; k < d.n; k++) {
      const px = x + (rand() - .5) * 90, py = y + (rand() - .5) * 120;
      svg.append('line').attr('x1', x).attr('y1', y).attr('x2', px).attr('y2', py).attr('stroke', c).attr('stroke-opacity', .3);
      svg.append('circle').attr('cx', px).attr('cy', py).attr('r', 3.5).attr('fill', c).attr('opacity', .8);
    }
    svg.append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', c);
    svg.append('text').attr('x', x).attr('y', i % 2 ? y + r + 70 : y - r - 56).attr('text-anchor', 'middle').attr('font-size', 16).attr('font-weight', 600).text(d.t);
  });
}

/** Dos núcleos opuestos; al medio, quienes quieren las dos cosas. */
export function tensionNet(svgEl, t) {
  const svg = base(svgEl, 'Tensión creativa'); svg.selectAll('*').remove();
  const rand = seeded(11); const ax = W * .22, bx = W * .78, cy = H / 2 - 10;
  const pts = [];
  [[ax, t.na, color('--c-exp')], [bx, t.nb, color('--c-arq')]].forEach(([hx, n, c]) => {
    for (let i = 0; i < n; i++) { const a = rand() * 6.28, d = 40 + rand() * 80; pts.push({ x: hx + Math.cos(a) * d, y: cy + Math.sin(a) * d * .8, c, links: [hx] }); }
  });
  for (let i = 0; i < (t.both || 0); i++) pts.push({ x: W * .4 + rand() * W * .2, y: cy - 80 + rand() * 160, c: color('--c-tej'), links: [ax, bx] });
  pts.forEach((p) => p.links.forEach((hx) => svg.append('line').attr('x1', hx).attr('y1', cy).attr('x2', p.x).attr('y2', p.y).attr('stroke', p.c).attr('stroke-opacity', .35).attr('stroke-dasharray', p.links.length > 1 ? '4 4' : null)));
  pts.forEach((p) => svg.append('circle').attr('cx', p.x).attr('cy', p.y).attr('r', 6).attr('fill', p.c));
  [[ax, t.a, color('--c-exp')], [bx, t.b, color('--c-arq')]].forEach(([x, label, c]) => {
    svg.append('circle').attr('cx', x).attr('cy', cy).attr('r', 22).attr('fill', c);
    svg.append('text').attr('x', x).attr('y', H - 14).attr('text-anchor', 'middle').attr('font-size', 20).attr('font-weight', 700).text(label);
  });
  svg.append('text').attr('x', W / 2).attr('y', 28).attr('text-anchor', 'middle').attr('font-size', 14).style('fill', color('--muted')).text(`${t.both || 0} personas quieren las dos cosas`);
}

/** Pares [quien agradece, quien recibe]: por id o, si la persona aún no había entrado, por nombre. */
export function thanksPairs(people) {
  const ids = new Set(people.map((p) => p.id)); const out = [];
  people.forEach((p) => ((p.a && p.a.thanks) || []).forEach((t) => {
    let to = t.to && ids.has(t.to) ? t.to : null;
    if (!to && t.toName) { const q = people.find((x) => sameName(x.name, t.toName)); if (q) to = q.id; }
    if (to && to !== p.id) out.push([p.id, to]);
  }));
  return out;
}
/** Red de agradecimientos: cada línea va de quien agradece a quien recibe. */
export function creditsNet(svgEl, people) {
  const svg = base(svgEl, 'Red de agradecimientos');
  const prev = svgEl.__nodes || new Map();
  const nodes = people.map((p) => { const o = prev.get(p.id); return { id: p.id, name: p.name, role: p.role, x: o ? o.x : W / 2 + (Math.random() - .5) * 200, y: o ? o.y : H / 2 + (Math.random() - .5) * 200 }; });
  const ids = new Set(nodes.map((n) => n.id));
  const links = [];
  thanksPairs(people).forEach(([a, b]) => { if (ids.has(a) && ids.has(b) && a !== b) links.push({ source: a, target: b }); });
  svgEl.__nodes = new Map(nodes.map((n) => [n.id, n]));
  const deg = {}; links.forEach((l) => { deg[l.target] = (deg[l.target] || 0) + 1; });
  let gL = svg.select('g.links'); if (gL.empty()) { svg.append('defs').append('marker').attr('id', 'arr').attr('viewBox', '0 0 10 10').attr('refX', 16).attr('refY', 5).attr('markerWidth', 5).attr('markerHeight', 5).attr('orient', 'auto').append('path').attr('d', 'M0,0 L10,5 L0,10 z').attr('fill', color('--muted')); gL = svg.append('g').attr('class', 'links'); svg.append('g').attr('class', 'nodes'); }
  const link = gL.selectAll('line').data(links, (d) => d.source + '>' + d.target).join('line').attr('stroke', color('--muted')).attr('stroke-opacity', .35).attr('marker-end', 'url(#arr)');
  const node = svg.select('g.nodes').selectAll('circle').data(nodes, (d) => d.id).join('circle')
    .attr('r', 7).attr('fill', (d) => roleColor(d.role))
    .on('mousemove', (ev, d) => tip(ev, d.name)).on('mouseleave', (ev) => tip(ev, null));
  if (svgEl.__sim) svgEl.__sim.stop();
  const sim = d3.forceSimulation(nodes); svgEl.__sim = sim;
  sim.force('link', d3.forceLink(links).id((d) => d.id).distance(70).strength(.25)).force('charge', d3.forceManyBody().strength(-70))
    .force('center', d3.forceCenter(W / 2, H / 2)).force('collide', d3.forceCollide(14))
    .on('tick', () => {
      nodes.forEach((n) => { n.x = Math.max(16, Math.min(W - 16, n.x)); n.y = Math.max(16, Math.min(H - 16, n.y)); });
      link.attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y).attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y);
      node.attr('cx', (d) => d.x).attr('cy', (d) => d.y);
    });
  sim.alpha(.7).restart();
  if (reduced) { sim.stop(); for (let i = 0; i < 200; i++) sim.tick(); sim.on('tick')(); }
}

/** Matriz 2×2 en vivo: cada persona aterriza según su mezcla de roles; se une a sus dos vecinos más cercanos. */
export function matrix(svgEl, people, meId) {
  const svg = d3.select(svgEl).attr('viewBox', '0 0 1000 560').attr('role', 'img').attr('aria-label', 'Matriz de roles en vivo');
  const MW = 1000, MH = 560, px = (x) => MW / 2 + x * (MW / 2 - 40), py = (y) => MH / 2 - y * (MH / 2 - 40);
  if (svg.select('g.frame').empty()) {
    const f = svg.append('g').attr('class', 'frame');
    [['Exploración', 0, 0], ['Conexión', 1, 0], ['Arquitectura', 0, 1], ['Tejido', 1, 1]].forEach(([r, i, j]) => {
      f.append('rect').attr('x', i * MW / 2).attr('y', j * MH / 2).attr('width', MW / 2).attr('height', MH / 2).attr('fill', roleColor(r)).attr('fill-opacity', .08);
      f.append('text').attr('x', i ? MW - 18 : 18).attr('y', j ? MH - 18 : 34).attr('text-anchor', i ? 'end' : 'start').attr('font-size', 22).attr('font-weight', 700).style('fill', roleColor(r)).text(r);
    });
    f.append('line').attr('x1', MW / 2).attr('x2', MW / 2).attr('y1', 0).attr('y2', MH).attr('stroke', color('--line'));
    f.append('line').attr('y1', MH / 2).attr('y2', MH / 2).attr('x1', 0).attr('x2', MW).attr('stroke', color('--line'));
    svg.append('g').attr('class', 'links'); svg.append('g').attr('class', 'nodes');
  }
  const pts = people.filter((p) => p.role && p.x !== '' && p.x != null).map((p) => ({ ...p, cx: px(+p.x), cy: py(+p.y) }));
  const links = [];
  pts.forEach((p) => pts.filter((q) => q.id !== p.id).sort((a, b) => (a.cx - p.cx) ** 2 + (a.cy - p.cy) ** 2 - ((b.cx - p.cx) ** 2 + (b.cy - p.cy) ** 2)).slice(0, 2)
    .forEach((q) => links.push({ id: [p.id, q.id].sort().join('|'), a: p, b: q })));
  const uniq = [...new Map(links.map((l) => [l.id, l])).values()];
  svg.select('g.links').selectAll('line').data(uniq, (d) => d.id).join('line').attr('stroke', color('--muted')).attr('stroke-opacity', .25)
    .attr('x1', (d) => d.a.cx).attr('y1', (d) => d.a.cy).attr('x2', (d) => d.b.cx).attr('y2', (d) => d.b.cy);
  svg.select('g.nodes').selectAll('circle').data(pts, (d) => d.id).join(
    (enter) => enter.append('circle').attr('cx', (d) => d.cx).attr('cy', -20).attr('r', 9)
      .call((e) => e.transition().duration(reduced ? 0 : 900).ease(d3.easeBounceOut).attr('cy', (d) => d.cy)),
    (update) => update.attr('cx', (d) => d.cx).attr('cy', (d) => d.cy))
    .attr('fill', (d) => roleColor(d.role)).attr('stroke', (d) => d.id === meId ? color('--ink') : 'none').attr('stroke-width', 4)
    .attr('r', (d) => d.id === meId ? 13 : 9)
    .on('mousemove', (ev, d) => tip(ev, d.name)).on('mouseleave', (ev) => tip(ev, null));
}

/** Hilo generativo: una curva única por persona. */
export function threadPath(seedStr, w, h, y0, amp, startFrac = 0) {
  const rand = seeded(hash(seedStr) + 1); const f = 1 + rand() * 2.5, ph = rand() * 6, a = amp * (.5 + rand() * .6);
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60; if (t < startFrac) continue;
    pts.push([t * w, y0 + Math.sin(t * f * 6.283 + ph) * a + Math.sin(t * 17 + ph) * a * .15]);
  }
  return d3.line().curve(d3.curveCatmullRom)(pts);
}
const ARR_FRAC = { 'Antes de 2026': 0, 'Q1': 0.05, 'Q2': 0.28, 'Q3': 0.52, 'Q4': 0.76 };
const KM_W = { 'Crear': 4, 'Documentar': 3, 'Compartir': 5, 'Conectar': 3.5, 'Reusar': 2.5 };

/** Tapiz: un hilo por persona. Empieza cuando llegó; color = rol; grosor = aporte al conocimiento. */
export function tapiz(svgEl, people, meId, w = W, h = 460) {
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Tapiz del equipo: un hilo por persona');
  const list = people.filter((p) => p.role);
  const sel = svg.selectAll('path').data(list, (d) => d.id).join((enter) => enter.append('path')
    .attr('fill', 'none').attr('stroke-linecap', 'round')
    .attr('d', (d, i) => threadPath(d.id, w, h, h * (i + .5) / Math.max(1, list.length), 22, ARR_FRAC[(d.a || {}).arrival] || 0))
    .each(function () { const L = this.getTotalLength(); d3.select(this).attr('stroke-dasharray', L).attr('stroke-dashoffset', reduced ? 0 : L); })
    .call((e) => e.transition().delay((d, i) => reduced ? 0 : i * 60).duration(reduced ? 0 : 1600).attr('stroke-dashoffset', 0)));
  sel.attr('stroke', (d) => roleColor(d.role)).attr('stroke-width', (d) => d.id === meId ? 7 : KM_W[(d.a || {}).km] || 2.5)
    .attr('opacity', (d) => !meId || d.id === meId ? 1 : .75)
    .on('mousemove', (ev, d) => tip(ev, d.name)).on('mouseleave', (ev) => tip(ev, null));
  if (meId) sel.filter((d) => d.id === meId).raise();
}

/** Red personal de gracias: tú al centro y quienes te agradecieron alrededor. */
export function ego(svgEl, centerLabel, others, w = 320, h = 220) {
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Tu red de agradecimientos'); svg.selectAll('*').remove();
  const cx = w / 2, cy = h / 2, cols = palette();
  others.forEach((o, i) => {
    const a = i / Math.max(1, others.length) * 6.283 + .4, x = cx + Math.cos(a) * w * .36, y = cy + Math.sin(a) * h * .34;
    svg.append('line').attr('x1', cx).attr('y1', cy).attr('x2', x).attr('y2', y).attr('stroke', cols[i % 5]).attr('stroke-width', 2.5).attr('stroke-opacity', .6);
    svg.append('circle').attr('cx', x).attr('cy', y).attr('r', 8).attr('fill', cols[i % 5]);
    svg.append('text').attr('x', x).attr('y', y + 22).attr('text-anchor', 'middle').attr('font-size', 12).text(o);
  });
  svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', Math.max(26, String(centerLabel).length * 5)).attr('fill', color('--ink'));
  svg.append('text').attr('x', cx).attr('y', cy + 5).attr('text-anchor', 'middle').attr('font-size', 14).attr('font-weight', 700).style('fill', color('--bg')).text(centerLabel);
}

/** Hilo personal (tres hebras con los colores de la paleta). */
export function myThread(svgEl, seed, roleCol, w = 640, h = 90, cols) {
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Tu hilo generativo'); svg.selectAll('*').remove();
  [[(cols || [])[0] || color('--c-con'), 10, 'a'], [(cols || [])[1] || color('--c-km'), 5, 'b'], [roleCol, 3.5, 'c']].forEach(([c, sw, k]) =>
    svg.append('path').attr('d', threadPath(seed + k, w, h, h / 2, h * .3)).attr('fill', 'none').attr('stroke', c).attr('stroke-width', sw).attr('stroke-linecap', 'round'));
}

/** Constelación del equipo: una estrella por persona; se enciende cuando termina sus respuestas. */
export function constellation(svgEl, roster, meName) {
  const CW = 1000, CH = 560, cx = CW / 2, cy = CH / 2 - 6;
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${CW} ${CH}`).attr('role', 'img')
    .attr('aria-label', `Constelación del equipo: ${roster.filter((r) => r.on).length} de ${roster.length} estrellas encendidas`);
  if (svg.select('g.sky').empty()) {
    const defs = svg.append('defs');
    const f = defs.append('filter').attr('id', 'glow').attr('x', '-100%').attr('y', '-100%').attr('width', '300%').attr('height', '300%');
    f.append('feGaussianBlur').attr('stdDeviation', 5).attr('result', 'b');
    const m = f.append('feMerge'); m.append('feMergeNode').attr('in', 'b'); m.append('feMergeNode').attr('in', 'SourceGraphic');
    const sky = svg.append('g').attr('class', 'sky'); const rand = seeded(42);
    for (let i = 0; i < 90; i++) sky.append('circle').attr('class', 'twinkle').attr('cx', rand() * CW).attr('cy', rand() * CH)
      .attr('r', .6 + rand() * 1.3).attr('fill', color('--ink')).attr('opacity', .15 + rand() * .3).style('animation-delay', (rand() * 4).toFixed(2) + 's');
    svg.append('g').attr('class', 'clines'); svg.append('g').attr('class', 'cstars');
  }
  const N = roster.length;
  const pts = roster.map((r, i) => {
    const rr = Math.sqrt((i + .6) / N), a = i * 2.39996 + 0.7, j = seeded(hash(r.name) + 3);
    return { ...r, x: cx + Math.cos(a) * rr * 430 + (j() - .5) * 34, y: cy + Math.sin(a) * rr * 225 + (j() - .5) * 26 };
  });
  const lit = pts.filter((p) => p.on);
  const links = [];
  lit.forEach((p) => lit.filter((q) => q.name !== p.name).sort((a, b) => (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2)).slice(0, 2)
    .forEach((q) => links.push({ id: [p.name, q.name].sort().join('|'), a: p, b: q })));
  const uniq = [...new Map(links.map((l) => [l.id, l])).values()];
  svg.select('g.clines').selectAll('line').data(uniq, (d) => d.id).join(
    (e) => e.append('line').attr('x1', (d) => d.a.x).attr('y1', (d) => d.a.y).attr('x2', (d) => d.a.x).attr('y2', (d) => d.a.y)
      .call((t) => t.transition().duration(reduced ? 0 : 1200).attr('x2', (d) => d.b.x).attr('y2', (d) => d.b.y)))
    .attr('stroke', color('--ink')).attr('stroke-opacity', .28).attr('stroke-width', 1.2);
  const g = svg.select('g.cstars').selectAll('g.star').data(pts, (d) => d.name).join((e) => {
    const s = e.append('g').attr('class', 'star');
    s.append('circle').attr('class', 'halo'); s.append('path').attr('class', 'spark'); s.append('circle').attr('class', 'core');
    s.append('text').attr('class', 'slabel').attr('text-anchor', 'middle');
    return s;
  }).attr('transform', (d) => `translate(${d.x},${d.y})`)
    .on('mousemove', (ev, d) => tip(ev, d.name + (d.on ? ' · encendida' : ' · por encenderse'))).on('mouseleave', (ev) => tip(ev, null));
  g.classed('me-on', (d) => d.on && d.name === meName);
  g.select('circle.halo').attr('r', (d) => d.name === meName ? 15 : 0).attr('fill', 'none').attr('stroke', color('--ink')).attr('stroke-width', 2).attr('stroke-dasharray', '3 3');
  g.select('path.spark').attr('d', (d) => d.on ? 'M0,-17 L2.5,-2.5 L17,0 L2.5,2.5 L0,17 L-2.5,2.5 L-17,0 L-2.5,-2.5 Z' : '')
    .attr('fill', (d) => d.on ? (roleColor(d.role) || color('--c-km')) : 'none').attr('opacity', .9);
  g.select('circle.core').attr('filter', (d) => d.on ? 'url(#glow)' : null)
    .attr('fill', (d) => d.on ? (roleColor(d.role) || color('--c-km')) : color('--muted')).attr('opacity', (d) => d.on ? 1 : .45)
    .transition().duration(reduced ? 0 : 700).attr('r', (d) => d.on ? 7 : 3.5);
  g.select('text.slabel').attr('y', (d) => d.on ? 30 : 18).attr('font-size', 12).attr('font-weight', (d) => d.on ? 700 : 400)
    .style('fill', (d) => d.on ? color('--ink') : color('--muted')).style('opacity', (d) => d.on ? 1 : .7).text((d) => d.short);
}

/** Barras de ranking (HTML) para los tableros. */
export function rankList(items, opts = {}) {
  const max = d3.max(items, (d) => d.n) || 1; const cols = palette();
  const ol = document.createElement('ol'); ol.className = 'rank';
  items.forEach((d, i) => {
    const li = document.createElement('li');
    const c = opts.color || cols[(opts.offset || 0) + i % 5];
    li.innerHTML = `<span class="rank__pos">${i + 1}</span><span class="rank__body"><span class="rank__t"></span><span class="rank__bar"><i style="width:${Math.max(6, d.n / max * 100)}%;background:${c}"></i></span></span><b class="rank__n">${d.n}</b>`;
    li.querySelector('.rank__t').textContent = d.t;
    ol.appendChild(li);
  });
  return ol;
}

/** Espectro como nube: cada persona es una bolita ubicada según su respuesta (0–4), dispersa sin pisarse. */
export function spectrumSwarm(svgEl, people, key, meId) {
  const SW = 1000, SH = 240, pad = 50, mid = SH / 2 + 8;
  const px = (v) => pad + v / 4 * (SW - pad * 2);
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${SW} ${SH}`).attr('role', 'img').attr('aria-label', 'Respuestas del equipo en esta línea');
  if (svg.select('g.axis').empty()) {
    const ax = svg.append('g').attr('class', 'axis');
    ax.append('line').attr('x1', pad).attr('x2', SW - pad).attr('y1', mid).attr('y2', mid).attr('stroke', color('--line')).attr('stroke-width', 2);
    [0, 1, 2, 3, 4].forEach((v) => ax.append('circle').attr('cx', px(v)).attr('cy', mid).attr('r', 3).attr('fill', color('--muted')).attr('opacity', .5));
    svg.append('g').attr('class', 'dots'); svg.append('g').attr('class', 'avg');
  }
  const list = people.filter((p) => p.a && p.a[key] != null && p.a[key] !== '');
  const prev = svgEl.__pos || new Map();
  const nodes = list.map((p) => {
    const r = seeded(hash(p.id + key));
    const tx = px(+p.a[key]) + (r() - .5) * 150;
    const o = prev.get(p.id);
    return { id: p.id, name: p.name, role: p.role, tx, x: o ? o.x : tx, y: o ? o.y : mid + (r() - .5) * 120, me: p.id === meId };
  });
  const sim = d3.forceSimulation(nodes).force('x', d3.forceX((d) => d.tx).strength(.12)).force('y', d3.forceY(mid).strength(.015))
    .force('collide', d3.forceCollide(13)).stop();
  for (let i = 0; i < 120; i++) sim.tick();
  nodes.forEach((n) => { n.x = Math.max(pad - 20, Math.min(SW - pad + 20, n.x)); n.y = Math.max(34, Math.min(SH - 12, n.y)); });
  svgEl.__pos = new Map(nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
  svg.select('g.dots').selectAll('circle').data(nodes, (d) => d.id).join(
    (e) => e.append('circle').attr('cx', (d) => d.tx).attr('cy', mid).attr('r', 0)
      .call((t) => t.transition().duration(reduced ? 0 : 900).ease(d3.easeBackOut).attr('r', (d) => d.me ? 13 : 10).attr('cx', (d) => d.x).attr('cy', (d) => d.y)),
    (u) => u.call((t) => t.transition().duration(reduced ? 0 : 700).attr('cx', (d) => d.x).attr('cy', (d) => d.y)))
    .attr('fill', (d) => roleColor(d.role)).attr('fill-opacity', .9)
    .attr('stroke', (d) => d.me ? color('--ink') : 'none').attr('stroke-width', 3)
    .on('mousemove', (ev, d) => tip(ev, d.name)).on('mouseleave', (ev) => tip(ev, null));
  const avg = list.length ? d3.mean(list, (p) => +p.a[key]) : null;
  svg.select('g.avg').selectAll('*').remove();
  if (avg != null) {
    const g = svg.select('g.avg').append('g').attr('transform', `translate(${px(avg)},0)`);
    g.append('line').attr('y1', 26).attr('y2', SH - 14).attr('stroke', color('--ink')).attr('stroke-width', 2).attr('stroke-dasharray', '4 4').attr('opacity', .6);
    g.append('text').attr('y', 18).attr('text-anchor', 'middle').attr('font-size', 18).attr('font-weight', 700).style('fill', color('--ink')).text('promedio');
  }
}

/** Red de palabras 2027: palabras (amarillo) y deseos (aqua) unidos por persona. Tamaño = cuántas personas. */
export function wordNet(svgEl, nodes, links) {
  const NW = 1000, NH = 520;
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${NW} ${NH}`).attr('role', 'img').attr('aria-label', 'Red de palabras y deseos para 2027');
  if (svg.select('g.l').empty()) { svg.append('g').attr('class', 'l'); svg.append('g').attr('class', 'n'); }
  const prev = svgEl.__nodes || new Map();
  const max = d3.max(nodes, (d) => d.n) || 1;
  const N = nodes.map((d) => { const o = prev.get(d.id); return { ...d, r: 7 + 18 * Math.sqrt(d.n / max), x: o ? o.x : NW / 2 + (Math.random() - .5) * 300, y: o ? o.y : NH / 2 + (Math.random() - .5) * 200 }; });
  const ids = new Set(N.map((d) => d.id));
  const Lk = links.filter((l) => ids.has(l.source) && ids.has(l.target)).map((l) => ({ ...l }));
  svgEl.__nodes = new Map(N.map((d) => [d.id, d]));
  const col = (d) => d.type === 'w' ? color('--c-exp') : color('--c-arq');
  const link = svg.select('g.l').selectAll('line').data(Lk, (d) => d.source + '>' + d.target).join('line')
    .attr('stroke', color('--ink')).attr('stroke-opacity', .35).attr('stroke-width', (d) => 1.5 + d.n * 1.5);
  const g = svg.select('g.n').selectAll('g.wn').data(N, (d) => d.id).join((e) => {
    const x = e.append('g').attr('class', 'wn');
    x.append('circle').attr('r', 0).transition().duration(reduced ? 0 : 700).attr('r', (d) => d.r);
    x.append('text').attr('text-anchor', 'middle');
    return x;
  });
  g.select('circle').attr('fill', col).attr('fill-opacity', .95).transition().duration(reduced ? 0 : 500).attr('r', (d) => d.r);
  g.select('text').attr('dy', (d) => d.r + 18).attr('font-size', (d) => 14 + 10 * d.n / max).attr('font-weight', 700)
    .style('fill', color('--ink')).text((d) => d.t);
  g.on('mousemove', (ev, d) => tip(ev, `${d.t} · ${d.n} ${d.n === 1 ? 'persona' : 'personas'}`)).on('mouseleave', (ev) => tip(ev, null));
  if (svgEl.__sim) svgEl.__sim.stop();
  const sim = d3.forceSimulation(N); svgEl.__sim = sim;
  sim.force('link', d3.forceLink(Lk).id((d) => d.id).distance(140).strength(.35))
    .force('charge', d3.forceManyBody().strength(-520)).force('x', d3.forceX(NW / 2).strength(.025)).force('y', d3.forceY(NH / 2).strength(.07))
    .force('collide', d3.forceCollide((d) => d.r + Math.min(70, 8 + d.t.length * 4)).strength(.9))
    .on('tick', () => {
      N.forEach((d) => { d.x = Math.max(90, Math.min(NW - 90, d.x)); d.y = Math.max(d.r + 6, Math.min(NH - d.r - 26, d.y)); });
      link.attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y).attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y);
      g.attr('transform', (d) => `translate(${d.x},${d.y})`);
    });
  sim.alpha(.9).restart();
  if (reduced) { sim.stop(); for (let i = 0; i < 300; i++) sim.tick(); sim.on('tick')(); }
}

/** Tu lugar en la matriz: los cuatro cuadrantes, el equipo en tenue y tu punto con "Estás acá". */
export function personalMatrix(svgEl, me, others) {
  const MW = 600, MH = 400, px = (x) => MW / 2 + x * (MW / 2 - 30), py = (y) => MH / 2 - y * (MH / 2 - 30);
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${MW} ${MH}`).attr('role', 'img').attr('aria-label', 'Tu lugar en la matriz de roles'); svg.selectAll('*').remove();
  [['Exploración', 0, 0], ['Conexión', 1, 0], ['Arquitectura', 0, 1], ['Tejido', 1, 1]].forEach(([r, i, j]) => {
    svg.append('rect').attr('x', i * MW / 2).attr('y', j * MH / 2).attr('width', MW / 2).attr('height', MH / 2).attr('fill', roleColor(r)).attr('fill-opacity', r === me.role ? .22 : .07);
    svg.append('text').attr('x', i ? MW - 14 : 14).attr('y', j ? MH - 14 : 28).attr('text-anchor', i ? 'end' : 'start').attr('font-size', 17).attr('font-weight', 700).style('fill', roleColor(r)).text(r);
  });
  svg.append('line').attr('x1', MW / 2).attr('x2', MW / 2).attr('y1', 0).attr('y2', MH).attr('stroke', color('--line'));
  svg.append('line').attr('y1', MH / 2).attr('y2', MH / 2).attr('x1', 0).attr('x2', MW).attr('stroke', color('--line'));
  const ax = (x, y, t, a) => svg.append('text').attr('x', x).attr('y', y).attr('text-anchor', a).attr('font-size', 12).style('fill', color('--muted')).text(t);
  ax(MW / 2, 14, 'explorar', 'middle'); ax(MW / 2, MH - 4, 'sostener', 'middle');
  others.filter((p) => p.x !== '' && p.x != null).forEach((p) => svg.append('circle').attr('cx', px(+p.x)).attr('cy', py(+p.y)).attr('r', 5).attr('fill', roleColor(p.role)).attr('opacity', .35));
  if (me.x == null || me.x === '') return;
  const cx = px(+me.x), cy = py(+me.y);
  svg.append('circle').attr('class', 'mepulse').attr('cx', cx).attr('cy', cy).attr('r', 14).attr('fill', 'none').attr('stroke', color('--ink')).attr('stroke-width', 2);
  svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 10).attr('fill', roleColor(me.role)).attr('stroke', color('--ink')).attr('stroke-width', 3);
  const left = cx > MW - 150;
  svg.append('text').attr('x', cx + (left ? -20 : 20)).attr('y', cy + 6).attr('text-anchor', left ? 'end' : 'start').attr('font-size', 18).attr('font-weight', 800)
    .style('fill', color('--ink')).style('paint-order', 'stroke').style('stroke', color('--soft')).style('stroke-width', '5px').text('Estás acá');
}
