import { NextResponse, type NextRequest } from "next/server";
import { esRutaSoloEnLinea, compraEnLinea } from "@/lib/modo";

/**
 * Sin compra en línea, el checkout no existe para nadie: va a /carrito, que explica cómo pedir.
 * Las Server Actions de carrito y checkout además se niegan por su cuenta.
 */
export function proxy(request: NextRequest) {
  if (!compraEnLinea() && esRutaSoloEnLinea(request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL("/carrito", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/checkout/:path*"],
};
