import { pesoCorto } from "@/domain/cafe";
import type { Molienda, Variante } from "@/domain/types";
import { contacto, enlaceWhatsapp } from "@/lib/modo";

/**
 * Componentes del modo vitrina: la web presenta la marca y los pedidos se coordinan en persona.
 * El número sale de CONTACTO_TELEFONO / CONTACTO_WHATSAPP (Vercel); sin número, queda el email.
 */

/** Franja fina bajo el encabezado, en todas las páginas. */
export function FranjaVitrina() {
  const c = contacto();
  return (
    <div className="franja-vitrina" role="note">
      <div className="contenedor">
        <span>Nuestra tienda web está en preparación. Por ahora los pedidos son presenciales:</span>{" "}
        {c.whatsapp ? (
          <a href={enlaceWhatsapp(c, "Hola, quiero hacer un pedido de café Latitud Cero.") ?? c.whatsapp} target="_blank" rel="noopener noreferrer">escribinos por WhatsApp al {c.telefono}</a>
        ) : (
          <a href={`mailto:${c.email}`}>escribinos a {c.email}</a>
        )}
      </div>
    </div>
  );
}

/** Botones de contacto para pedir, en la ficha de cada café y en la portada. */
export function BotonesContacto({ mensaje, claro = false }: { mensaje: string; claro?: boolean }) {
  const c = contacto();
  const wa = enlaceWhatsapp(c, mensaje);
  return (
    <div className="fila">
      {wa && <a className={`boton${claro ? " claro" : ""}`} href={wa} target="_blank" rel="noopener noreferrer">Pedir por WhatsApp</a>}
      {c.llamar && <a className={`boton secundario${claro ? " claro" : ""}`} href={c.llamar}>Llamar al {c.telefono}</a>}
      <a className={`boton${wa ? " secundario" : ""}${claro ? " claro" : ""}`} href={`mailto:${c.email}?subject=${encodeURIComponent("Pedido de café")}&body=${encodeURIComponent(mensaje)}`}>
        {wa ? "Escribir un email" : `Escribinos a ${c.email}`}
      </a>
    </div>
  );
}

/** Reemplaza el formulario de compra mientras la tienda está en vitrina. */
export function PedidoPresencial({ nombre, variantes, moliendas }: { nombre: string; variantes: Variante[]; moliendas: Molienda[] }) {
  const presentaciones = [...new Set(variantes.map((v) => pesoCorto(v.pesoGramos)))];
  return (
    <div className="caja pila" style={{ gap: 16 }}>
      <div className="pila" style={{ gap: 4 }}>
        <span className="eyebrow">Cómo pedir</span>
        <h2 style={{ fontSize: "1.4rem" }}>Por ahora, los pedidos son presenciales</h2>
        <p className="suave">La compra en línea llega pronto. Mientras tanto, escribinos y coordinamos tu pedido, el precio y la entrega o el retiro.</p>
      </div>
      {presentaciones.length > 0 && (
        <p><strong>Presentaciones:</strong> {presentaciones.join(" y ")}, en grano o molido a pedido para tu cafetera.</p>
      )}
      {moliendas.some((m) => m.activa) && (
        <p className="suave" style={{ fontSize: ".92rem" }}>Moliendas: {moliendas.filter((m) => m.activa).map((m) => `${m.nombre} (${m.metodo})`).join(" · ")}.</p>
      )}
      <BotonesContacto mensaje={`Hola, quiero pedir café ${nombre} de Latitud Cero.`} />
    </div>
  );
}
