import { afterEach, describe, expect, it, vi } from "vitest";
import { contacto, enlaceWhatsapp, esRutaSoloEnLinea, rutaSegura, tiendaEnLinea } from "@/lib/modo";

afterEach(() => vi.unstubAllEnvs());

describe("modo de la tienda", () => {
  it("queda en vitrina si la variable falta o no es exactamente true", () => {
    vi.stubEnv("TIENDA_EN_LINEA", "");
    expect(tiendaEnLinea()).toBe(false);
    vi.stubEnv("TIENDA_EN_LINEA", "1");
    expect(tiendaEnLinea()).toBe(false);
    vi.stubEnv("TIENDA_EN_LINEA", "true");
    expect(tiendaEnLinea()).toBe(true);
  });

  it("bloquea las rutas de compra, cuenta y panel, y deja la vitrina", () => {
    for (const r of ["/carrito", "/checkout", "/ingresar", "/registro", "/cuenta", "/panel", "/panel/pedidos", "/pedido/LC-1"]) expect(esRutaSoloEnLinea(r)).toBe(true);
    for (const r of ["/", "/tienda", "/cafe/ecuador", "/novedades", "/panelito"]) expect(esRutaSoloEnLinea(r)).toBe(false);
  });
});

describe("contacto", () => {
  it("sin número queda solo el email", () => {
    vi.stubEnv("CONTACTO_TELEFONO", "");
    vi.stubEnv("CONTACTO_WHATSAPP", "");
    const c = contacto();
    expect(c.whatsapp).toBeNull();
    expect(c.email).toBe("hola@latitudcero.uy");
  });

  it("arma WhatsApp desde un celular uruguayo", () => {
    vi.stubEnv("CONTACTO_TELEFONO", "099 123 456");
    const c = contacto();
    expect(c.whatsapp).toBe("https://wa.me/59899123456");
    expect(c.llamar).toBe("tel:+59899123456");
    expect(enlaceWhatsapp(c, "Hola & chau")).toBe("https://wa.me/59899123456?text=Hola%20%26%20chau");
  });

  it("descarta un email inválido", () => {
    vi.stubEnv("CONTACTO_EMAIL", 'x"><script>@a.b');
    expect(contacto().email).toBe("hola@latitudcero.uy");
  });
});

describe("rutaSegura", () => {
  it("solo acepta rutas internas", () => {
    expect(rutaSegura("/tienda")).toBe("/tienda");
    for (const r of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "", undefined, "/a\nb"]) expect(rutaSegura(r)).toBe("/");
  });
});
