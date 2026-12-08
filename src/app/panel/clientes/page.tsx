import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { Search } from "lucide-react";
import { db } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { Badge, Card, Input, PageHeader, Table, td, th } from "@/components/ui";
import { fechaCorta, ymdOf } from "@/lib/time";
import { pesos, prettyPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Clientes" };

export default async function ClientesPage({ searchParams }: PageProps<"/panel/clientes">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const like = `%${q}%`;
  const rows = await db.execute<{
    id: number;
    name: string;
    phone: string;
    email: string | null;
    visitas: number;
    ausencias: number;
    gastado: number;
    ultima: Date | null;
    proxima: Date | null;
  }>(sql`
    select c.id, c.name, c.phone, c.email,
      count(a.*) filter (where a.status = 'completado')::int as visitas,
      count(a.*) filter (where a.status = 'ausente')::int as ausencias,
      coalesce(sum(a.price) filter (where a.status = 'completado'), 0)::int as gastado,
      max(a.starts_at) filter (where a.status = 'completado') as ultima,
      min(a.starts_at) filter (where a.starts_at > now() and a.status in ('pendiente','confirmado')) as proxima
    from customers c left join appointments a on a.customer_id = c.id
    where ${q ? sql`(c.name ilike ${like} or c.phone like ${"%" + q.replace(/\D/g, "") + "%"})` : sql`true`}
    group by c.id order by visitas desc, c.name limit 100`);

  return (
    <>
      <PageHeader title="Clientes" subtitle="Se crean solos cuando alguien reserva. Ordenados por cantidad de visitas." />
      <form className="mb-4 max-w-sm">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gris" />
          <Input name="q" defaultValue={q} placeholder="Buscar por nombre o celular" className="pl-9" />
        </div>
      </form>
      <Card>
        <Table>
          <thead>
            <tr>
              <th className={th}>Cliente</th>
              <th className={th}>Celular</th>
              <th className={`${th} text-right`}>Visitas</th>
              <th className={`${th} hidden text-right md:table-cell`}>Gastó</th>
              <th className={`${th} hidden md:table-cell`}>Última visita</th>
              <th className={th}>Próximo turno</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className={td}>
                  <span className="font-medium">{c.name}</span>
                  {c.ausencias >= 2 && <Badge className="ml-2 bg-red-100 text-red-800">Faltó {c.ausencias} veces</Badge>}
                  {c.email && <span className="block text-xs text-gris">{c.email}</span>}
                </td>
                <td className={`${td} font-mono text-xs`}>{prettyPhone(c.phone)}</td>
                <td className={`${td} text-right tabular`}>{c.visitas}</td>
                <td className={`${td} hidden text-right tabular md:table-cell`}>{pesos(c.gastado)}</td>
                <td className={`${td} hidden text-gris md:table-cell`}>{c.ultima ? fechaCorta(ymdOf(new Date(c.ultima))) : "—"}</td>
                <td className={td}>{c.proxima ? fechaCorta(ymdOf(new Date(c.proxima))) : <span className="text-gris">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
