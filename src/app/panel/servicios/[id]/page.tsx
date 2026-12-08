import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getCatalog } from "@/lib/queries";
import { saveService } from "@/actions/panel";
import { Button, Card, Field, Input, PageHeader, Textarea } from "@/components/ui";

export const metadata: Metadata = { title: "Servicio" };

export default async function ServicioPage({ params, searchParams }: PageProps<"/panel/servicios/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const { services, professionals } = await getCatalog(false);
  const isNew = id === "nuevo";
  const s = isNew ? null : services.find((x) => x.id === Number(id));
  if (!isNew && !s) notFound();
  const categories = [...new Set(services.map((x) => x.category))];

  return (
    <>
      <Link href="/panel/servicios" className="mb-4 inline-flex items-center gap-1.5 text-sm text-gris hover:text-tinta">
        <ArrowLeft className="size-4" /> Servicios
      </Link>
      <PageHeader title={isNew ? "Nuevo servicio" : s!.name} />
      {sp.error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Revisá el nombre y la duración (entre 15 min y 8 h).</p>}
      <Card className="max-w-2xl p-6">
        <form action={saveService} className="space-y-5">
          {s && <input type="hidden" name="id" value={s.id} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre">
              <Input name="name" defaultValue={s?.name} required maxLength={80} />
            </Field>
            <Field label="Categoría">
              <Input name="category" defaultValue={s?.category} list="cats" required maxLength={40} />
              <datalist id="cats">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
          </div>
          <Field label="Descripción" hint="Se muestra en la página de reservas.">
            <Textarea name="description" rows={2} defaultValue={s?.description} maxLength={200} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Duración (minutos)" hint="En bloques de 15 minutos.">
              <Input name="durationMin" type="number" min={15} max={480} step={15} defaultValue={s?.durationMin ?? 30} required />
            </Field>
            <Field label="Precio ($)">
              <Input name="price" type="number" min={0} step={10} defaultValue={s?.price ?? 0} required />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Quién lo hace</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {professionals.map((p) => (
                <label key={p.id} className="flex items-center gap-2 rounded-lg border border-linea px-3 py-2 text-sm">
                  <input type="checkbox" name="professionals" value={p.id} defaultChecked={s?.professionalIds.includes(p.id)} className="accent-senal" />
                  <span className="size-2 rounded-full" style={{ background: p.color }} />
                  {p.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={s?.active ?? true} className="accent-senal" />
            Se puede reservar online
          </label>
          <Button type="submit">Guardar</Button>
        </form>
      </Card>
    </>
  );
}
