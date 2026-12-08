// Textos, preguntas y roles de la experiencia.
import { TEAM_SIZE } from './config.js';

export const ROLES = ['Exploración', 'Conexión', 'Arquitectura', 'Tejido'];
export const ROLE_VAR = { 'Exploración': '--c-exp', 'Conexión': '--c-con', 'Arquitectura': '--c-arq', 'Tejido': '--c-tej' };
export const ROLE_FORMS = {
  'Exploración': { femenino: 'Exploradora', masculino: 'Explorador', neutro: 'Exploración' },
  'Conexión': { femenino: 'Conectora', masculino: 'Conector', neutro: 'Conexión' },
  'Arquitectura': { femenino: 'Arquitecta', masculino: 'Arquitecto', neutro: 'Arquitectura' },
  'Tejido': { femenino: 'Tejedora', masculino: 'Tejedor', neutro: 'Tejido' }
};
// Coordenadas en la matriz (x: ideas -1 ↔ personas +1 · y: sostener -1 ↔ explorar +1)
export const ROLE_XY = { 'Exploración': [-1, 1], 'Conexión': [1, 1], 'Arquitectura': [-1, -1], 'Tejido': [1, -1] };
export const KM = ['Crear', 'Documentar', 'Compartir', 'Conectar', 'Reusar'];

// Equipo de Knowledge Management (para elegir a quién agradecer).
export const TEAM = ['Brandow Brusly Leon Rodriguez', 'Cristina Choque', 'Helen Urgelles', 'Leonar Santiago Castro', 'Pablo Alvarez Ojeda', 'Diego Mateus',
  'Fernando Cuervo', 'Juan Camilo Gomez', 'Manuel Alaminos Domínguez', 'Ricardo Ospina', 'Tatiana Herszlikowicz', 'Julian Florez', 'Santiago García',
  'Tatiana Cuellar', 'Roi Benitez', 'María Fernanda Martinez', 'Florinel Daniel Micu', 'Jonattan Guerrero', 'Jimena Salinas', 'Juan Manuel Lopez Manfre',
  'Giledys Rivas', 'Martin Lagues', 'Gabriela Reygadas', 'Pablo Lopez Ortega', 'Javier Salazar', 'Javier Fernandez Sanchez', 'Luis Madrid', 'Bibiana Mora',
  'Jonathan Villamil', 'Jose Alberto Perez Rosales', 'Evert Anderson Huamani Lopez', 'Francisco Escandon', 'Luis Babativa', 'Diana Lopez Figueroa',
  'Martin Abraham De Lara Medina', 'Fernando Cueva Toussain', 'Chrystian Sanchez'];

/** Normaliza un nombre: minúsculas, sin tildes ni espacios extra. */
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-zñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
/** ¿Es la misma persona? Igual nombre completo, o mismo primer nombre y al menos un apellido en común. */
export function sameName(a, b) {
  const x = norm(a).split(' ').filter(Boolean), y = norm(b).split(' ').filter(Boolean);
  if (!x.length || !y.length) return false;
  if (x.join(' ') === y.join(' ')) return true;
  return x[0] === y[0] && x.slice(1).some((w) => w.length > 2 && y.slice(1).includes(w));
}
export const firstName = (s) => String(s || '').trim().split(/\s+/)[0] || '';

export function roleName(role, form) {
  if (!role || !ROLE_FORMS[role]) return '';
  const n = ROLE_FORMS[role][form || 'neutro'];
  return form === 'neutro' ? 'Rol: ' + n : n;
}
export const g = (form, f, m, n) => (form === 'femenino' ? f : form === 'masculino' ? m : n);
export const color = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
export const roleColor = (role) => color(ROLE_VAR[role] || '--muted');

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* ---------- Bienvenida ---------- */
export const WELCOME = [
  { key: 'name', type: 'text', big: true, label: 'Tu nombre y apellido', placeholder: 'Por ejemplo: Gabriela Reygadas',
    ask: () => 'Hola. Te doy la bienvenida a la trama de Knowledge Management 2026. Soy la Trama: vamos a recorrer juntos lo que pasó este año. ¿Cómo te llamas? Escribe tu nombre y apellido.',
    react: (v) => `¡Qué bueno tenerte acá, ${firstName(v)}!` },
  { key: 'form', type: 'choice', profile: true,
    options: [['femenino', 'En femenino · “Exploradora”'], ['masculino', 'En masculino · “Explorador”'], ['neutro', 'Neutro · “Rol: Exploración”']],
    ask: (c) => `Al final te voy a dar un rol, ${c.name}. ¿Cómo prefieres que te lo diga?`,
    react: () => 'Anotado. Así te voy a nombrar en toda la experiencia.' },
  { key: 'song', type: 'text', label: 'Tu canción', placeholder: 'Canción y artista',
    ask: () => 'Antes de viajar a enero: ¿qué canción fue tu 2026? La vamos a sumar a la playlist del equipo.',
    react: (v) => pick([`“${v}”. Listo, ya suena en la playlist del equipo.`, `Buena elección. “${v}” entra directo a la playlist.`]) }
];

