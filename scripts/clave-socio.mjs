// Genera la entrada de un socio para la variable SOCIOS, sin guardar la contraseña en ningún lado.
// Uso: npm run clave -- admin socio@latitudcero.uy "una-contraseña-larga"
import { randomBytes, scryptSync } from "node:crypto";

const [rol, email, clave] = process.argv.slice(2);
if (!["admin", "operador"].includes(rol) || !email?.includes("@") || !clave || clave.length < 12) {
  console.error('Uso: npm run clave -- <admin|operador> <email> "<contraseña de 12 o más caracteres>"');
  process.exit(1);
}
const sal = randomBytes(16).toString("hex");
const hash = scryptSync(clave, sal, 32).toString("hex");
console.log(`${rol}:${email.toLowerCase()}:${sal}:${hash}`);
