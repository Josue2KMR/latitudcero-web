"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { agregarAlCarrito } from "@/app/acciones";
import { formatoPesos, pesoCorto } from "@/domain/cafe";
import type { Molienda, Variante } from "@/domain/types";
import type { Contacto } from "@/lib/modo";

/**
 * Tres decisiones en orden: presentación, molienda, cantidad. Nada más (ley de Hick).
 * Sin compra en línea (`contacto` presente), el mismo formulario arma el mensaje de WhatsApp o email
 * con lo elegido, en lugar de agregar al carrito.
 */
export function ComprarCafe({ nombre, variantes, moliendas, contacto }: { nombre: string; variantes: Variante[]; moliendas: Molienda[]; contacto?: Contacto }) {
  const [varianteId, setVarianteId] = useState(() => (variantes.find((v) => v.disponible > 0) ?? variantes[0])?.id);
  const [cantidad, setCantidad] = useState(1);
  // Controlado: React 19 resetea los campos no controlados del form después de cada acción.
  const [moliendaId, setMoliendaId] = useState("");
  const [estado, accion, enviando] = useActionState(agregarAlCarrito, null);
  const v = variantes.find((x) => x.id === varianteId);
  const sinStock = !v || v.disponible <= 0;
  const molienda = moliendas.find((m) => m.id === moliendaId);
  const pedido = `Hola, quiero pedir ${cantidad} × café ${nombre} ${v ? pesoCorto(v.pesoGramos) : ""}${molienda ? `, molienda ${molienda.nombre.toLowerCase()}` : ""}.`;

  return (
    <form action={contacto ? undefined : accion} onSubmit={contacto ? (e) => e.preventDefault() : undefined} className="pila" style={{ gap: 22 }} noValidate>
      <div className="precio" style={{ fontSize: "1.6rem" }} aria-live="polite">{v ? formatoPesos(v.precio) : "—"}</div>
      <input type="hidden" name="varianteId" value={varianteId ?? ""} />

      <div className="pila" style={{ gap: 8 }}>
        <span className="rotulo" id="r-pres">Presentación</span>
        <div className="opciones" role="group" aria-labelledby="r-pres">
          {variantes.map((x) => (
            <button key={x.id} type="button" className="opcion" aria-pressed={x.id === varianteId} disabled={x.disponible <= 0} onClick={() => setVarianteId(x.id)}>
              <b>{pesoCorto(x.pesoGramos)}</b>
              <small>{formatoPesos(x.precio)} · {x.disponible <= 0 ? "agotado" : x.disponible <= 5 ? `quedan ${x.disponible}` : "en stock"}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="campo" style={{ maxWidth: 440 }}>
        <label htmlFor="molienda">Molienda</label>
        <select id="molienda" name="moliendaId" value={moliendaId} onChange={(e) => setMoliendaId(e.target.value)} aria-describedby="molienda-ayuda">
          <option value="" disabled>Elegí según tu cafetera</option>
          {moliendas.map((m) => <option key={m.id} value={m.id}>{m.nombre} — {m.metodo}</option>)}
        </select>
        <span className="ayuda" id="molienda-ayuda">{contacto ? "Molemos al preparar tu pedido." : "Molemos al preparar tu pedido. Podés cambiarla después en el carrito."}</span>
      </div>

      <div className="fila">
        <span className="rotulo" id="r-cant">Cantidad</span>
        <div className="cantidad" role="group" aria-labelledby="r-cant">
          <button type="button" aria-label="Restar uno" onClick={() => setCantidad((c) => Math.max(1, c - 1))}>−</button>
          <input name="cantidad" inputMode="numeric" aria-label="Cantidad" value={cantidad} onChange={(e) => setCantidad(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
          <button type="button" aria-label="Sumar uno" onClick={() => setCantidad((c) => Math.min(20, c + 1))}>+</button>
        </div>
      </div>

      {contacto ? (
        <>
          <div className="aviso info">La compra en la web está en preparación. Por ahora los pedidos son presenciales: escribinos y lo coordinamos.</div>
          <div className="fila">
            {contacto.whatsapp && <a className="boton" href={`${contacto.whatsapp}?text=${encodeURIComponent(pedido)}`} target="_blank" rel="noopener noreferrer">Pedir por WhatsApp</a>}
            {contacto.llamar && <a className="boton secundario" href={contacto.llamar}>Llamar al {contacto.telefono}</a>}
            {!contacto.whatsapp && <a className="boton" href={`mailto:${contacto.email}?subject=${encodeURIComponent("Pedido de café")}&body=${encodeURIComponent(pedido)}`}>Pedir por email</a>}
          </div>
        </>
      ) : (
        <>
          <div role="status">
            {estado?.error && <div className="aviso error">{estado.error}</div>}
            {estado?.ok && <div className="aviso ok fila"><span className="crece">{estado.ok}</span><Link className="boton chico" href="/carrito">Ver carrito</Link></div>}
          </div>
          <div><button className="boton" disabled={sinStock || enviando}>{enviando ? "Agregando…" : sinStock ? "Agotado" : "Agregar al carrito"}</button></div>
        </>
      )}
    </form>
  );
}
