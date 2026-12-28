import { NextResponse, type NextRequest } from "next/server";
import { esRutaSoloEnLinea, tiendaEnLinea } from "@/lib/modo";

/**
 * En modo vitrina, carrito, cuentas, checkout, pedidos y panel no existen para nadie:
 * cualquier pedido a esas rutas va a /tienda. Las Server Actions además se niegan por su cuenta.
 */
export function proxy(request: NextRequest) {
  if (!tiendaEnLinea() && esRutaSoloEnLinea(request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL("/tienda", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/carrito/:path*", "/checkout/:path*", "/ingresar/:path*", "/registro/:path*", "/cuenta/:path*", "/panel/:path*", "/pedido/:path*"],
};
