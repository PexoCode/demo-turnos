"use client";

import { useState, useTransition } from "react";
import { createStaffAppointment } from "@/actions/panel";
import { SlotPicker } from "@/components/slot-picker";
import { Button, Card, Field, Input, Select, Textarea } from "@/components/ui";
import { duracion, fechaLarga, hhmm } from "@/lib/time";
import { pesos, prettyPhone } from "@/lib/format";

type Service = { id: number; name: string; durationMin: number; price: number; professionalIds: number[] };

export function NewAppointmentForm({
  services,
  professionals,
  customers,
  initialProf,
  lockedProf,
}: {
  services: Service[];
  professionals: { id: number; name: string }[];
  customers: { name: string; phone: string; email: string | null }[];
  initialProf: number | null;
  lockedProf: number | null;
}) {
  const [serviceId, setServiceId] = useState<number>(
    services.find((s) => !initialProf || s.professionalIds.includes(initialProf))?.id ?? services[0]?.id,
  );
  const service = services.find((s) => s.id === serviceId)!;
  const [profId, setProfId] = useState<number | null>(initialProf && service?.professionalIds.includes(initialProf) ? initialProf : null);
  const [slot, setSlot] = useState<{ ymd: string; minutes: number } | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const profOptions = professionals.filter((p) => service?.professionalIds.includes(p.id));

  function onName(v: string) {
    setName(v);
    const match = customers.find((c) => `${c.name} · ${prettyPhone(c.phone)}` === v);
    if (match) {
      setName(match.name);
      setPhone(prettyPhone(match.phone));
      setEmail(match.email ?? "");
    }
  }

  function submit(fd: FormData) {
    if (!slot) {
      setError("Elegí día y hora.");
      return;
    }
    setError(null);
    start(async () => {
      const r = await createStaffAppointment({
        serviceId,
        professionalId: profId,
        ymd: slot.ymd,
        minutes: slot.minutes,
        name,
        phone,
        email,
        notes: String(fd.get("notes") ?? ""),
        source: fd.get("source") === "presencial" ? "presencial" : "telefono",
      });
      if (r?.error) setError(r.error);
    });
  }

  return (
    <form action={submit} className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <Card className="space-y-6 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Servicio">
            <Select
              value={serviceId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setServiceId(id);
                const s = services.find((x) => x.id === id)!;
                if (profId && !s.professionalIds.includes(profId)) setProfId(null);
                setSlot(null);
              }}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {duracion(s.durationMin)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Profesional">
            <Select
              value={profId ?? ""}
              disabled={!!lockedProf}
              onChange={(e) => {
                setProfId(Number(e.target.value) || null);
                setSlot(null);
              }}
            >
              {!lockedProf && <option value="">Quien esté libre</option>}
              {profOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {service && <SlotPicker serviceId={serviceId} professionalId={profId} value={slot} onChange={(v) => setSlot(v)} accent="senal" step={15} />}
      </Card>

      <div className="space-y-4">
        <Card className="space-y-4 p-5">
          <Field label="Cliente" hint="Escribí para buscar clientes existentes.">
            <Input list="clientes" value={name} onChange={(e) => onName(e.target.value)} placeholder="Nombre y apellido" required />
            <datalist id="clientes">
              {customers.map((c) => (
                <option key={c.phone} value={`${c.name} · ${prettyPhone(c.phone)}`} />
              ))}
            </datalist>
          </Field>
          <Field label="Celular">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="099 123 456" required />
          </Field>
          <Field label="Correo (opcional)">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="¿Cómo llegó?">
            <Select name="source" defaultValue="telefono">
              <option value="telefono">Por teléfono / WhatsApp</option>
              <option value="presencial">En el local</option>
            </Select>
          </Field>
          <Field label="Nota (opcional)">
            <Textarea name="notes" rows={2} maxLength={300} />
          </Field>
        </Card>
        <div className="rounded-xl border border-linea bg-white p-4 text-sm">
          <p className="font-medium">{service?.name}</p>
          <p className="text-gris first-letter:uppercase">{slot ? `${fechaLarga(slot.ymd)}, ${hhmm(slot.minutes)}` : "Elegí día y hora"}</p>
          <p className="mt-1 text-gris">{service && pesos(service.price)}</p>
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending || !slot}>
          {pending ? "Agendando…" : "Agendar turno"}
        </Button>
        <p className="text-xs text-gris">Se agenda como confirmado y se programa el recordatorio por WhatsApp.</p>
      </div>
    </form>
  );
}
