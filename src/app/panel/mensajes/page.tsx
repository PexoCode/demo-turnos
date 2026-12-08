import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, gt, lte, sql } from "drizzle-orm";
import { Mail, MessageCircle } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Card, PageHeader, cn } from "@/components/ui";
import { MessagePreview } from "@/components/message-preview";
import { KIND_LABEL } from "@/lib/messages";
import { fechaCorta, hora, relativeDay, ymdOf } from "@/lib/time";
import { prettyPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Recordatorios" };

export default async function MensajesPage({ searchParams }: PageProps<"/panel/mensajes">) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab = sp.ver === "enviados" ? "enviados" : "programados";
  const now = new Date();
  const mine = user.role === "admin" ? undefined : eq(schema.appointments.professionalId, user.professionalId ?? -1);

  const rows = await db
    .select({
      r: schema.reminders,
      apptId: schema.appointments.id,
      startsAt: schema.appointments.startsAt,
      customer: schema.customers.name,
    })
    .from(schema.reminders)
    .innerJoin(schema.appointments, eq(schema.appointments.id, schema.reminders.appointmentId))
    .innerJoin(schema.customers, eq(schema.customers.id, schema.appointments.customerId))
    .where(
      and(
        mine,
        eq(schema.reminders.skipped, false),
        tab === "programados" ? gt(schema.reminders.scheduledFor, now) : lte(schema.reminders.scheduledFor, now),
      ),
    )
    .orderBy(tab === "programados" ? asc(schema.reminders.scheduledFor) : desc(schema.reminders.scheduledFor))
    .limit(60);

  const [counts] = await db
    .select({
      enviados24: sql<number>`count(*) filter (where ${schema.reminders.scheduledFor} <= now() and ${schema.reminders.scheduledFor} > now() - interval '24 hours' and not ${schema.reminders.skipped})::int`,
      programados: sql<number>`count(*) filter (where ${schema.reminders.scheduledFor} > now() and not ${schema.reminders.skipped})::int`,
    })
    .from(schema.reminders)
    .innerJoin(schema.appointments, eq(schema.appointments.id, schema.reminders.appointmentId))
    .where(mine);

  const selectedId = Number(sp.id) || rows[0]?.r.id;
  const selected = rows.find((x) => x.r.id === selectedId) ?? rows[0];

  return (
    <>
      <PageHeader
        title="Recordatorios"
        subtitle="Cada turno manda una confirmación al reservar y un recordatorio 24 h antes. En la demo los envíos son simulados."
      />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:max-w-md">
        <div className="rounded-xl border border-linea bg-white px-4 py-3">
          <p className="text-xs text-gris">Enviados en las últimas 24 h</p>
          <p className="font-display text-xl font-bold">{counts.enviados24}</p>
        </div>
        <div className="rounded-xl border border-linea bg-white px-4 py-3">
          <p className="text-xs text-gris">Programados</p>
          <p className="font-display text-xl font-bold">{counts.programados}</p>
        </div>
      </div>

      <div className="mb-4 flex gap-1 rounded-lg border border-linea bg-white p-0.5 text-sm sm:w-fit">
        {(["programados", "enviados"] as const).map((t) => (
          <Link
            key={t}
            href={`/panel/mensajes?ver=${t}`}
            className={cn("flex-1 rounded-md px-4 py-1.5 text-center", tab === t ? "bg-tinta text-white" : "text-gris hover:text-tinta")}
          >
            {t === "programados" ? "Próximos envíos" : "Enviados"}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="overflow-hidden">
          {rows.length === 0 ? (
            <p className="p-5 text-sm text-gris">No hay mensajes acá.</p>
          ) : (
            <ul className="divide-y divide-linea">
              {rows.map(({ r, customer, startsAt }) => (
                <li key={r.id}>
                  <Link
                    href={`/panel/mensajes?ver=${tab}&id=${r.id}`}
                    scroll={false}
                    className={cn("flex items-center gap-3 px-4 py-3 text-sm hover:bg-papel", selected?.r.id === r.id && "bg-bruma/50")}
                  >
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full",
                        r.channel === "whatsapp" ? "bg-emerald-100 text-emerald-700" : "bg-bruma text-senal-oscuro",
                      )}
                    >
                      {r.channel === "whatsapp" ? <MessageCircle className="size-4" /> : <Mail className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{customer}</span>
                      <span className="block truncate text-xs text-gris">
                        {KIND_LABEL[r.kind]} · turno {relativeDay(ymdOf(startsAt))} {hora(startsAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-right font-mono text-[11px] text-gris">
                      {fechaCorta(ymdOf(r.scheduledFor))}
                      <br />
                      {hora(r.scheduledFor)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        {selected && (
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <p className="mb-2 text-xs text-gris">
              {tab === "programados" ? "Se enviará" : "Enviado"} el {fechaCorta(ymdOf(selected.r.scheduledFor))} a las {hora(selected.r.scheduledFor)}
            </p>
            <MessagePreview
              channel={selected.r.channel}
              body={selected.r.body}
              to={selected.r.channel === "whatsapp" ? prettyPhone(selected.r.to) : selected.r.to}
              time={hora(selected.r.scheduledFor)}
            />
            <Link href={`/panel/turnos/${selected.apptId}`} className="mt-3 inline-block text-sm font-medium text-senal hover:underline">
              Ver el turno →
            </Link>
          </aside>
        )}
      </div>
    </>
  );
}