/* ---------- Capítulo 1 · El recorrido ---------- */
export const CH1 = [
  { key: 'liked', type: 'textarea', big: true, label: 'Lo que te gustó', placeholder: 'Una escena, una persona, un logro, algo pequeño…',
    ask: (c) => `Para empezar, ${c.name}: tómate unos segundos y piensa en tu 2026. Busca una escena concreta. ¿Qué te gustó de este año?`,
    react: () => pick(['Qué lindo recuerdo. Gracias por compartirlo.', 'Eso merece quedar en la trama.']) },
  { key: 'hard', type: 'textarea', label: 'Lo que te costó', placeholder: 'Sin culpas: solo lo que fue difícil',
    ask: () => 'Ahora, sin culpas: ¿qué te costó este año?',
    react: () => 'Gracias por la honestidad. Lo difícil también es parte del tejido.' },
  { key: 'surprised', type: 'textarea', label: 'Lo que te sorprendió', placeholder: 'Algo que no esperabas',
    ask: () => 'Y por último: ¿qué te sorprendió o te llamó la atención?',
    react: () => 'Me encanta. Ahora hablemos de cómo tejiste este año.' }
];

/* ---------- Capítulo 2 · Lo que tejimos ---------- */
export const CH2 = [
  { key: 'q_tuesday', type: 'choice', role: true, options: ['probando algo nuevo', 'en una llamada presentando a dos personas', 'armando un proceso', 'ayudando a alguien a destrabarse'].map((t, i) => [i, t]),
    ask: (c) => `${c.name}, un martes cualquiera de 2026 el equipo te encontraba…`,
    react: (v, c, label) => `“${label}”. Te imaginaba ahí.` },
  { key: 'q_phrase', type: 'choice', role: true, options: ['“¿Y si lo prototipamos?”', '“Te presento a quien hizo eso”', '“Primero dibujemos el flujo”', '“¿Te ayudo a destrabarlo?”'].map((t, i) => [i, t]),
    ask: () => 'Una frase que dijiste mil veces en 2026. ¿Cuál es más tuya?',
    react: () => pick(['Clásico. Alguien más del equipo eligió esa misma.', 'Esa frase ya debería tener su propio sticker.']) },
  { key: 'q_object', type: 'choice', role: true, options: ['Una brújula', 'Un puente', 'Una caja de herramientas', 'Un ovillo'].map((t, i) => [i, t]),
    ask: () => 'Si tu 2026 fuera un objeto, sería…',
    react: (v, c, label) => `${label}. Lo guardo para tu hilo.` },
  { key: 'km', type: 'choice', options: [['Crear', 'Crear: generé algo que no existía'], ['Documentar', 'Documentar: dejé por escrito lo que sabíamos'], ['Compartir', 'Compartir: enseñé o mostré cómo se hace'], ['Conectar', 'Conectar: llevé el saber a quien lo necesitaba'], ['Reusar', 'Reusar: aproveché algo existente']],
    ask: () => 'Ahora algo muy nuestro. Somos un equipo de conocimiento: ¿cuál fue tu mayor aporte al conocimiento del equipo?',
    react: (v) => `${v}. Eso también es Knowledge Management, aunque no siempre lo llamemos así.` },
  { key: 'knowledge', type: 'text', label: 'Un conocimiento que dejaste', placeholder: 'Una guía, un truco, una forma de hacer…',
    ask: () => '¿Qué conocimiento concreto dejaste en el equipo este año?',
    react: () => 'Gracias. Alguien lo va a usar sin saber que fuiste tú.' },
  { key: 'buzz', type: 'choice', other: true, options: ['Alineamiento', 'MVP', 'Stakeholder', 'Insight', 'User journey', 'Deploy', 'Agéntico'].map((t) => [t, t]),
    ask: () => 'Momento ligero: ¿cuál fue la buzzword del año? Puedes elegir una o escribir la tuya.',
    react: (v) => `“${v}”. Ya veremos si gana el ranking…` },
  { key: 'bug', type: 'bug',
    ask: () => 'Acá los errores son aprendizaje. Cuéntame un bug de tu año —algo que salió mal— y qué aprendiste de él.',
    react: () => 'Gracias. Ese bug ya es una feature.' },
  { key: 'thanks', type: 'people',
    ask: () => 'Último paso: ¿a quién del equipo le das las gracias este año? Elige de 1 a 3 personas y cuéntales por qué.',
    react: () => 'Esas gracias van a llegar. Ahora mira lo que encontré en tu hilo.' }
];

