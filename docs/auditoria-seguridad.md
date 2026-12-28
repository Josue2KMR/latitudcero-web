# Auditoría de seguridad · 28/12/2026

Revisión antes de publicar la web en modo vitrina (presentación de marca, pedidos presenciales).

## Hallazgos y estado

| # | Severidad | Hallazgo | Estado |
| --- | --- | --- | --- |
| 1 | **Crítica** | Tres cuentas de prueba con contraseña fija en el código (`sesion.ts`), en el README y **visibles en la pantalla de ingreso** publicada. Cualquiera podía entrar como administrador al panel y cambiar fichas o pedidos. | Corregido: no hay cuentas ni contraseñas en el código. Los socios se configuran con `SOCIOS` (hash scrypt) y el panel no existe en modo vitrina. |
| 2 | **Crítica** | Vite 8.3.0–8.3.6 (dependencia de los tests): ejecución remota de código en el servidor de desarrollo (GHSA-p4f5-76q4-ffq7). | Corregido: `npm audit fix`. |
| 3 | Alta | Checkout con pago simulado (proveedor mock) accesible en producción: se podían crear pedidos "pagados" sin pagar, y elegir el resultado del pago desde el formulario. | Corregido: en vitrina no hay checkout; en producción el mock rechaza el checkout y el resultado simulado solo existe en desarrollo. |
| 4 | Alta | Las Server Actions (carrito, registro, ingreso, checkout, ficha, pedidos) se pueden invocar con un POST directo, sin pasar por la página. | Corregido: cada acción revisa el modo y se niega en vitrina. Probado con POST directo. |
| 5 | Media | Next.js 16.4.3 con 7 avisos (fuga de caché, bypass de SVG en el optimizador de imágenes, exposición de cookie HttpOnly en Edge, entre otros). | Corregido: Next.js 16.5.3. |
| 6 | Media | Redirección abierta: `/ingresar?siguiente=/\sitio-malo.com` y `//sitio-malo.com` llevaban fuera del sitio después de ingresar. | Corregido: `rutaSegura()` acepta solo rutas internas. Con test. |
| 7 | Media | Sin encabezados de seguridad (CSP, HSTS, anti-clickjacking). | Corregido en `next.config.ts`. |
| 8 | Baja | Ingreso revelaba por el tiempo de respuesta qué emails tenían cuenta. | Corregido: se hashea siempre. Contraseña limitada a 200 caracteres (evita abuso de CPU con scrypt). |
| 9 | Baja | `semver` con ReDoS (dependencia de desarrollo). | Corregido: `npm audit fix`. |
| 10 | Baja | Sin `robots.txt`: los buscadores podían indexar cuenta, carrito o panel. | Corregido. |

## Cómo se verificó

- `npm audit`: 0 vulnerabilidades.
- `npm run typecheck`, `npm test` (21 tests, 6 nuevos de modo, contacto y redirecciones) y `npm run build` en los dos modos.
- Servidor de producción local:
  - `/`, `/tienda`, `/cafe/ecuador`, `/novedades` → 200.
  - `/carrito`, `/checkout`, `/ingresar`, `/registro`, `/cuenta`, `/panel`, `/panel/pedidos`, `/pedido/…` → 307 a `/tienda`.
  - Variantes para saltear el bloqueo (`/Panel`, `/%70anel`, `/./panel`, `/tienda/../panel`, `/panel;x`) → 404 o redirección.
  - POST directo a la Server Action `agregarAlCarrito` → "La tienda web todavía no toma pedidos".
  - Ninguna contraseña de prueba en el HTML servido.
  - Encabezados presentes en todas las respuestas.
  - Sin errores de consola y sin scroll horizontal a 390 px y 1280 px.

## Pendiente antes de activar la compra en línea (`TIENDA_EN_LINEA=true`)

1. Integrar Mercado Pago (Checkout Pro) con su webhook firmado: el pedido se confirma solo cuando Mercado Pago avisa del pago, nunca por lo que diga el navegador.
2. Guardar usuarios, carritos y pedidos en una base persistente (hoy viven en memoria y se pierden con cada deploy).
3. Límite de intentos en ingreso y registro (por IP y por email).
4. `SESSION_SECRET` de 32+ caracteres en Vercel y `SOCIOS` con contraseñas de 12+ caracteres.
5. Revocar sesiones: hoy la cookie vale 30 días y no se puede invalidar una por una.
6. CSP con nonce (sacar `'unsafe-inline'` de `script-src`) cuando entre el script de Mercado Pago.

## Contenido a revisar con el dueño

- El puntaje **SCA 86** del café Ecuador era un valor de ejemplo y se mostraba grande como si fuera real.
  Ahora se muestra "SCA pendiente" hasta que el tostador cargue el puntaje real (`src/lib/commerce/mock/datos.ts`).
  El perfil de taza sigue siendo de ejemplo y lo aclara en pantalla ("Valores de ejemplo").
- Los precios y el stock de ejemplo **no se muestran** en modo vitrina.
- El historial de git todavía contiene las contraseñas viejas, pero ya no abren nada: esas cuentas no existen.
