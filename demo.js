// Modo demo: el equipo simulado va llegando, para ensayar sin la Sheet real.
import { ROLES, KM, SIGNS, TEAM } from './content.js';
import { TEAM_SIZE } from './config.js';
import { computeRole } from './archetype.js';

const NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elena', 'Facundo', 'Gabi', 'Héctor', 'Inés', 'Javier', 'Karina', 'Lucas', 'María', 'Nico', 'Olga', 'Pablo', 'Quimey', 'Rocío', 'Santi', 'Tamara',
  'Ulises', 'Valeria', 'Walter', 'Ximena', 'Yamila', 'Zoe', 'Andrés', 'Belén', 'Camilo', 'Daniela', 'Emilio', 'Flor', 'Gonzalo', 'Helena', 'Iván', 'Julia', 'Kevin', 'Lara', 'Mateo', 'Noelia',
  'Óscar', 'Paula', 'Rafa', 'Sofía', 'Tomás', 'Uma', 'Vicente', 'Wanda', 'Yago', 'Agustina', 'Bautista', 'Cecilia', 'Dante', 'Eva'];
const SONGS = ['Here Comes the Sun', 'Clocks', 'Lose Yourself', 'Viva la Vida', 'Bohemian Rhapsody', 'Clocks', 'Here Comes the Sun', 'Dancing Queen'];
const BUZZ = ['Alineamiento', 'MVP', 'Agéntico', 'Stakeholder', 'Alineamiento', 'Insight', 'Agéntico', 'Alineamiento', 'Deploy'];
const WORDS = ['Foco', 'Experimentar', 'Calma', 'Foco', 'Impacto', 'Juntos', 'Foco', 'Aprender', 'Juego', 'Experimentar'];
const WHY = ['Por destrabar el piloto cuando ya nadie sabía por dónde seguir', 'Por tu paciencia infinita con mis preguntas', 'Por la guía que dejaste: la uso cada semana',
  'Por estar siempre con un “¿te ayudo?”', 'Por enseñarme a escribir mejores prompts', 'Por hacer que las reuniones duren lo que tienen que durar',
  'Por cubrirme cuando más lo necesitaba', 'Por el diagrama que por fin todos entendimos', 'Por tu humor en las semanas difíciles'];
const ATTRACT = ['Foco', 'Tiempo para aprender', 'Más descanso', 'Proyectos con impacto', 'Experimentar', 'Equilibrio', 'Foco', 'Más descanso'];
const rnd = (a) => a[Math.floor(Math.random() * a.length)];

let people = [];
let started = Date.now();
const local = { me: null, personal: {}, games: [] };

function makePerson(i) {
  const answers = {
    q_tuesday: Math.floor(Math.random() * 4), q_phrase: Math.floor(Math.random() * 4), q_object: Math.floor(Math.random() * 4)
  };
  const r = computeRole(answers);
  return {
    id: 'demo' + i, name: TEAM.filter((n) => n !== 'Roi Benitez')[i % (TEAM.length - 1)], form: rnd(['femenino', 'masculino', 'neutro']), role: r.role, feat: r.feat, x: r.x, y: r.y,
    a: { song: rnd(SONGS), km: rnd(KM), buzz: rnd(BUZZ), word2027: rnd(WORDS), done2026: Math.random() < 0.85,
      sp1: Math.floor(Math.random() * 5), sp2: Math.floor(Math.random() * 5), sp3: Math.floor(Math.random() * 5), sp4: Math.random() < .7 ? 4 : Math.floor(Math.random() * 4),
      attract: rnd(ATTRACT), thanks: [], ...answers }
  };
}
function grow() {
  const target = Math.min(TEAM_SIZE - 1, 12 + Math.floor((Date.now() - started) / 2500) * 2);
  while (people.length < target) people.push(makePerson(people.length));
  people.forEach((p) => { if (!p.a.thanks.length && people.length > 5) p.a.thanks = [rnd(people), rnd(people)].filter((q) => q.id !== p.id).map((q) => ({ to: q.id, toName: q.name, why: rnd(WHY) })); });
}

