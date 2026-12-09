// Estado de la persona, guardado en el navegador para retomar si recarga.
import { api } from './api.js';
import { POLL_SECONDS, APP_VERSION } from './config.js';

const KEY = 'trama2026';
const params = new URLSearchParams(location.search);
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { saved = {}; }
// Progreso de una versión anterior o pedido de reinicio (?reset=1): se empieza de cero.
if (saved.v !== APP_VERSION || params.has('reset')) saved = {};
if (params.has('reset')) { params.delete('reset'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '')); }

export const S = Object.assign({
  v: APP_VERSION,
  id: 'p_' + Math.random().toString(36).slice(2) + Date.now().toString(36),
  step: 'intro', qstep: 'welcome',
  name: '', form: 'neutro', role: '', feat: '', x: null, y: null,
  answers: {},
  done: []
}, saved);

export function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sin almacenamiento */ } }
persist();

/** Borra el progreso de este navegador y vuelve al inicio. */
export function resetAll() { try { localStorage.removeItem(KEY); } catch (e) { /* nada */ } location.replace(location.pathname + location.search); }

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
