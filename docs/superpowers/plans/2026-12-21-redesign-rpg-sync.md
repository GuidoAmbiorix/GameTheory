# Rediseño consola + lector de libro + RPG + partida sincronizada — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Llevar la app al estilo consola «C», con lector de libro paginado, progresión RPG y partida sincronizada en Upstash Redis.

**Architecture:** Los tokens CSS existentes se redefinen para que el estilo C llegue a todas las vistas sin reescribirlas; luego se reestilizan los componentes compartidos. El lector es un componente nuevo que divide el capítulo en bloques, los mide y los reparte en páginas con una función pura. El RPG y la sincronización se construyen sobre nuevas tablas de usuario en Dexie (versión 2) y funciones puras con tests; la sincronización usa una función serverless de Vercel con `@upstash/redis`.

**Tech Stack:** Vue 3, TypeScript, Pinia, Dexie 4, Tailwind 3, Vitest, Vercel Functions, @upstash/redis.

## Global Constraints

- Repositorio público: ningún secreto en el código; Upstash solo vía `KV_REST_API_URL` y `KV_REST_API_TOKEN` (ya creadas en Vercel, Production y Preview).
- La app debe funcionar sin internet; Dexie es la copia de trabajo.
- Sin exámenes ni quizzes. Un solo usuario. Sin cuentas.
- Sin scroll horizontal a 360, 768 y 1440 px.
- Mensajes de commit en inglés normal con el trailer `Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>`; push a `main` tras cada entrega (Vercel despliega solo).
- Verificación antes de cada push: `npx tsx tools/validate.ts`, `npx vitest run`, `npx vue-tsc --noEmit`, `npx vite build`.
- `prefers-reduced-motion`: desactiva animaciones de hoja y escaneo.

---

## Entrega 1 · Estilo C y app adaptable

### Task 1: Tokens, tipografías y fin del modo claro

**Files:** Modify `src/assets/main.css`, `tailwind.config.js`, `index.html`, `src/stores/layout.ts`.

- [ ] Redefinir los tokens de `:root` (RGB) con la paleta C y borrar el bloque `.dark`:
  `--gt-bg: 10 15 13; --gt-surface: 17 26 22; --gt-ink: 231 245 233; --gt-muted: 150 160 155; --gt-line: 39 53 46; --gt-red: 248 113 113; --gt-teal: 163 230 53; --gt-gold: 251 191 36; --gt-violet: 167 139 250;` y sus `-soft` como tintes oscuros (`--gt-red-soft: 42 22 22; --gt-teal-soft: 26 38 16; --gt-gold-soft: 40 32 12; --gt-violet-soft: 30 26 48;`), `color-scheme: dark`.
- [ ] Fondo de `body`: color `rgb(var(--gt-bg))` más trama `radial-gradient(rgba(163,230,53,.08) 1px, transparent 1px)` de 18 px.
- [ ] Tailwind: `fontFamily.display` y `body` = Space Grotesk; `mono` = JetBrains Mono; nuevo `book` = Literata. `index.html`: cargar esas fuentes de Google Fonts y `theme-color` `#0a0f0d`.
- [ ] Componentes base: `.card` borde 1 px `line` y radio 14 px; `.btn-primary` fondo lima y texto `bg`; `.btn-ghost` borde `line`, hover borde lima; `.eyebrow` mono verde lima; `.field` fondo `surface`.
- [ ] `layout.ts`: quitar `useDark`/`toggleDark`; dejar `sidebarOpen`.
- [ ] Verificar `vue-tsc` (quitar usos de `isDark`/`toggleDark`).

### Task 2: Layout con barra lateral y pestañas inferiores

**Files:** Rewrite `src/modules/shared/layouts/DefaultLayout.vue`.

- [ ] Escritorio (≥1024 px): barra lateral fija de 240 px con logo (caballo SVG + «Game Theory» con «Theory» en lima), estado «● JUGADOR 1 · CONECTADO» en mono, navegación, botón Bloquear.
- [ ] Móvil: cabecera con búsqueda; barra de pestañas fija abajo con 5 accesos (Inicio, Ruta, Biblioteca, Personaje, Más) respetando `safe-area-inset-bottom`; «Más» abre una hoja con Conceptos, Ejercicios, Notas, Partida, Bloquear.
- [ ] `main` con `pb` suficiente para no quedar tapado por la barra inferior.
- [ ] El acceso a Personaje y Partida apunta a rutas que se crean en Tasks 9 y 12 (hasta entonces, redirigen a `/`).

