// Estado compartido de la persona, guardado en el navegador para retomar si recarga.
import { api } from './api.js';
import { POLL_SECONDS } from './config.js';

const KEY = 'trama2026';
const saved = JSON.parse(localStorage.getItem(KEY) || '{}');

export const S = Object.assign({
  id: 'p_' + Math.random().toString(36).slice(2) + Date.now().toString(36),
  step: 'intro',
  name: '', form: 'neutro', role: '', feat: '', x: null, y: null,
  answers: {},
  done: []
}, saved);

export function persist() { localStorage.setItem(KEY, JSON.stringify(S)); }
persist();

/** Guarda en la Sheet (y en el navegador). */
export async function push(patch) {
  if (patch.answers) Object.assign(S.answers, patch.answers);
  ['name', 'form', 'role', 'feat', 'x', 'y'].forEach((k) => { if (patch[k] != null) S[k] = patch[k]; });
  persist();
  return api.save(S.id, patch);
}

/* ---------- Datos colectivos con actualización automática ---------- */
export const C = { data: null, listeners: new Set(), timer: null };
export async function refresh() {
  const d = await api.collective();
  if (d && d.ok) { C.data = d; C.listeners.forEach((fn) => { try { fn(d); } catch (e) { console.error(e); } }); }
  return C.data;
}
export function live(fn) {
  C.listeners.add(fn);
  if (C.data) fn(C.data);
  if (!C.timer) { refresh(); C.timer = setInterval(refresh, POLL_SECONDS * 1000); }
  return () => { C.listeners.delete(fn); if (!C.listeners.size) { clearInterval(C.timer); C.timer = null; } };
}
