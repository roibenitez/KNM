// Estado de la persona, guardado en el navegador para retomar si recarga.
import { api, setFlushed } from './api.js';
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

/* ---------- Guardado en segundo plano ----------
 * La persona no espera a la Sheet: la respuesta se guarda al instante en el navegador y se envía en una cola.
 * Si un envío falla, la próxima vez se manda todo su estado completo para no perder nada. */
let chain = Promise.resolve();
const snapshot = () => ({ name: S.name, form: S.form, role: S.role, feat: S.feat, x: S.x, y: S.y, answers: S.answers });
function send(patch) {
  chain = chain.then(async () => {
    const body = S.unsynced ? snapshot() : patch;
    const r = await api.save(S.id, body);
    S.unsynced = !(r && r.ok); persist();
  }).catch(() => { S.unsynced = true; persist(); });
  return chain;
}
/** Espera a que se hayan enviado todas las respuestas pendientes. */
export const flushed = () => chain;
setFlushed(() => chain);
/** Guarda en el navegador al instante y en la Sheet en segundo plano. */
export function push(patch) {
  if (patch.answers) Object.assign(S.answers, patch.answers);
  ['name', 'form', 'role', 'feat', 'x', 'y'].forEach((k) => { if (patch[k] != null) S[k] = patch[k]; });
  persist();
  send(patch);
  return Promise.resolve({ ok: true });
}
if (S.unsynced && S.name) send(snapshot());
// Si algún envío falló (servidor ocupado), se reintenta solo cada 15 segundos hasta que entre.
setInterval(() => { if (S.unsynced && S.name) send(snapshot()); }, 15000);

/* ---------- Datos colectivos con actualización automática ---------- */
export const C = { data: null, listeners: new Set(), timer: null };
export async function refresh() {
  if (document.hidden && C.data) return C.data; // pestaña en segundo plano: no consulta
  const d = await api.collective();
  if (d && d.ok) { C.data = d; C.listeners.forEach((fn) => { try { fn(d); } catch (e) { console.error(e); } }); }
  return C.data;
}
export function live(fn) {
  C.listeners.add(fn);
  if (C.data) fn(C.data);
  // Cada navegador consulta con un pequeño desfase, para que 40 personas no golpeen el servidor al mismo tiempo.
  if (!C.timer) { refresh(); C.timer = setInterval(refresh, (POLL_SECONDS + Math.random() * 4) * 1000); }
  return () => { C.listeners.delete(fn); if (!C.listeners.size) { clearInterval(C.timer); C.timer = null; } };
}
