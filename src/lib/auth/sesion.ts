import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Sesión de la fase 1: cookie firmada con HMAC (HttpOnly, SameSite=Lax, Secure en producción).
 * Usuarios en memoria con contraseña hasheada con scrypt.
 * Fase 2: clientes con la Customer Account API de Shopify y socios con Supabase Auth.
 * El resto de la app usa solo `usuarioActual()` y `exigirRol()`, así el cambio no toca páginas.
 */

export type Rol = "cliente" | "operador" | "admin";
export interface Usuario { email: string; nombre: string; apellido: string; celular: string; rol: Rol }
interface UsuarioGuardado extends Usuario { hash: string; sal: string }

const COOKIE = "lc_sesion";
const g = globalThis as unknown as { __latitudUsuarios?: Map<string, UsuarioGuardado> };

function hashear(clave: string, sal = randomBytes(16).toString("hex")) {
  return { sal, hash: scryptSync(clave, sal, 32).toString("hex") };
}

/**
 * Sin cuentas precargadas: nunca hay usuarios ni contraseñas en el código.
 * Los socios (panel) se configuran con la variable SOCIOS, con entradas separadas por coma:
 *   rol:email:sal:hash   (rol = admin u operador)
 * La sal y el hash se generan con `npm run clave -- "la-contraseña"`. Las cuentas de cliente
 * se crean con el registro (en memoria en la fase 1; en la fase 2, Shopify Customer Accounts).
 */
function usuarios() {
  if (!g.__latitudUsuarios) {
    g.__latitudUsuarios = new Map();
    for (const entrada of (process.env.SOCIOS ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
      const [rol, emailCrudo, sal, hash] = entrada.split(":");
      const email = (emailCrudo ?? "").toLowerCase();
      if ((rol !== "admin" && rol !== "operador") || !email.includes("@") || !/^[0-9a-f]{32}$/.test(sal ?? "") || !/^[0-9a-f]{64}$/.test(hash ?? "")) {
        console.error("SOCIOS: hay una entrada mal formada y se ignoró.");
        continue;
      }
      g.__latitudUsuarios.set(email, { email, nombre: "Socio", apellido: rol === "admin" ? "Administrador" : "Operador", celular: "", rol, sal, hash });
    }
  }
  return g.__latitudUsuarios;
}

/**
 * Sin SESSION_SECRET de 32+ caracteres en producción no hay sesiones: nadie puede ingresar,
 * pero el resto de la web funciona (antes, una cookie vieja tiraba todas las páginas).
 */
function secreto(): string | null {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") return null;
    return "solo-desarrollo-no-usar-en-produccion-0000";
  }
  return s;
}

function firmar(valor: string, clave: string) {
  return createHmac("sha256", clave).update(valor).digest("base64url");
}

export async function usuarioActual(): Promise<Usuario | null> {
  const clave = secreto();
  if (!clave) return null;
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return null;
  const [email64, firma] = c.split(".");
  if (!email64 || !firma) return null;
  const esperado = Buffer.from(firmar(email64, clave));
  const recibido = Buffer.from(firma);
  if (esperado.length !== recibido.length || !timingSafeEqual(esperado, recibido)) return null;
  const u = usuarios().get(Buffer.from(email64, "base64url").toString());
  if (!u) return null;
  const { hash: _h, sal: _s, ...publico } = u;
  return publico;
}

async function abrirSesion(email: string) {
  const clave = secreto();
  if (!clave) throw new Error("El ingreso todavía no está configurado (falta SESSION_SECRET).");
  const email64 = Buffer.from(email).toString("base64url");
  (await cookies()).set(COOKIE, `${email64}.${firmar(email64, clave)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE);
}

const SAL_FALSA = randomBytes(16).toString("hex");

export async function ingresar(email: string, clave: string): Promise<string | null> {
  if (!secreto()) return "El ingreso todavía no está configurado. Avisale al administrador.";
  const u = usuarios().get(email.trim().toLowerCase());
  // Se hashea igual aunque el email no exista, para no revelar por el tiempo de respuesta qué cuentas hay.
  const { hash } = hashear(clave.slice(0, 200), u?.sal ?? SAL_FALSA);
  if (!u || !timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(u.hash, "hex"))) return "Email o contraseña incorrectos.";
  await abrirSesion(u.email);
  return null;
}

export type ErroresRegistro = Partial<Record<"nombre" | "apellido" | "email" | "celular" | "clave" | "clave2" | "terminos", string>>;

export async function registrar(d: { nombre: string; apellido: string; email: string; celular: string; clave: string; clave2: string; terminos: boolean }): Promise<ErroresRegistro | null> {
  if (!secreto()) return { email: "Las cuentas todavía no están habilitadas. Probá más tarde." };
  const e: ErroresRegistro = {};
  const email = d.email.trim().toLowerCase();
  if (!d.nombre.trim()) e.nombre = "Ingresá tu nombre.";
  if (!d.apellido.trim()) e.apellido = "Ingresá tu apellido.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.email = "Ingresá un email válido, por ejemplo nombre@correo.com.";
  else if (usuarios().has(email)) e.email = "Ya hay una cuenta con ese email. Ingresá con ella.";
  if (!/^[0-9 +()-]{8,}$/.test(d.celular)) e.celular = "Ingresá un celular de al menos 8 dígitos.";
  if (d.clave.length < 8 || d.clave.length > 200 || !/\d/.test(d.clave) || !/[a-z]/i.test(d.clave)) e.clave = "Usá entre 8 y 200 caracteres, con letras y números.";
  if (d.clave !== d.clave2) e.clave2 = "Las contraseñas no coinciden.";
  if (!d.terminos) e.terminos = "Aceptá los términos para crear la cuenta.";
  if (Object.keys(e).length) return e;
  usuarios().set(email, { email, nombre: d.nombre.trim(), apellido: d.apellido.trim(), celular: d.celular.trim(), rol: "cliente", ...hashear(d.clave) });
  await abrirSesion(email);
  return null;
}

export function esSocio(u: Usuario | null): boolean {
  return u?.rol === "admin" || u?.rol === "operador";
}
