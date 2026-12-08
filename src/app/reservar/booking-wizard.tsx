"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Clock, User, Users } from "lucide-react";
import { bookOnline } from "@/actions/public";
import { SlotPicker } from "@/components/slot-picker";
import { Button, Field, Input, Textarea, cn } from "@/components/ui";
import { duracion, fechaLarga, hhmm } from "@/lib/time";
import { pesos } from "@/lib/format";

type Service = { id: number; name: string; category: string; description: string; durationMin: number; price: number; professionalIds: number[] };
type Prof = { id: number; name: string; title: string; color: string };

export function BookingWizard({
  services,
  professionals,
  initialServiceId,
}: {
  services: Service[];
  professionals: Prof[];
  initialServiceId: number | null;
}) {
  const [serviceId, setServiceId] = useState<number | null>(initialServiceId);
  const [profId, setProfId] = useState<number | null | undefined>(undefined); // undefined = sin elegir, null = cualquiera
  const [slot, setSlot] = useState<{ ymd: string; minutes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const service = services.find((s) => s.id === serviceId) ?? null;
  const profsForService = useMemo(
    () => (service ? professionals.filter((p) => service.professionalIds.includes(p.id)) : []),
    [service, professionals],
  );
  const prof = profId ? professionals.find((p) => p.id === profId) : null;
  const categories = [...new Set(services.map((s) => s.category))];

  function chooseService(id: number) {
    setServiceId(id);
    const s = services.find((x) => x.id === id)!;
    setProfId(s.professionalIds.length === 1 ? s.professionalIds[0] : undefined);
    setSlot(null);
    setError(null);
    requestAnimationFrame(() => document.getElementById("paso-2")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function submit(formData: FormData) {
    if (!service || !slot) return;
    setError(null);
    start(async () => {
      const r = await bookOnline({
        serviceId: service.id,
        professionalId: profId ?? null,
        ymd: slot.ymd,
        minutes: slot.minutes,
        name: String(formData.get("name") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        email: String(formData.get("email") ?? ""),
        notes: String(formData.get("notes") ?? ""),
      });
      if (r?.error) setError(r.error);
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-10">
        <Step n={1} title="¿Qué te querés hacer?" done={!!service}>
          <div className="space-y-6">
            {categories.map((cat) => (
              <div key={cat}>
                <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-gris">{cat}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {services
                    .filter((s) => s.category === cat)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => chooseService(s.id)}
                        className={cn(
                          "rounded-xl border bg-white p-4 text-left transition hover:border-malva",
                          s.id === serviceId ? "border-malva ring-2 ring-malva/20" : "border-linea",
                        )}
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className="font-medium">{s.name}</span>
                          <span className="font-mono text-sm tabular">{pesos(s.price)}</span>
                        </span>
                        <span className="mt-1 block text-sm text-gris">{s.description}</span>
                        <span className="mt-2 inline-flex items-center gap-1 text-xs text-gris">
                          <Clock className="size-3" /> {duracion(s.durationMin)}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </Step>

        {service && (
          <Step n={2} id="paso-2" title="¿Con quién?" done={profId !== undefined}>
            <div className="grid gap-2 sm:grid-cols-2">
              {profsForService.length > 1 && (
                <ProfButton
                  selected={profId === null}
                  onClick={() => {
                    setProfId(null);
                    setSlot(null);
                  }}
                  icon={<Users className="size-4" />}
                  color="#8b4f8f"
                  name="Me da igual"
                  sub="Te mostramos todos los horarios libres"
                />
              )}
              {profsForService.map((p) => (
                <ProfButton
                  key={p.id}
                  selected={profId === p.id}
                  onClick={() => {
                    setProfId(p.id);
                    setSlot(null);
                  }}
                  icon={<User className="size-4" />}
                  color={p.color}
                  name={p.name}
                  sub={p.title}
                />
              ))}
            </div>
          </Step>
        )}

        {service && profId !== undefined && (
          <Step n={3} title="Elegí día y hora" done={!!slot}>
            <SlotPicker
              serviceId={service.id}
              professionalId={profId}
              value={slot}
              onChange={(v) => {
                setSlot(v);
                if (v)
                  requestAnimationFrame(() =>
                    document.getElementById("paso-4")?.scrollIntoView({ behavior: "smooth", block: "start" }),
                  );
              }}
            />
          </Step>
        )}

        {service && slot && (
          <Step n={4} id="paso-4" title="Tus datos" done={false}>
            <form action={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombre y apellido">
                  <Input name="name" required autoComplete="name" placeholder="Ana Pérez" />
                </Field>
                <Field label="Celular" hint="Te llega la confirmación por WhatsApp (simulado).">
                  <Input name="phone" required inputMode="tel" autoComplete="tel" placeholder="099 123 456" />
                </Field>
              </div>
              <Field label="Correo (opcional)">
                <Input name="email" type="email" autoComplete="email" placeholder="ana@ejemplo.com" />
              </Field>
              <Field label="¿Algo que tengamos que saber? (opcional)">
                <Textarea name="notes" rows={2} maxLength={300} placeholder="Ej.: es mi primera vez, traigo foto de referencia…" />
              </Field>
              <p className="rounded-lg bg-bruma/60 px-3 py-2 text-xs text-tinta/80">
                Es una demo: no se envía ningún mensaje real. Podés usar datos inventados.
              </p>
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <Button type="submit" variant="malva" size="lg" className="w-full sm:w-auto" disabled={pending}>
                {pending ? "Reservando…" : "Confirmar turno"}
              </Button>
            </form>
          </Step>
        )}
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-xl border border-linea bg-white p-5">
          <p className="font-display font-bold">Tu turno</p>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Servicio" value={service ? service.name : "—"} />
            <Row label="Duración" value={service ? duracion(service.durationMin) : "—"} />
            <Row label="Con" value={profId === undefined ? "—" : prof ? prof.name : "Quien esté libre"} />
            <Row label="Día" value={slot ? fechaLarga(slot.ymd) : "—"} />
            <Row label="Hora" value={slot ? hhmm(slot.minutes) : "—"} />
          </dl>
          <div className="mt-4 flex items-baseline justify-between border-t border-linea pt-4">
            <span className="text-sm text-gris">Precio</span>
            <span className="font-display text-xl font-bold tabular">{service ? pesos(service.price) : "—"}</span>
          </div>
          <p className="mt-1 text-xs text-gris">Se paga en el local.</p>
        </div>
      </aside>
    </div>
  );
}

function Step({ n, title, done, children, id }: { n: number; title: string; done: boolean; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="mb-4 flex items-center gap-3 font-display text-lg font-bold">
        <span
          className={cn(
            "grid size-7 place-items-center rounded-full text-sm",
            done ? "bg-malva text-white" : "bg-malva-claro text-malva",
          )}
        >
          {done ? <Check className="size-4" /> : n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function ProfButton(props: { selected: boolean; onClick: () => void; icon: React.ReactNode; color: string; name: string; sub: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-white p-4 text-left transition hover:border-malva",
        props.selected ? "border-malva ring-2 ring-malva/20" : "border-linea",
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full text-white" style={{ background: props.color }}>
        {props.icon}
      </span>
      <span>
        <span className="block font-medium">{props.name}</span>
        <span className="block text-sm text-gris">{props.sub}</span>
      </span>
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gris">{label}</dt>
      <dd className="text-right font-medium first-letter:uppercase">{value}</dd>
    </div>
  );
}
