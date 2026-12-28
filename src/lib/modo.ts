/**
 * Modo de la tienda.
 *  - Vitrina (por defecto): la web presenta la marca y los cafés, sin carrito, cuentas ni pagos.
 *    Los pedidos se coordinan en persona por WhatsApp, teléfono o email.
 *  - En línea (TIENDA_EN_LINEA=true): carrito, cuentas, checkout y panel. Se activa cuando
 *    esté conectado el medio de pago (Mercado Pago).
 * Es seguro por defecto: si la variable falta o tiene cualquier otro valor, la tienda queda en vitrina.
 */
export function tiendaEnLinea(): boolean {
  return process.env.TIENDA_EN_LINEA === "true";
}

/** Rutas que solo existen con la tienda en línea. En vitrina redirigen a /tienda. */
export const RUTAS_SOLO_EN_LINEA = ["/carrito", "/checkout", "/ingresar", "/registro", "/cuenta", "/panel", "/pedido"];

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