### Task 3: Pantalla de clave C

**Files:** Rewrite `src/modules/shared/components/LockScreen.vue`.

- [ ] Portar la maqueta C (matriz 4×3 con etiquetas J1–J4 y A–C, pagos «3,3…», tecla «nash» de entrada, campo con cursor, estado `n/6` · «EQUILIBRIO ✓» · «SIN EQUILIBRIO», línea de escaneo) usando `useLockStore().tryUnlock`. Teclado físico, pegado y Enter siguen funcionando (input oculto con `inputmode="none"`). Máximo 12 dígitos.
- [ ] Ancho máximo 420 px centrado; en escritorio la tarjeta queda centrada sobre el fondo de trama.

### Task 4: Componentes compartidos y vistas

**Files:** Modify `PageHeader.vue`, `ProgressBar.vue`, `BookTile.vue`, `IdeaCard.vue`, `DiagramView.vue`, vistas de `curriculum`, `library`, `concepts`, `search`, `notes`, `exercises`.

- [ ] `BookTile`: «cartucho» con franja superior del color del nivel, número de nivel en mono, título, autor y barra de progreso.
- [ ] `ProgressBar`: barra fina lima con porcentaje en mono.
- [ ] `PageHeader`: eyebrow mono `// sección`, título Space Grotesk.
- [ ] Reemplazar clases incompatibles (`bg-ink text-bg` en bloques destacados → `bg-surface border border-teal/40`), revisar contraste.
- [ ] Comprobar 360/768/1440 px en cada vista; corregir desbordes.
- [ ] Verificación completa, commit «Restyle the app with the console theme» y push.

---

## Entrega 2 · Lector de libro

### Task 5: Paginador (función pura + tests)

**Files:** Create `src/modules/reader/paginate.ts`, `tests/paginate.spec.ts`.

- [ ] Test: bloques `[100,200,300]` con página de 400 → `[[0,1],[2]]`; un bloque más alto que la página queda solo en su página; `keepWithNext` (títulos) no queda al final de una página; lista vacía → `[]`.
- [ ] Implementar:

```ts
export interface Measured { height: number; keepWithNext?: boolean }
/** Reparte bloques medidos en páginas de altura fija. Devuelve los índices de bloque por página. */
export function paginate(blocks: Measured[], pageHeight: number): number[][] {
  const pages: number[][] = []
  let cur: number[] = []
  let used = 0
  blocks.forEach((b, i) => {
    if (cur.length && used + b.height > pageHeight) {
      const last = cur[cur.length - 1]
      if (blocks[last].keepWithNext && cur.length > 1) { cur.pop(); pages.push(cur); cur = [last]; used = blocks[last].height }
      else { pages.push(cur); cur = []; used = 0 }
    }
    cur.push(i); used += b.height
  })
  if (cur.length) pages.push(cur)
  return pages
}
```

- [ ] `npx vitest run tests/paginate.spec.ts` pasa.

### Task 6: Componente BookReader

**Files:** Create `src/modules/reader/BookReader.vue`, `src/modules/reader/blocks.ts`; Modify `src/db/database.ts` (versión 2: tabla `readingPos: '[bookSlug+chapter]'` con `{bookSlug, chapter, page, pageCount, updatedAt}`).

- [ ] `blocks.ts`: `chapterBlocks(chapter)` devuelve una lista de bloques tipados (`title`, `lede`, `central`, `simple`, `rule`, `ideaTitle` con `keepWithNext`, `ideaText`, `diagram`, `lesson`, `mission`, `case`, `leader`, `moral`, `terms`).
- [ ] `BookReader.vue`: contenedor de medición invisible con el mismo ancho de página; mide con `ResizeObserver`; usa `paginate`; muestra una página (<1024 px) o dos (≥1024 px) sobre papel crema (`#f6efe2`, sombra de lomo, tipografía Literata, cabecera con título de capítulo, número de página al pie).
- [ ] Navegación: flechas del teclado, deslizar (pointer events, umbral 50 px), clic en el 25 % lateral, botones ◀ ▶; animación de hoja con `rotateY` (desactivada con reduced-motion).
- [ ] Barra inferior: progreso `página/total` y porcentaje; tamaño de letra A− / A+ (3 pasos, en `localStorage`).
- [ ] Guardar la página en `readingPos` al cambiar; al montar, restaurar la página guardada (limitada al nuevo total).
- [ ] Emitir `page-change(page, total)` y `finished` al llegar a la última página.

