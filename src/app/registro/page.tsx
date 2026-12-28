import type { Metadata } from "next";
import { FormRegistro } from "@/components/Formularios";
import { rutaSegura } from "@/lib/modo";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function Registro({ searchParams }: { searchParams: Promise<{ siguiente?: string }> }) {
  const siguiente = rutaSegura((await searchParams).siguiente, "/tienda");
  return <section className="seccion"><div className="contenedor" style={{ maxWidth: 680 }}><FormRegistro siguiente={siguiente} /></div></section>;
}