/* ---------- Capítulo 3 · Lo que vamos a tejer ---------- */
export const CH3 = [
  { key: 'word2027', type: 'text', big: true, label: 'Tu palabra para 2027', placeholder: 'Una sola palabra',
    ask: (c) => `Gracias por todo lo que contaste, ${c.name}. Ahora miremos hacia adelante. Si 2027 tuviera una sola palabra, ¿cuál sería?`,
    react: (v, c) => `“${v}”. ${g(c.form, 'Tranquila', 'Tranquilo', 'Tranqui')}: tu palabra va a orbitar con las de todo el equipo.` },
  { key: 'leave', type: 'text', label: 'Lo que dejas en 2026', placeholder: 'Un hábito, una situación…',
    ask: () => '¿Qué te gustaría dejar en 2026?', react: () => 'Soltado. Hace lugar para lo que viene.' },
  { key: 'attract', type: 'text', label: 'Lo que quieres atraer', placeholder: 'Algo que quieras que llegue',
    ask: () => '¿Y qué quieres atraer en 2027?', react: () => 'Que así sea.' },
  { key: 'desire', type: 'text', label: 'Un deseo para el equipo', placeholder: 'Para nosotros en 2027',
    ask: () => 'Un deseo para el equipo en 2027:', react: () => 'Lindo deseo.' },
  { key: 'bold', type: 'text', label: 'Lo que deberíamos animarnos a hacer', placeholder: 'Lo más audaz que se te ocurra',
    ask: () => '¿Qué deberíamos animarnos a hacer como equipo?', react: () => pick(['Audaz. Me gusta.', 'Eso va directo al termómetro de audacia.']) },
  { key: 'advice', type: 'textarea', label: 'Tu consejo anónimo', placeholder: 'Para quien lo necesite en 2027…',
    ask: () => 'Por último, escribe un consejo para alguien del equipo en 2027. Va a viajar de forma anónima dentro de una galletita de la fortuna.',
    react: () => 'Tu consejo ya está dentro de una galletita. Alguien lo va a abrir pronto.' }
];

export const SPINNER_MSGS = [
  `Desenredando ${TEAM_SIZE} hilos…`, `Haciendo merge de ${TEAM_SIZE} años sin conflictos…`, 'Buscando la buzzword en el backlog…',
  'Pasando los nodos por code review…', 'Convenciendo a la IA de no ponerse demasiado poética…', 'Ordenando las gracias por orden de llegada…'
];

export const SIGNS = {
  'Exploración': 'Júpiter entra en tu sandbox. En 2027 vas a probar tres herramientas nuevas y te vas a enamorar de una cuarta que nadie pidió.',
  'Conexión': 'Venus favorece tus reuniones de 15 minutos. Atención: alguien va a decir “te presento a quien sabe de esto”… y vas a ser tú.',
  'Arquitectura': 'Saturno ordena tu backlog. Una alineación rarísima de los astros hará que un diagrama tuyo se use de verdad.',
  'Tejido': 'La luna llena ilumina tu chat. Alguien te va a agradecer algo que ya habías olvidado que hiciste.'
};

export const AGENDA = [
  ['1 · Tu 2026', 'lo que viviste'], ['2 · Una pausa', 'jugar y votar'], ['3 · Lo que tejimos', 'el 2026 del equipo'],
  ['4 · Lo que vamos a tejer', '2027'], ['5 · El cierre', 'tapiz y diploma']
];

/* ---------- Preguntas de espectro (en la pausa) ---------- */
export const SPECTRUM = [
  { key: 'sp1', title: 'Reuniones', left: '“Esto pudo ser un mail”', right: '“Hagamos una call rápida”' },
  { key: 'sp2', title: 'Notificaciones', left: 'Inbox cero', right: '2.347 sin leer' },
  { key: 'sp3', title: 'IA', left: 'Le pregunto todo', right: 'Desconfío hasta del autocorrector' },
  { key: 'sp4', title: 'Deploy un viernes', left: 'Tranqui, está testeado', right: 'Ni loco' }
];