### Task 7: ChapterView usa el lector

**Files:** Modify `src/modules/library/views/ChapterView.vue`.

- [ ] La vista muestra el `BookReader` dentro de la consola (migas de pan arriba, marcador, notas y ejercicios debajo del libro en un panel plegable).
- [ ] Al llegar a la última página, marcar el capítulo como leído; botones a capítulo anterior y siguiente.
- [ ] Verificación completa, commit «Add the paginated book reader» y push.

---

## Entrega 3 · Personaje RPG

### Task 8: Tablas de usuario y reglas de experiencia

**Files:** Modify `src/db/database.ts` (versión 3: `missions: 'id,bookSlug'` con `{id, bookSlug, chapter, idea, level, doneAt}`; `pagesRead: '[bookSlug+chapter]'` con `{bookSlug, chapter, maxPage, updatedAt}`; `profile: 'key'`); Create `src/modules/rpg/rules.ts`, `tests/rpg.spec.ts`.

- [ ] Tests: `xpForLevel(1)=100`, `levelFromXp` monótono; XP total = 5·páginas + 50·capítulos + 500·libros + 120·misiones; estrellas por rama (1: mitad de libros, 2: todos, 3: todos y ≥5 misiones).
- [ ] Implementar:

```ts
export const XP = { page: 5, chapter: 50, book: 500, mission: 120 }
export const xpForLevel = (n: number) => Math.round(100 * Math.pow(n, 1.5))
export function levelFromXp(xp: number) {
  let level = 1, rest = xp
  while (rest >= xpForLevel(level)) { rest -= xpForLevel(level); level++ }
  return { level, into: rest, need: xpForLevel(level) }
}
export const TITLES = [[1,'Aprendiz'],[5,'Táctico'],[10,'Estratega'],[16,'Negociador'],[23,'Líder técnico'],[31,'Gran estratega']] as const
export const titleFor = (level: number) => [...TITLES].reverse().find(([l]) => level >= l)![1]
export interface RpgInput { pages: number; chapters: number; books: number; missions: number }
export const totalXp = (i: RpgInput) => i.pages * XP.page + i.chapters * XP.chapter + i.books * XP.book + i.missions * XP.mission
export function starsFor(booksDone: number, booksTotal: number, missions: number) {
  if (booksTotal === 0) return 0
  if (booksDone >= booksTotal && missions >= 5) return 3
  if (booksDone >= booksTotal) return 2
  return booksDone * 2 >= booksTotal ? 1 : 0
}
```

- [ ] El lector actualiza `pagesRead.maxPage` (Task 6 emite `page-change`).

### Task 9: Store y pantalla de personaje

**Files:** Create `src/modules/rpg/useCharacter.ts`, `src/modules/rpg/views/CharacterView.vue`, `src/modules/rpg/routes.ts`, `src/modules/rpg/LevelToast.vue`; Modify `src/router/index.ts`, `DefaultLayout.vue`.

- [ ] `useCharacter` (liveQuery sobre progress, pagesRead, missions, books, curriculum): devuelve XP, nivel, título, progreso al siguiente nivel, ramas (10 niveles del currículo) con habilidades = `outcomes` y estrellas de la rama, misiones totales, racha (días consecutivos con `readAt`/`doneAt`).
- [ ] `CharacterView` en `/personaje`: tarjeta de jugador (nombre editable en `profile`, nivel, título, barra XP), árbol por rama con estrellas, misiones recientes, racha.
- [ ] `LevelToast`: aviso breve al subir de nivel o ganar estrella (compara con el último valor visto en `profile`).
- [ ] Chip de jugador en el layout (nivel y XP).

