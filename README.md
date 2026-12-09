# Nuestra trama 2026 · Knowledge Management

Experiencia de cierre de año para el equipo de Knowledge Management. Cada persona entra con el mismo link, conversa con "la Trama" y las visualizaciones del equipo se actualizan solas a medida que todos responden.

- **Frontend:** sitio estático (HTML, CSS y JavaScript, sin instalar nada) publicado en GitHub Pages.
- **Backend:** una Google Apps Script vinculada a una Google Sheet en Drive.
- **IA:** opcional. Si no configuras una clave, la app funciona igual con textos de respaldo.

## Probarla ya, sin configurar nada

Abre `index.html` con un servidor local o publícala en GitHub Pages y entra con `?demo=1` al final de la URL. Con `?demo=1` la app arranca en **modo demo**: el equipo simulado va llegando, para ensayar sin tocar la Sheet real.

Para ver otra paleta sin tocar el código: `?demo=1&paleta=E` (I Día y noche, E, F, G, H, o las anteriores A–D). Para empezar de cero en un navegador: `?reset=1`.

## Puesta en marcha (unos 20 minutos)

### 1. La Google Sheet y la Apps Script
1. En Google Drive, crea una **Google Sheet** nueva y ponle un nombre, por ejemplo "Trama 2026 · respuestas".
2. En la Sheet: **Extensiones → Apps Script**.
3. Borra lo que haya en `Code.gs` y pega el contenido de `apps-script/Code.gs` de este repositorio.
4. En el menú de funciones, elige **setup** y presiona **Ejecutar**. Acepta los permisos. Se crean las pestañas `people`, `game`, `fortunes` y `ai`.

### 2. La IA (opcional)
En Apps Script: **Configuración del proyecto (ícono de engranaje) → Propiedades del script → Agregar propiedad**:

| Propiedad | Valor |
|---|---|
| `AI_PROVIDER` | `anthropic`, `proxy` (tu Worker de Cloudflare), `openai` o `none` |
| `AI_API_KEY` | la clave de la API (nunca la pongas en el código ni en GitHub) |
| `AI_MODEL` | el modelo, por ejemplo `claude-sonnet-5-5` |
| `AI_ENDPOINT` | la URL de tu Worker (con `proxy`) o de un proveedor compatible con OpenAI |
| `AI_PROXY_TOKEN` | opcional: el token que exige tu Worker, si lo tiene |

Antes de activar la IA, confirma qué proveedor está aprobado por la organización. Las respuestas del equipo se envían a ese proveedor para agruparlas en temas y escribir los textos personales.

### 3. Publicar la Apps Script
1. **Implementar → Nueva implementación → Tipo: Aplicación web**.
2. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**.
3. Copia la URL que termina en `/exec`.

> Si tu organización no permite "Cualquier persona", elige "Cualquier persona con cuenta de Google" o la opción de tu dominio. En ese caso cada participante tiene que haber iniciado sesión en el navegador.

### 4. Conectar el sitio
1. Abre `js/config.js` y pega la URL en `API_URL`.
2. Elige la paleta en `PALETTE` (`'I'` predeterminada; también `'E'`, `'F'`, `'G'`, `'H'`, `'A'`–`'D'`).
3. `TEAM_SIZE` está en 37. La lista del equipo está en `content.js` (`TEAM`).

### 5. Publicar en GitHub Pages
1. Sube el repositorio a GitHub (rama `main`).
2. En GitHub: **Settings → Pages → Source: GitHub Actions**.
3. Cada vez que hagas push a `main`, el sitio se publica solo. La URL aparece en la pestaña **Actions**.

### 6. Ensayar con todo el equipo
Con una **Sheet de prueba** (no la del evento):
```
node tools/simulate.mjs https://script.google.com/macros/s/XXXX/exec 37
```
Después, en Apps Script, ejecuta **vaciarTodo** para limpiar.

## El día del evento
- Comparte el link en el chat de Teams justo después del video del CEO.
- Cada persona avanza a su ritmo. Quien facilita usa la misma app y comparte su pantalla para comentar las visualizaciones en grupo.
- Las vistas colectivas se actualizan solas cada 10 segundos.
- Si alguien recarga la página, retoma donde estaba (se guarda en su navegador).

## Después del evento
En Apps Script, ejecuta **vaciarTodo** para borrar todas las respuestas. Si quieres, borra también la Sheet.

## Estructura (versión plana, todos los archivos en la raíz)
```
index.html     Página principal
styles.css     Estilos y las paletas
config.js      URL de la API, paleta y tamaño del equipo (37)
content.js     Preguntas, roles, lista del equipo y textos de la Trama
main.js        Orden de la experiencia y conversación
views.js       Vistas colectivas (espectros, puntos, matriz, carruseles, manifiesto, tapiz)
personal.js    Tu hilo, oráculo, galletita y diploma
viz.js         Visualizaciones en red (D3)
demo.js        Modo demo con el equipo simulado
state.js, ui.js, api.js, archetype.js   Utilidades
```
El código del backend (Code.gs) vive en Apps Script, no en este repositorio.

## Privacidad
- El repositorio contiene solo código. Las respuestas viven en la Sheet, con el acceso que le des.
- A las demás personas solo les llegan datos agregados: nombre, rol, aporte al conocimiento, canción, buzzword, palabra 2027 y con quién se agradecieron (no el texto).
- Los consejos de las galletitas son anónimos y nadie recibe el suyo.
