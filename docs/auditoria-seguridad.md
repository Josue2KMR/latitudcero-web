# Auditoría de seguridad · 28/12/2026

Revisión antes de publicar la web con la compra en línea desactivada (pedidos presenciales).
Actualización: se mantiene el diseño original; solo se restringe comprar. Tienda, novedades, cuentas y panel siguen abiertos.

## Hallazgos y estado

| # | Severidad | Hallazgo | Estado |
| --- | --- | --- | --- |
| 1 | **Crítica** | Tres cuentas de prueba con contraseña fija en el código (`sesion.ts`), en el README y **visibles en la pantalla de ingreso** publicada. Cualquiera podía entrar como administrador al panel y cambiar fichas o pedidos. | Corregido: no hay cuentas ni contraseñas en el código. Los socios se configuran con `SOCIOS` (hash scrypt). |
| 2 | **Crítica** | Vite 8.3.0–8.3.6 (dependencia de los tests): ejecución remota de código en el servidor de desarrollo (GHSA-p4f5-76q4-ffq7). | Corregido: `npm audit fix`. |
| 3 | Alta | Checkout con pago simulado (proveedor mock) accesible en producción: se podían crear pedidos "pagados" sin pagar, y elegir el resultado del pago desde el formulario. | Corregido: sin compra en línea no hay checkout; en producción el mock rechaza el checkout y el resultado simulado solo existe en desarrollo. |
| 4 | Alta | Las Server Actions (carrito, registro, ingreso, checkout, ficha, pedidos) se pueden invocar con un POST directo, sin pasar por la página. | Corregido: las acciones de carrito y checkout revisan el modo y se niegan. Probado con POST directo. |
| 5 | Media | Next.js 16.4.3 con 7 avisos (fuga de caché, bypass de SVG en el optimizador de imágenes, exposición de cookie HttpOnly en Edge, entre otros). | Corregido: Next.js 16.5.3. |
| 6 | Media | Redirección abierta: `/ingresar?siguiente=/\sitio-malo.com` y `//sitio-malo.com` llevaban fuera del sitio después de ingresar. | Corregido: `rutaSegura()` acepta solo rutas internas. Con test. |
| 7 | Media | Sin encabezados de seguridad (CSP, HSTS, anti-clickjacking). | Corregido en `next.config.ts`. |
| 8 | Baja | Ingreso revelaba por el tiempo de respuesta qué emails tenían cuenta. | Corregido: se hashea siempre. Contraseña limitada a 200 caracteres (evita abuso de CPU con scrypt). |
| 9 | Baja | `semver` con ReDoS (dependencia de desarrollo). | Corregido: `npm audit fix`. |
| 10 | Baja | Sin `robots.txt`: los buscadores podían indexar cuenta, carrito o panel. | Corregido. |
| 11 | Media | Sin `SESSION_SECRET` en producción, cualquier visitante con una cookie de sesión vieja hacía fallar todas las páginas. | Corregido: sin secreto no hay sesiones, pero la web funciona. |

## Cómo se verificó

- `npm audit`: 0 vulnerabilidades.
- `npm run typecheck`, `npm test` (21 tests, 6 nuevos de modo, contacto y redirecciones) y `npm run build` en los dos modos.
- Servidor de producción local:
  - `/`, `/tienda`, `/cafe/ecuador`, `/novedades`, `/carrito`, `/ingresar`, `/registro` → 200, con el mismo diseño que antes (comparado en capturas).
  - `/checkout` → 307 a `/carrito`, que explica cómo pedir.
  - `/cuenta` y `/panel` → piden ingresar. Un socio configurado en `SOCIOS` entra al panel.
  - POST directo a la Server Action `agregarAlCarrito` → "La compra en la web todavía no está habilitada".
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

- El puntaje **SCA 86**, el perfil de taza, los precios ($ 690 y $ 2.490) y el stock del café Ecuador son
  **valores de ejemplo** (`src/lib/commerce/mock/datos.ts`) y se muestran públicamente. Corregirlos con los reales.
- Con el proveedor mock, lo que se edita en el panel y las cuentas de clientes se pierden con cada deploy
  o reinicio del servidor en Vercel. Para guardar de verdad hay que conectar Shopify o una base de datos.
- El historial de git todavía contiene las contraseñas viejas, pero ya no abren nada: esas cuentas no existen.
