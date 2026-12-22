# Miembros, panel de admin, mesa redonda y chat

Aprobado el 2026-12-22.

## Decisiones
- La mesa tiene **diez sillas**, contando la del admin. No hay más.
- **Solo el admin asigna sillas.** No hay solicitudes ni registro abierto.
- El admin entra al panel con un **código especial**. Cada miembro entra con una **clave personal** que el admin genera y que se muestra una sola vez.
- La clave personal sustituye al código numérico de la pantalla de entrada.
- Los mensajes del chat se guardan **30 días**.
- No se guardan correos ni otros datos personales: solo el nombre que escribe el admin.

## Seguridad
- Toda comprobación ocurre en el servidor. En Redis se guardan solo huellas SHA-256 de claves y sesiones.
- El código de admin vive como huella en la variable de entorno `ADMIN_CODE_HASH`. Sin ella, el panel está cerrado.
- Sesiones en cookies `HttpOnly; Secure; SameSite=Strict`. Miembro: 30 días. Admin: 30 minutos sin uso.
- Cada petición vuelve a leer la silla: suspender, vaciar o cambiar la clave corta el acceso al instante.
- Ocho intentos fallidos por IP bloquean la entrada durante 15 minutos.

## Datos (Redis)
| Clave | Contenido |
|---|---|
| `mesa:sillas` (hash 1–10) | id, nombre, huella de la clave, estado, fecha |
| `mesa:visto` (hash por id) | última visita |
| `mesa:salidas` (hash por id) | quién dejó la mesa; caduca a los 30 días |
| `mesa:sesion:<huella>` | id del miembro y huella de su clave |
| `mesa:admin:<huella>` | sesión del panel |
| `partida:m:<id>` | progreso; no depende de la clave, así que cambiarla no lo borra |

## Interfaz
- `/api/mesa`: `GET` quién soy y quién está en la mesa; `POST {key}` entrar; `DELETE` salir.
- `/api/admin`: `GET` sillas y salidas; `POST {action}` con `login`, `logout`, `assign`, `rename`, `move`, `vacate`, `newKey`, `suspend`, `resume`.
- `/api/partida`: acepta la sesión del miembro. El código `GT-` sigue funcionando hasta que cada uno pase su progreso.

## Fases
1. Servidor de miembros, pantalla de entrada y panel de admin.
2. Contenido servido solo a miembros y repositorio privado. Hasta entonces los libros siguen siendo públicos.
3. Mesa en vivo y chat (servicio en tiempo real por confirmar), con silenciar y borrar mensajes.
4. Partidas entre miembros.
