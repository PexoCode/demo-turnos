import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getCatalog } from "@/lib/queries";
import { Badge, Card, LinkButton, PageHeader, Table, td, th } from "@/components/ui";
import { Flash } from "@/components/flash";
import { duracion } from "@/lib/time";
import { pesos } from "@/lib/format";

export const metadata: Metadata = { title: "Servicios" };

export default async function ServiciosPage({ searchParams }: PageProps<"/panel/servicios">) {
  await requireAdmin();
  const sp = await searchParams;
  const { services, professionals } = await getCatalog(false);
  const profById = new Map(professionals.map((p) => [p.id, p]));
  return (
    <>
      <Flash ok={sp.ok} />
      <PageHeader
        title="Servicios"
        subtitle="Lo que se puede reservar, cuánto dura y quién lo hace. Los cambios se ven al instante en la página de reservas."
        actions={
          <LinkButton href="/panel/servicios/nuevo">
            <Plus className="size-4" /> Nuevo servicio
          </LinkButton>
        }
      />
      <Card>
        <Table>
          <thead>
            <tr>
              <th className={th}>Servicio</th>
              <th className={th}>Duración</th>
              <th className={`${th} text-right`}>Precio</th>
              <th className={th}>Quién lo hace</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id} className={s.active ? "" : "opacity-55"}>
                <td className={td}>
                  <Link href={`/panel/servicios/${s.id}`} className="font-medium hover:text-senal">
                    {s.name}
                  </Link>
                  {!s.active && <Badge className="ml-2 bg-stone-200 text-stone-600">Oculto</Badge>}
                  <span className="block text-xs text-gris">{s.category}</span>
                </td>
                <td className={`${td} whitespace-nowrap`}>{duracion(s.durationMin)}</td>
                <td className={`${td} text-right font-mono tabular`}>{pesos(s.price)}</td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    {s.professionalIds.map((id) => {
                      const p = profById.get(id);
                      return p ? (
                        <Badge key={id} className="border border-linea bg-white text-tinta">
                          <span className="size-2 rounded-full" style={{ background: p.color }} />
                          {p.name.split(" ")[0]}
                        </Badge>
                      ) : null;
                    })}
                    {s.professionalIds.length === 0 && <span className="text-xs text-peligro">Nadie: no se puede reservar</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
