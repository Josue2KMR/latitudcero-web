/**
 * Compra en línea.
 *  - Desactivada (por defecto): la web funciona entera (tienda, fichas, novedades, cuentas y panel)
 *    pero no se puede comprar: en lugar de "Agregar al carrito" aparece cómo pedir en persona
 *    por WhatsApp, teléfono o email, y el checkout no existe.
 *  - Activada (TIENDA_EN_LINEA=true): carrito y checkout. Se activa cuando esté el medio de pago (Mercado Pago).
 * Es seguro por defecto: si la variable falta o tiene cualquier otro valor, la compra queda desactivada.
 */
export function compraEnLinea(): boolean {
  return process.env.TIENDA_EN_LINEA === "true";
}

/** Rutas que solo existen con la compra en línea. Si no, redirigen a /carrito, que explica cómo pedir. */
export const RUTAS_SOLO_EN_LINEA = ["/checkout"];

export function esRutaSoloEnLinea(ruta: string): boolean {
  return RUTAS_SOLO_EN_LINEA.some((r) => ruta === r || ruta.startsWith(`${r}/`));
}

export interface Contacto {
  /** Número para mostrar, por ejemplo "099 123 456". Vacío si todavía no está configurado. */
  telefono: string;
  /** Enlace a WhatsApp (wa.me), o null si no hay número. */
  whatsapp: string | null;
  /** Enlace tel:, o null si no hay número. */
  llamar: string | null;
  email: string;
}

/**
 * Datos de contacto para pedidos, desde variables de entorno (se cambian en Vercel sin tocar código):
 *  - CONTACTO_TELEFONO: el número tal como se muestra, por ejemplo "099 123 456".
 *  - CONTACTO_WHATSAPP: el número en formato internacional, solo dígitos, por ejemplo "59899123456".
 *    Si falta, se arma desde CONTACTO_TELEFONO asumiendo un celular uruguayo.
 *  - CONTACTO_EMAIL: por defecto hola@latitudcero.uy.
 */
export function contacto(): Contacto {
  const telefono = (process.env.CONTACTO_TELEFONO ?? "").trim();
  const digitosTel = telefono.replace(/\D/g, "");
  let wa = (process.env.CONTACTO_WHATSAPP ?? "").replace(/\D/g, "");
  if (!wa && digitosTel) wa = digitosTel.startsWith("598") ? digitosTel : `598${digitosTel.replace(/^0/, "")}`;
  const valido = wa.length >= 10 && wa.length <= 15;
  const email = (process.env.CONTACTO_EMAIL ?? "").trim() || "hola@latitudcero.uy";
  return {
    telefono: valido ? telefono || `+${wa}` : "",
    whatsapp: valido ? `https://wa.me/${wa}` : null,
    llamar: valido ? `tel:+${wa}` : null,
    email: /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email) ? email : "hola@latitudcero.uy",
  };
}

/** Enlace de WhatsApp con un mensaje ya escrito. */
export function enlaceWhatsapp(c: Contacto, mensaje: string): string | null {
  return c.whatsapp ? `${c.whatsapp}?text=${encodeURIComponent(mensaje)}` : null;
}

/** Solo rutas internas: evita redirecciones abiertas como //sitio.com o /\sitio.com. */
export function rutaSegura(r: string | undefined | null, porDefecto = "/"): string {
  if (!r || !r.startsWith("/") || r.startsWith("//") || r.startsWith("/\\") || /[\r\n\t]/.test(r)) return porDefecto;
  return r;
}
