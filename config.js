// ================== Configuración ==================
// 1. Pega aquí la URL de tu Web App de Apps Script (termina en /exec).
export const API_URL = 'https://script.google.com/macros/s/AKfycbzEi3-7DZm1pHSFV-8QKM7TrnO3bQwK1ngRSjc44QCMupckPPS5G3_8NSn9GBTSj08t/exec';

// 2. Paleta: 'E' Eléctrica (predeterminada) · 'A' Trama vibrante · 'B' Noche de datos · 'C' Hilo cálido · 'D' Conocimiento en movimiento
export const PALETTE = 'E';

// 3. Tamaño aproximado del equipo (para los contadores).
export const TEAM_SIZE = 37;

// Cada cuántos segundos se actualizan las vistas colectivas.
export const POLL_SECONDS = 10;

// Modo demo: se activa con ?demo=1 en la URL, o automáticamente si todavía no pegaste la URL de la API.
export const DEMO = new URLSearchParams(location.search).has('demo') || !API_URL.startsWith('https://');

// Permite probar otra paleta sin tocar el código: ?paleta=B
export const ACTIVE_PALETTE = (new URLSearchParams(location.search).get('paleta') || PALETTE).toUpperCase();
