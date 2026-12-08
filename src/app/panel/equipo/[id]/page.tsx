import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getCatalog } from "@/lib/queries";
import { saveProfessional } from "@/actions/panel";
import { Button, Card, Field, Input, PageHeader } from "@/components/ui";
import { DIAS_CORTOS, hhmm } from "@/lib/time";

export const metadata: Metadata = { title: "Profesional" };

export default async function ProfesionalPage({ params, searchParams }: PageProps<"/panel/equipo/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const { services, professionals } = await getCatalog(false);
  const p = professionals.find((x) => x.id === Number(id));
  if (!p) notFound();

  return (
    <>
      <Link href="/panel/equipo" className="mb-4 inline-flex items-center gap-1.5 text-sm text-gris hover:text-tinta">
        <ArrowLeft className="size-4" /> Equipo
      </Link>
      <PageHeader title={p.name} />
      {sp.error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Revisá el nombre y que la hora de salida sea después de la de entrada.</p>}
      <Card className="max-w-2xl p-6">
        <form action={saveProfessional} className="space-y-5">
          <input type="hidden" name="id" value={p.id} />
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
            <Field label="Nombre">
              <Input name="name" defaultValue={p.name} required />
            </Field>
            <Field label="Especialidad">
              <Input name="title" defaultValue={p.title} />
            </Field>
            <Field label="Color">
              <Input name="color" type="color" defaultValue={p.color} className="w-16 p-1" />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Días que trabaja</legend>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <label key={d} className="flex items-center gap-1.5 rounded-lg border border-linea px-3 py-2 text-sm">
                  <input type="checkbox" name="workDays" value={d} defaultChecked={p.workDays.includes(d)} className="accent-senal" />
                  {DIAS_CORTOS[d]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid max-w-sm grid-cols-2 gap-4">
            <Field label="Entra">
              <Input name="start" type="time" step={900} defaultValue={hhmm(p.startMin)} required />
            </Field>
            <Field label="Sale">
              <Input name="end" type="time" step={900} defaultValue={hhmm(p.endMin)} required />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Servicios que hace</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {services.map((s) => (
                <label key={s.id} className="flex items-center gap-2 rounded-lg border border-linea px-3 py-2 text-sm">
                  <input type="checkbox" name="services" value={s.id} defaultChecked={p.serviceIds.includes(s.id)} className="accent-senal" />
                  {s.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={p.active} className="accent-senal" />
            Activo (aparece en reservas)
          </label>
          <p className="text-xs text-gris">Los turnos ya agendados no se mueven si cambiás el horario.</p>
          <Button type="submit">Guardar</Button>
        </form>
      </Card>
    </>
  );
}
