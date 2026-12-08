import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, ne } from "drizzle-orm";
import { ArrowLeft, Check, Send, UserX, X } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getReminders } from "@/lib/queries";
import { saveNotes, sendReminderNow, setStatus } from "@/actions/panel";
import { Button, Card, CardHeader, SOURCE_LABEL, StatusBadge, Textarea, td } from "@/components/ui";
import { Flash } from "@/components/flash";
import { MessagePreview } from "@/components/message-preview";
import { duracion, fechaCorta, fechaLarga, hora, relativeDay, ymdOf } from "@/lib/time";
import { pesos, prettyPhone } from "@/lib/format";
import { KIND_LABEL } from "@/lib/messages";

export const metadata: Metadata = { title: "Turno" };

export default async function TurnoPage({ params, searchParams }: PageProps<"/panel/turnos/[id]">) {
  const user = await requireUser();
  const { id: idStr } = await params;
  const sp = await searchParams;
  const id = Number(idStr);
  if (!Number.isInteger(id)) notFound();

  const [a] = await db
    .select({
      appt: schema.appointments,
      service: schema.services.name,
      duration: schema.services.durationMin,
      professional: schema.professionals.name,
      color: schema.professionals.color,
      customer: schema.customers,
    })
    .from(schema.appointments)
    .innerJoin(schema.services, eq(schema.services.id, schema.appointments.serviceId))
    .innerJoin(schema.professionals, eq(schema.professionals.id, schema.appointments.professionalId))
    .innerJoin(schema.customers, eq(schema.customers.id, schema.appointments.customerId))
    .where(eq(schema.appointments.id, id));
  if (!a || (user.role !== "admin" && a.appt.professionalId !== user.professionalId)) notFound();

  const [reminders, history] = await Promise.all([
    getReminders(id),
    db
      .select({
        id: schema.appointments.id,
        startsAt: schema.appointments.startsAt,
        status: schema.appointments.status,
        service: schema.services.name,
        professional: schema.professionals.name,
      })
      .from(schema.appointments)
      .innerJoin(schema.services, eq(schema.services.id, schema.appointments.serviceId))
      .innerJoin(schema.professionals, eq(schema.professionals.id, schema.appointments.professionalId))
      .where(and(eq(schema.appointments.customerId, a.customer.id), ne(schema.appointments.id, id)))
      .orderBy(desc(schema.appointments.startsAt))
      .limit(8),
  ]);

  const now = new Date();
  const { appt } = a;
  const ymd = ymdOf(appt.startsAt);
  const isPast = appt.startsAt <= now;
  const open = appt.status === "pendiente" || appt.status === "confirmado";
  const visits = history.filter((h) => h.status === "completado").length;
  const noShows = history.filter((h) => h.status === "ausente").length;

  return (
    <>
      <Link href={`/panel/agenda?fecha=${ymd}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-gris hover:text-tinta">
        <ArrowLeft className="size-4" /> Volver a la agenda
      </Link>
      <Flash ok={sp.ok} />

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <div className="border-b border-linea p-5" style={{ borderTop: `4px solid ${a.color}`, borderRadius: "12px 12px 0 0" }}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-gris">
                    Turno {appt.code} · {relativeDay(ymd)}
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold first-letter:uppercase">
                    {fechaLarga(ymd)}, {hora(appt.startsAt)} a {hora(appt.endsAt)}
                  </h1>
                </div>
                <StatusBadge status={appt.status} className="text-sm" />
              </div>
            </div>
            <dl className="grid gap-5 p-5 text-sm sm:grid-cols-2">
              <Item label="Cliente" value={a.customer.name} sub={`${prettyPhone(a.customer.phone)}${a.customer.email ? ` · ${a.customer.email}` : ""}`} />
              <Item label="Servicio" value={a.service} sub={`${duracion(a.duration)} · ${pesos(appt.price)}`} />
              <Item label="Profesional" value={a.professional} />
              <Item label="Cómo reservó" value={SOURCE_LABEL[appt.source]} sub={`el ${fechaCorta(ymdOf(appt.createdAt))} a las ${hora(appt.createdAt)}`} />
            </dl>
            {appt.status !== "cancelado" && (
              <div className="flex flex-wrap gap-2 border-t border-linea p-5">
                {appt.status === "pendiente" && !isPast && (
                  <StatusButton id={id} status="confirmado" icon={<Check className="size-4" />} label="Confirmar" variant="primary" />
                )}
                {(open || appt.status === "ausente") && isPast && (
                  <StatusButton id={id} status="completado" icon={<Check className="size-4" />} label="Marcar atendido" variant="primary" />
                )}
                {(open || appt.status === "completado") && isPast && (
                  <StatusButton id={id} status="ausente" icon={<UserX className="size-4" />} label="No vino" variant="secondary" />
                )}
                {open && !isPast && (
                  <StatusButton id={id} status="cancelado" icon={<X className="size-4" />} label="Cancelar turno" variant="danger" />
                )}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Notas internas" subtitle="Solo las ve el local." />
            <form action={saveNotes} className="space-y-3 p-5">
              <input type="hidden" name="id" value={id} />
              <Textarea name="notes" rows={3} defaultValue={appt.notes} placeholder="Ej.: prefiere sin secador, alergias, fórmula de color…" maxLength={300} />
              <Button variant="secondary" size="sm">Guardar nota</Button>
            </form>
          </Card>

          <Card>
            <CardHeader
              title={`Historial de ${a.customer.name.split(" ")[0]}`}
              subtitle={`${visits} visitas anteriores${noShows ? ` · ${noShows} veces no vino` : ""}`}
            />
            {history.length === 0 ? (
              <p className="p-5 text-sm text-gris">Es su primer turno.</p>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className={td}>
                        <Link href={`/panel/turnos/${h.id}`} className="font-mono text-xs hover:text-senal">
                          {fechaCorta(ymdOf(h.startsAt))} {hora(h.startsAt)}
                        </Link>
                      </td>
                      <td className={td}>{h.service}</td>
                      <td className={`${td} hidden text-gris sm:table-cell`}>{h.professional}</td>
                      <td className={`${td} text-right`}>
                        <StatusBadge status={h.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>

        <aside className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-display font-bold">Mensajes al cliente</p>
              <p className="text-xs text-gris">Simulados: en la demo no sale nada.</p>
            </div>
            {open && !isPast && (
              <form action={sendReminderNow}>
                <input type="hidden" name="id" value={id} />
                <Button size="sm" variant="secondary">
                  <Send className="size-3.5" /> Recordar ahora
                </Button>
              </form>
            )}
          </div>
          {reminders.length === 0 && <p className="text-sm text-gris">Este turno no tiene mensajes registrados.</p>}
          {reminders.map((r) => {
            const sent = r.scheduledFor <= now;
            return (
              <div key={r.id}>
                <p className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium">{KIND_LABEL[r.kind]}</span>
                  <span className={r.skipped ? "text-gris" : sent ? "text-emerald-700" : "text-senal"}>
                    {r.skipped ? "Descartado" : sent ? "Enviado" : "Programado"} · {fechaCorta(ymdOf(r.scheduledFor))} {hora(r.scheduledFor)}
                  </span>
                </p>
                <MessagePreview
                  channel={r.channel}
                  body={r.body}
                  to={r.channel === "whatsapp" ? prettyPhone(r.to) : r.to}
                  time={hora(r.scheduledFor)}
                  className={r.skipped ? "opacity-50" : ""}
                />
              </div>
            );
          })}
        </aside>
      </div>
    </>
  );
}

function Item({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gris">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
      {sub && <dd className="text-gris">{sub}</dd>}
    </div>
  );
}

function StatusButton({
  id,
  status,
  icon,
  label,
  variant,
}: {
  id: number;
  status: string;
  icon: React.ReactNode;
  label: string;
  variant: "primary" | "secondary" | "danger";
}) {
  return (
    <form action={setStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <Button variant={variant} size="sm">
        {icon} {label}
      </Button>
    </form>
  );
}
