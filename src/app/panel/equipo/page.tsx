import type { Metadata } from "next";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getCatalog } from "@/lib/queries";
import { getMetrics } from "@/lib/metrics";
import { Badge, Card, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { DIAS_CORTOS, hhmm } from "@/lib/time";
import { pct } from "@/lib/format";

export const metadata: Metadata = { title: "Equipo" };

export default async function EquipoPage({ searchParams }: PageProps<"/panel/equipo">) {
  await requireAdmin();
  const sp = await searchParams;
  const [{ services, professionals }, m] = await Promise.all([getCatalog(false), getMetrics()]);
  const occ = new Map(m.occupancy.map((o) => [o.id, o.rate]));
  return (
    <>
      <Flash ok={sp.ok} />
      <PageHeader title="Equipo" subtitle="Horarios de trabajo y servicios de cada profesional. La reserva online solo ofrece horarios dentro de estos rangos." />
      <div className="grid gap-4 md:grid-cols-2">
        {professionals.map((p) => (
          <Card key={p.id} className={p.active ? "" : "opacity-60"}>
            <div className="flex items-start gap-4 p-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-full font-display font-bold text-white" style={{ background: p.color }}>
                {p.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-bold">{p.name}</p>
                    <p className="text-sm text-gris">{p.title}</p>
                  </div>
                  <Link href={`/panel/equipo/${p.id}`} className="rounded-md p-2 text-gris hover:bg-bruma/60 hover:text-tinta" aria-label={`Editar ${p.name}`}>
                    <Pencil className="size-4" />
                  </Link>
                </div>
                <div className="mt-3 flex gap-1">
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                    <span
                      key={d}
                      className={`grid h-7 w-9 place-items-center rounded-md text-[11px] font-medium ${p.workDays.includes(d) ? "bg-tinta text-white" : "bg-linea/60 text-gris"}`}
                    >
                      {DIAS_CORTOS[d]}
                    </span>
                  ))}
                </div>
                <p className="mt-2 font-mono text-xs text-gris">
                  {hhmm(p.startMin)} a {hhmm(p.endMin)} · ocupación esta semana {pct(occ.get(p.id) ?? 0)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {p.serviceIds.map((sid) => (
                    <Badge key={sid} className="bg-papel text-tinta/80">
                      {services.find((s) => s.id === sid)?.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
