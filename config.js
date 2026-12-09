// ================== Configuración ==================
// 1. Pega aquí la URL de tu Web App de Apps Script (termina en /exec).
export const API_URL = 'https://script.google.com/macros/s/AKfycbw2P3MwJPPK587vI-cgmX2F4fUiv8dnHe02T_jXf6tqksSWw9u04yIooYsMvhmTsu8t/exec';

// 2. Paleta: 'K' Blueprint pop (predeterminada) · 'I' Día y noche · 'E' Eléctrica · 'F' Noche neón · 'G' Tropical · 'H' Aurora · 'A'–'D' anteriores
export const PALETTE = 'K';

// 3. Tamaño aproximado del equipo (para los contadores).
export const TEAM_SIZE = 37;

// Versión de la app: al cambiarla, cada navegador empieza de cero (borra el progreso guardado de pruebas anteriores).
export const APP_VERSION = '2026-12-08-v3';

// Cada cuántos segundos se actualizan las vistas colectivas.
export const POLL_SECONDS = 10;

// Modo demo: se activa con ?demo=1 en la URL, o automáticamente si todavía no pegaste la URL de la API.
export const DEMO = new URLSearchParams(location.search).has('demo') || !API_URL.startsWith('https://');

// Permite probar otra paleta sin tocar el código: ?paleta=B
export const ACTIVE_PALETTE = (new URLSearchParams(location.search).get('paleta') || PALETTE).toUpperCase();
