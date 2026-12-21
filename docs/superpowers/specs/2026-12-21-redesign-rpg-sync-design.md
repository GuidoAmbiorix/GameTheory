# Rediseño: estilo consola, lector de libro, personaje RPG y partida sincronizada

Fecha: 2026-12-21 · Estado: aprobado en conversación, pendiente de revisión escrita

## Objetivo

Convertir la app Game Theory en una experiencia tipo juego:

1. Toda la app con el estilo visual «C · Matriz de pagos» (consola oscura, acento verde lima), adaptable a móvil, tablet y escritorio.
2. Lectura inmersiva: cada capítulo se lee como un libro de papel dentro de la consola, pasando páginas.
3. El usuario es un personaje RPG que gana experiencia, sube de nivel y desbloquea habilidades según lo que lee y aplica.
4. El progreso sigue al usuario en cualquier dispositivo mediante un código de partida, guardado en Upstash Redis.

## Restricciones

- Vue 3, Vite, TypeScript, Pinia, Dexie, Tailwind 3, PWA; despliegue en Vercel con push a `main`.
- Un solo usuario. Sin cuentas. Sin exámenes ni quizzes.
- La app debe seguir funcionando sin internet (Dexie es la copia de trabajo).
- Ningún secreto en el repositorio (es público): conexión a Upstash solo por variables de entorno de Vercel.
- El contenido de los libros no cambia de formato (`src/content/books/*.json`).

## Entregas (en este orden, cada una con commit y push)

### Entrega 1 · Sistema visual C y app adaptable

- Tokens nuevos en `src/assets/main.css`: fondo `#0a0f0d` con trama de puntos, superficie `#111a16`, borde `#27352e`, texto `#e7f5e9`, apagado `#71717a`, acento lima `#a3e635`, error `#f87171`. Se mantienen los nombres de clases de Tailwind donde sea posible para no reescribir cada vista.
- Tipografías: Space Grotesk (títulos y texto de interfaz) y JetBrains Mono (detalles, etiquetas, números).
- Se elimina el interruptor de modo claro/oscuro: la consola es siempre oscura.
- Navegación: barra lateral fija en escritorio (≥1024 px); barra de pestañas inferior en móvil.
- Componentes reestilizados: `DefaultLayout`, `PageHeader`, `ProgressBar`, `BookTile` (portada tipo «cartucho» con nivel y progreso), `IdeaCard`, `DiagramView`, vistas de currículo, biblioteca, glosario, búsqueda, notas y ejercicios.
- `LockScreen.vue` pasa a ser la opción C de la maqueta (teclado como matriz de pagos, estado «EQUILIBRIO ✓ / SIN EQUILIBRIO»).
- Criterio de terminado: todas las vistas sin scroll horizontal a 360 px, 768 px y 1440 px.

### Entrega 2 · Lector de libro

- Nueva vista de lectura para `ChapterView`: papel crema con textura suave, tipografía serif de libro (Literata), márgenes, cabecera con título del capítulo y número de página.
- Paginación: el contenido del capítulo (lede, idea central, explicación, reglas, ideas, caso, chequeos de líder, moralejas) se divide en bloques; un paginador mide los bloques en un contenedor oculto con el tamaño de página y los reparte en páginas. Recalcula al cambiar el tamaño de ventana o de letra.
- Doble página en escritorio (≥1024 px), una página en móvil.
- Navegación: deslizar (táctil), flechas del teclado, clic en los bordes; animación de hoja (CSS 3D), desactivada con `prefers-reduced-motion`.
- Cada idea es una sección; su «En tu vida» aparece como caja de misión con botón «La apliqué».
- Diagramas renderizados con estilo de tinta sobre papel.
- Barra inferior con progreso y «12 / 40»; la página exacta se guarda y se restaura.
- Ajuste de tamaño de letra (3 pasos).

### Entrega 3 · Personaje RPG

- Experiencia: +5 por página leída (primera vez), +50 por capítulo terminado, +500 por libro terminado, +120 por misión aplicada.
- Niveles: curva gradual `xpParaNivel(n) = round(100 * n^1.5)`; títulos por tramos (Aprendiz, Táctico, Estratega, Negociador, Líder técnico, Gran estratega).
- Árbol de habilidades: 10 ramas = 10 niveles del currículo; cada `outcome` del nivel es una habilidad (≈40). Estrellas: 1 al leer la mitad de los libros de la rama, 2 al terminarlos todos, 3 al cumplir al menos 5 misiones de la rama.
- Pantalla de personaje: nombre, nivel, título, barra de XP, árbol por rama, misiones cumplidas, racha de días de lectura.
- Notificaciones breves al subir de nivel o desbloquear estrella.
- La lógica de XP, niveles y estrellas es pura (funciones sin dependencias de UI) y se deriva de los registros guardados, no de contadores sueltos, para que la sincronización no la corrompa.

### Entrega 4 · Partida sincronizada (Upstash Redis)

- Base: Upstash Redis creado desde Vercel › Storage (Marketplace). Variables `KV_REST_API_URL` y `KV_REST_API_TOKEN` (o los nombres que inyecte la integración) solo en Vercel.
- Función serverless `api/partida.ts`: `GET` devuelve el documento de partida; `PUT` lo guarda. La clave en Redis es `partida:<sha256(codigo)>`; el código nunca se guarda en claro. Límite de tamaño del documento (p. ej. 1 MB) y validación de forma.
- Código de partida: generado en el navegador (aleatorio criptográfico, formato `GT-XXXX-XXXX-XXXX`), mostrado una vez con opción de copiar; «Continuar partida» en otro dispositivo pide el código.
- Documento: `{ version, updatedAt, progress[], notes[], bookmarks[], missions[], readPages[], profile }`; cada registro lleva `updatedAt`.
- Sincronización: al abrir la app se descarga y se mezcla registro por registro (gana el `updatedAt` más reciente; borrados como marcas); después de cada cambio se sube con espera de unos segundos. Sin internet, se acumula y se sube al volver.
- Copia de seguridad: exportar e importar la partida como archivo JSON.
- Acción del usuario: crear la base en el panel de Vercel (pasos guiados en esa entrega).

## Pruebas

- Unitarias: cálculo de XP, niveles y estrellas; mezcla de partidas (conflictos, borrados, orden); paginador (cortes de página estables).
- Validación de contenido existente (`tools/validate.ts`), `vitest`, `vue-tsc --noEmit`, `vite build`.
- Revisión visual manual en 360/768/1440 px antes de cada push.

## Fuera de alcance

- Varios usuarios, cuentas o autenticación con correo.
- Exámenes, tarjetas de repaso o puntuaciones competitivas.
- Cambios al contenido de los libros.