### Task 10: Misiones en el lector

**Files:** Modify `src/modules/reader/BookReader.vue`, `src/modules/rpg/rules.ts`.

- [ ] El bloque `mission` muestra «En tu vida» como caja de misión con botón «La apliqué · +120 XP»; marcado guarda en `missions` (id `slug#cap#idea`), desmarcar lo borra.
- [ ] Verificación completa, commit «Add RPG character, XP and missions» y push.

---

## Entrega 4 · Partida sincronizada

### Task 11: Función serverless

**Files:** Create `api/partida.ts`; Modify `package.json` (dependencia `@upstash/redis`), `tsconfig` si hace falta excluir `api`.

- [ ] Implementar con la API web de Vercel Functions:

```ts
import { Redis } from '@upstash/redis'
const redis = new Redis({ url: process.env.KV_REST_API_URL!, token: process.env.KV_REST_API_TOKEN! })
const MAX = 1_000_000
async function keyFor(code: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim().toUpperCase()))
  return 'partida:' + [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
const valid = (c: string | null) => !!c && /^GT-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(c.trim().toUpperCase())
export async function GET(req: Request) {
  const code = req.headers.get('x-partida')
  if (!valid(code)) return new Response('codigo invalido', { status: 400 })
  const doc = await redis.get(await keyFor(code!))
  return Response.json(doc ?? null)
}
export async function PUT(req: Request) {
  const code = req.headers.get('x-partida')
  if (!valid(code)) return new Response('codigo invalido', { status: 400 })
  const text = await req.text()
  if (text.length > MAX) return new Response('demasiado grande', { status: 413 })
  let doc: unknown
  try { doc = JSON.parse(text) } catch { return new Response('json invalido', { status: 400 }) }
  if (!doc || typeof doc !== 'object' || (doc as { version?: unknown }).version !== 1) return new Response('forma invalida', { status: 400 })
  await redis.set(await keyFor(code!), doc)
  return new Response(null, { status: 204 })
}
```

- [ ] El código viaja en cabecera (no en la URL, no queda en registros de acceso).

### Task 12: Documento, mezcla y código de partida

**Files:** Create `src/modules/sync/doc.ts`, `src/modules/sync/merge.ts`, `src/modules/sync/code.ts`, `tests/sync.spec.ts`; Modify `src/db/database.ts` (versión 4: `uid` en notes y bookmarks, tabla `tombstones: 'key'`).

- [ ] Tests de `merge(local, remote)`: gana `updatedAt` mayor por clave; una marca de borrado más nueva que el registro lo elimina; registros solo en un lado se conservan; resultado estable con entradas permutadas.
- [ ] `doc.ts`: `exportDoc(db)` → `{version:1, updatedAt, progress, pagesRead, readingPos, missions, notes, bookmarks, tombstones, profile}` (cada registro con `updatedAt`); `importDoc(db, doc)` reemplaza tablas de usuario en una transacción.
- [ ] `code.ts`: `newCode()` con `crypto.getRandomValues` en alfabeto sin ambigüedades → `GT-XXXX-XXXX-XXXX`; guardado en `localStorage` (`gt-partida`).
- [ ] Borrar una nota o marcador agrega una marca en `tombstones`.

### Task 13: Sincronización automática y pantalla de partida

**Files:** Create `src/modules/sync/useSync.ts`, `src/modules/sync/views/SaveView.vue`, `src/modules/sync/routes.ts`; Modify `src/stores/boot.ts`, `src/router/index.ts`.

- [ ] Al arrancar (si hay código): `GET /api/partida` → `merge` → `importDoc` → `PUT` del resultado. Después de cambios en tablas de usuario (hooks de Dexie), subir con 4 s de espera; reintentar al volver `online`.
- [ ] `SaveView` en `/partida`: crear partida (muestra el código y botón copiar), continuar partida (pegar código), estado «Sincronizado hace X», exportar e importar archivo JSON.
- [ ] Sin red o sin código: la app funciona igual y la vista lo indica.
- [ ] Verificación completa, prueba manual en la URL de Vercel (crear partida, abrir en otra ventana privada con el código, comprobar progreso), commit «Sync the save game through Upstash Redis» y push.
