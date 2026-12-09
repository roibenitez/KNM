// Comunicación con la Apps Script (o con el simulador en modo demo).
import { API_URL, DEMO } from './config.js';
import * as demo from './demo.js';
let flushed = () => Promise.resolve();
/** state.js registra aquí su cola, para que los textos personales esperen a que la fila exista. */
export const setFlushed = (fn) => { flushed = fn; };

async function get(params) {
  const url = API_URL + '?' + new URLSearchParams(params).toString();
  const r = await fetch(url, { redirect: 'follow' });
  return r.json();
}
async function post(body) {
  // text/plain evita el preflight de CORS con Apps Script.
  const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
  return r.json();
}
async function safe(fn, fallback) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fn(); if (r && r.ok !== false) return r; } catch (e) { /* reintento */ }
    await new Promise((res) => setTimeout(res, 800 * (i + 1)));
  }
  return fallback;
}

export const api = {
  collective: () => DEMO ? demo.collective() : safe(() => get({ action: 'collective' }), null),
  me: (id) => DEMO ? demo.me(id) : safe(() => get({ action: 'me', id }), { ok: true, me: null }),
  save: (id, patch) => DEMO ? demo.save(id, patch) : safe(() => post({ action: 'save', id, patch }), { ok: false }),
  refreshAI: () => DEMO ? Promise.resolve({ ok: true }) : post({ action: 'ai' }).catch(() => null),
  personal: async (id, kind) => { await flushed(); return DEMO ? demo.personal(id, kind) : safe(() => post({ action: 'personal', id, kind }), { ok: true, text: null }); },
  game: (id, name, round, score) => DEMO ? demo.game(id, name, round, score) : safe(() => post({ action: 'game', id, name, round, score }), { ok: false }),
  fortune: async (id) => { await flushed(); return DEMO ? demo.fortune(id) : safe(() => post({ action: 'fortune', id }), { ok: true, fortune: null }); }
};