const AI = {
  liked: [{ t: 'Lanzar la nueva plataforma', n: 14 }, { t: 'El equipo', n: 12 }, { t: 'Aprender IA', n: 9 }, { t: 'Los offsites', n: 6 }, { t: 'Ver el impacto', n: 5 }],
  hard: [{ t: 'Cambios de prioridad', n: 13 }, { t: 'Demasiadas reuniones', n: 10 }, { t: 'Plazos ajustados', n: 8 }, { t: 'Trabajo remoto', n: 4 }],
  surprised: [{ t: 'Lo rápido que adoptamos IA', n: 11 }, { t: 'Gente nueva increíble', n: 8 }, { t: 'Cuánto reusamos', n: 6 }, { t: 'Que el piloto escalara', n: 5 }],
  songs: [{ t: 'Here Comes the Sun', n: 7 }, { t: 'Clocks', n: 6 }, { t: 'Rock clásico', n: 9 }, { t: 'Pop latino', n: 7 }, { t: 'Lo-fi para programar', n: 5 }],
  buzz: [{ t: 'Alineamiento', n: 17 }, { t: 'Agéntico', n: 12 }, { t: 'MVP', n: 9 }, { t: 'Stakeholder', n: 7 }, { t: 'Insight', n: 5 }],
  buzzComment: '“Alineamiento” se dijo tanto que ya merece su propio tablero.',
  leave: [{ t: 'Urgencias', n: 14 }, { t: 'Reuniones largas', n: 10 }, { t: 'Perfeccionismo', n: 6 }],
  attract: [{ t: 'Foco', n: 15 }, { t: 'Experimentar', n: 11 }, { t: 'Tiempo para aprender', n: 7 }, { t: 'Más descanso', n: 6 }, { t: 'Proyectos con impacto', n: 5 }],
  attractHeadline: 'Queremos foco… y tiempo para experimentar.',
  flows: [{ from: 0, to: 0, n: 9 }, { from: 0, to: 2, n: 4 }, { from: 1, to: 0, n: 6 }, { from: 1, to: 1, n: 3 }, { from: 2, to: 1, n: 5 }],
  desires: { 'Para mí': 10, 'Para el equipo': 22, 'Aprender': 12, 'Animarnos': 9 },
  desiresHeadline: 'Casi la mitad de los deseos son para el equipo.',
  bold: [{ t: 'Un hackathon interno', pos: 0.35, n: 8 }, { t: 'Publicar nuestro conocimiento abierto', pos: 0.6, n: 6 }, { t: 'Un agente para todo el equipo', pos: 0.92, n: 11 }, { t: 'Documentar mejor', pos: 0.1, n: 5 }],
  tension: { a: 'Más experimentar', b: 'Más foco', na: 14, nb: 11, both: 6 },
  manifesto: [{ line: 'Vamos a probar antes de pedir permiso.', n: 9 }, { line: 'Vamos a cuidar el foco como cuidamos el código.', n: 12 }, { line: 'Vamos a documentar lo que aprendemos, en caliente.', n: 7 },
    { line: 'Vamos a decir “te ayudo” antes de que nos lo pidan.', n: 10 }, { line: 'Vamos a celebrar los errores que nos enseñaron algo.', n: 8 }, { line: 'Y vamos a seguir tejiendo, juntos.', n: 15 }],
  hidden: '11 personas nombraron el lanzamiento de la plataforma como lo mejor del año… y 8 de ellas también como lo más difícil.',
  headlines: { liked: 'Lo que más nos gustó fue lanzar algo juntos.', hard: 'Lo que más nos costó: los cambios de prioridad.', surprised: 'Nos sorprendió lo rápido que aprendimos.', km: 'Compartimos más de lo que documentamos.', credits: 'Las gracias cruzaron todo el equipo.' }
};

export async function collective() {
  grow();
  const all = local.me && local.me.role ? people.concat([{ ...local.me, a: local.me.data }]) : people;
  return {
    ok: true, ts: Date.now(), people: all, ai: AI,
    game: { leaders: [{ name: 'Rocío', score: 800 }, { name: 'Diego', score: 700 }, { name: 'Ana', score: 600 }, { name: 'Mateo', score: 600 }, { name: 'Flor', score: 500 }].concat(local.games).sort((x, y) => y.score - x.score), plays: 30 },
    fortunes: { opened: Math.min(TEAM_SIZE, Math.floor((Date.now() - started) / 4000) + 8), total: TEAM_SIZE, samples: ['Pide ayuda antes de lo que crees necesario.', 'Bloquea una hora por semana para explorar.', 'Celebra cada bug: trae una feature escondida.'] }
  };
}
export async function me(id) {
  if (!local.me) return { ok: true, me: null };
  return { ok: true, me: local.me, received: [{ from: 'Rocío', why: 'por destrabar el piloto' }, { from: 'Diego', why: 'por tu paciencia' }, { from: 'Ana', why: 'por la guía que dejaste' }], personal: local.personal, fortune: null };
}
export async function save(id, patch) {
  local.me = local.me || { id, data: {} };
  Object.assign(local.me, { ...patch, data: { ...local.me.data, ...(patch.answers || {}) } });
  delete local.me.answers;
  return { ok: true };
}
export async function personal(id, kind) {
  await new Promise((r) => setTimeout(r, 1200));
  const role = (local.me && local.me.role) || 'Tejido';
  const texts = {
    ficha: 'Este año fuiste de las personas que hacen que las cosas pasen sin hacer ruido. Más de una idea llegó a destino gracias a ti (y a tu paciencia infinita con los cambios de prioridad).',
    horoscope: { text: 'Los astros ven un 2026 en el que pusiste el cuerpo y el corazón, y guardan especialmente ese momento en que el equipo lanzó algo juntos. Lo que costó también cuenta: te deja más oficio y más equipo para lo que viene. Tu 2027 tiene nombre, y el universo ya está acomodando las piezas para traerte lo que buscas. Tu superpoder en 2027: abrir caminos que todavía no existen. Puedes con esto, y el equipo está contigo.', lucky: '7: las pestañas que vas a cerrar en enero (y volver a abrir en febrero)' },
    roi: 'Gracias por este año tan intenso. Vi cómo sostuviste al equipo en los momentos difíciles y cómo te animaste a probar cosas nuevas. Me encanta trabajar contigo. ¡Vamos por un 2027 enorme!',
    gratitude: 'Gracias por compartir lo que sabes sin que te lo pidan y por estar cuando hizo falta. Esta trama es más fuerte porque estuviste.'
  };
  local.personal[kind] = texts[kind];
  return { ok: true, text: texts[kind] };
}
export async function game(id, name, round, score) {
  const mine = local.games.find((g) => g.mine) || (local.games.push({ name: name + ' (tú)', score: 0, mine: true }), local.games[local.games.length - 1]);
  mine.score += score; return { ok: true };
}
export async function fortune() {
  await new Promise((r) => setTimeout(r, 700));
  return { ok: true, fortune: { text: 'Pregunta “¿alguien ya hizo esto?” antes de empezar. En esta trama, casi siempre alguien sí.', lucky: [4, 8, 15], fromTeam: true } };
}
