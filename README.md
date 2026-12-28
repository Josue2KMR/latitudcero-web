# Latitud Cero° — tienda web

Tienda online de café de especialidad para **latitudcero.uy**.
Arquitectura: **Shopify headless + Next.js**. Shopify cobra, guarda el stock y crea los pedidos;
este repo es el frontend con la identidad de la marca y el panel de marca (ficha, etiqueta, fincas).

## Arrancar en 2 minutos (sin Shopify)

```bash
nvm use            # Node 20.9 o más nuevo (probado con 22)
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

## Compra en línea desactivada (lo que está publicado hoy)

La web funciona entera con su diseño: inicio, tienda, fichas, novedades, cuentas y panel de socios.
Lo único restringido es **comprar**: en la ficha de cada café, en lugar de "Agregar al carrito" aparece
un aviso y el botón "Pedir por WhatsApp" (o por email), con la presentación, la molienda y la cantidad
elegidas ya escritas en el mensaje. El carrito explica cómo pedir y `/checkout` no existe.
Las Server Actions de carrito y checkout se niegan aunque las llamen directo.
Es el modo por defecto: si `TIENDA_EN_LINEA` falta o no vale exactamente `true`, no se puede comprar.

Variables (en Vercel: Project Settings → Environment Variables, y después **Redeploy**):

| Variable | Ejemplo | Para qué |
| --- | --- | --- |
| `CONTACTO_TELEFONO` | `099 123 456` | Número que se muestra; activa los botones de WhatsApp y llamada |
| `CONTACTO_WHATSAPP` | `59899123456` | Opcional: número internacional si no es un celular uruguayo |
| `CONTACTO_EMAIL` | `hola@latitudcero.uy` | Email de pedidos (este es el valor por defecto) |
| `SESSION_SECRET` | 64 caracteres al azar | Obligatoria para ingresar (cuentas y panel) |
| `SOCIOS` | ver abajo | Quiénes entran al panel |
| `TIENDA_EN_LINEA` | `true` | Solo cuando el pago en línea esté listo |

## Compra en línea (cuando esté Mercado Pago)

Con `TIENDA_EN_LINEA=true` vuelven "Agregar al carrito", el carrito y el checkout.
En desarrollo, `COMMERCE_PROVIDER=mock` simula todo con datos en memoria (vuelven a cero al reiniciar).
En producción el proveedor mock **no** acepta checkouts: hace falta un proveedor de pago real.

## Panel de socios

Se entra por el ícono de cuenta → Ingresar, y después `/panel`. No hay cuentas ni contraseñas en el código.
Los socios se configuran con la variable `SOCIOS`:

```bash
npm run clave -- admin socio@latitudcero.uy "una-contraseña-de-12-o-más"
```

El comando imprime una línea `rol:email:sal:hash`; esa línea (varias, separadas por coma) va en `SOCIOS`.
La contraseña no queda guardada en ningún lado. Sin `SESSION_SECRET` (32+ caracteres) nadie puede ingresar,
pero el resto de la web funciona.

**Importante:** con `COMMERCE_PROVIDER=mock`, lo que se edita en el panel y las cuentas de clientes viven
en la memoria del servidor. En Vercel se pierden con cada deploy o cuando el servidor se reinicia.
Para que los cambios queden guardados hay que conectar Shopify (o una base de datos).

## Conectar Shopify

Paso a paso en [docs/shopify-setup.md](docs/shopify-setup.md): tienda de desarrollo gratis, canal Headless,
tokens, `npm run shopify:setup` para crear los metafields y las moliendas, y pagos de prueba.
Después cambiás `COMMERCE_PROVIDER=shopify` en `.env.local`.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` / `npm start` | Build de producción y servidor |
| `npm test` | Tests de reglas de negocio (Vitest) |
| `npm run typecheck` | Chequeo de tipos de TypeScript |
| `npm run shopify:setup` | Crea metafields `latitud.*` y moliendas en tu tienda Shopify |
| `npm run clave` | Genera la entrada de un socio para `SOCIOS` |

## Cómo está organizado

```
src/
  domain/            Reglas del negocio, puras y testeadas. No conocen Shopify ni React.
    inventario.ts    Regla de la última unidad (reserva atómica, vence a los 30 min)
    pedido.ts        Estados de la comanda, envío vs retiro, código de retiro
    carrito.ts       Cambiar molienda (y unir líneas iguales)
    cafe.ts          SCA, tueste, peso neto en g y oz
    mapa.ts          Proyección del mapa de Ecuador (lat/lng <-> punto en pantalla)
  lib/commerce/      Contrato CommerceProvider + dos implementaciones
    mock/            En memoria, para desarrollar sin tienda
    shopify/         Storefront API (catálogo, carrito) y Admin API (metafields del panel)
  lib/auth/          Sesión con cookie firmada (fase 1)
  app/               Rutas de Next.js (App Router) y Server Actions (acciones.ts)
  components/        Componentes de UI (Etiqueta, MapaOrigen, Comanda, EditorFicha…)
  styles/tokens.css  Design tokens: colores, tipografías, espaciado
docs/                Decisiones (ADR), reglas de negocio, setup de Shopify, roadmap
scripts/             Configuración de Shopify por API
tests/               Tests de dominio
```

**Por qué así:** las páginas solo hablan con `comercio()`. Hoy detrás está el mock o Shopify;
si mañana hiciera falta otro proveedor, se agrega una implementación y no se toca ninguna página.
Las reglas que más importan (stock, estados del pedido) viven en `domain/` y tienen tests.

## Decisiones

- [ADR 0001 · Shopify headless](docs/adr/0001-shopify-headless.md)
- [ADR 0002 · Next.js, sin Docker por ahora](docs/adr/0002-nextjs-sin-docker.md)
- [Reglas de negocio](docs/reglas-de-negocio.md) · [Roadmap](docs/roadmap.md)

## Seguridad

- Ningún token llega al navegador: Shopify se llama solo desde el servidor (`server-only`).
- `.env.local` nunca se sube (está en `.gitignore`). En Vercel, las variables van en Project Settings.
- El navegador no manda precios ni stock: manda ids; el servidor y Shopify deciden.
- Sin cuentas de prueba ni contraseñas en el código: los socios van en `SOCIOS` con hash scrypt.
- Encabezados en todas las respuestas: CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Redirecciones solo a rutas internas (`rutaSegura`), para evitar redirecciones abiertas.
- `robots.txt` excluye cuenta, carrito, checkout y panel.
- `npm audit`: 0 vulnerabilidades al 28/12/2026 (Next 16.5.3, React 19.2.9).
- Auditoría completa en [docs/auditoria-seguridad.md](docs/auditoria-seguridad.md).
