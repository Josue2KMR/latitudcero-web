import type { MetadataRoute } from "next";

/** Los buscadores indexan la marca y los cafés; nunca cuentas, carrito ni panel. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/panel", "/cuenta", "/carrito", "/checkout", "/ingresar", "/registro", "/pedido"] },
  };
}
