// Lógica de roles: 3 preguntas, una opción por rol (orden: Exploración, Conexión, Arquitectura, Tejido).
import { ROLES, ROLE_XY } from './content.js';

export function computeRole(answers) {
  const score = { 'Exploración': 0, 'Conexión': 0, 'Arquitectura': 0, 'Tejido': 0 };
  ['q_tuesday', 'q_phrase', 'q_object'].forEach((k) => {
    const i = Number(answers[k]);
    if (!Number.isNaN(i) && ROLES[i]) score[ROLES[i]] += 1;
  });
  const sorted = ROLES.slice().sort((a, b) => score[b] - score[a]);
  const role = sorted[0];
  const feat = score[sorted[1]] > 0 ? sorted[1] : sorted[1];
  const total = Object.values(score).reduce((a, b) => a + b, 0) || 1;
  let x = 0, y = 0;
  ROLES.forEach((r) => { x += ROLE_XY[r][0] * score[r] / total; y += ROLE_XY[r][1] * score[r] / total; });
  // Pequeño desplazamiento para que los puntos no se superpongan y nadie quede en una esquina exacta.
  x = Math.max(-0.95, Math.min(0.95, x * 0.75 + (Math.random() - 0.5) * 0.25));
  y = Math.max(-0.95, Math.min(0.95, y * 0.75 + (Math.random() - 0.5) * 0.25));
  return { role, feat, x: +x.toFixed(3), y: +y.toFixed(3), score };
}
