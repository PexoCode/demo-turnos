import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, CheckCircle2, XCircle } from "lucide-react";
import { DemoBanner } from "@/components/demo-banner";
import { PublicFooter, PublicHeader } from "@/components/public-header";
import { MessagePreview } from "@/components/message-preview";
import { Button, LinkButton, StatusBadge } from "@/components/ui";
import { getAppointmentByCode, getReminders } from "@/lib/queries";
import { cancelByCode } from "@/actions/public";
import { BUSINESS } from "@/lib/business";
import { duracion, fechaLarga, hora, relativeDay, ymdOf } from "@/lib/time";
import { pesos, prettyPhone } from "@/lib/format";
import { KIND_LABEL } from "@/lib/messages";

export const metadata: Metadata = { title: "Tu reserva" };

export default async function ReservaPage({ params, searchParams }: PageProps<"/reserva/[code]">) {
  const { code } = await params;
  const sp = await searchParams;
  const a = await getAppointmentByCode(code);
  if (!a) notFound();
  const reminders = await getReminders(a.id);
  const now = new Date();
  const isNew = sp.nueva === "1";
  const cancelled = a.status === "cancelado";
  const canCancel = !cancelled && a.startsAt > now && a.status !== "completado";
  const ymd = ymdOf(a.startsAt);

  return (
    <>
      <DemoBanner />
      <PublicHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            {cancelled ? (
              <div className="flex items-center gap-3 text-stone-600">
                <XCircle className="size-8" />
                <h1 className="font-display text-3xl font-bold tracking-tight">Turno cancelado</h1>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-emerald-700">
                <CheckCircle2 className="size-8" />
                <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">
                  {isNew ? "¡Listo, tu turno quedó agendado!" : "Tu turno"}
                </h1>
              </div>
            )}
            <p className="mt-2 text-gris">
              Código de reserva <span className="font-mono font-medium text-tinta">{a.code}</span>. Guardalo por si querés cancelar.
            </p>

            <div className="mt-6 rounded-2xl border border-linea bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-malva">{relativeDay(ymd)}</p>
                  <p className="mt-1 font-display text-2xl font-bold first-letter:uppercase">
                    {fechaLarga(ymd)}, {hora(a.startsAt)}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                <Item label="Servicio" value={`${a.service} · ${duracion(a.duration)}`} />
                <Item label="Profesional" value={a.professional} />
                <Item label="Dónde" value={`${BUSINESS.name}, ${BUSINESS.address}`} />
                <Item label="Precio" value={`${pesos(a.price)} · se paga en el local`} />
                <Item label="A nombre de" value={`${a.customer} · ${prettyPhone(a.phone)}`} />
              </dl>
              {canCancel && (
                <form action={cancelByCode} className="mt-6 border-t border-linea pt-5">
                  <input type="hidden" name="code" value={a.code} />
                  <Button variant="danger" size="sm">
                    Cancelar este turno
                  </Button>
                  <span className="ml-3 text-xs text-gris">El horario queda libre para otra persona.</span>
                </form>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-dashed border-senal/40 bg-bruma/40 p-5 text-sm">
              <p className="font-medium">Ahora mirá el otro lado</p>
              <p className="mt-1 text-tinta/75">
                Entrá al panel como la dueña del local: tu turno ya aparece en la agenda, con los mensajes programados.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <LinkButton href="/login" size="sm">
                  Ver el panel del negocio
                </LinkButton>
                <LinkButton href="/reservar" variant="secondary" size="sm">
                  <CalendarCheck className="size-4" /> Reservar otro
                </LinkButton>
              </div>
            </div>
          </div>

          <aside>
            <p className="font-display font-bold">Lo que te llega al celular</p>
            <p className="mt-1 mb-4 text-sm text-gris">
              Simulado: en la demo no se envía nada. En un sistema real sale por WhatsApp o correo.
            </p>
            <div className="space-y-4">
              {reminders.map((r) => {
                const sent = r.scheduledFor <= now;
                return (
                  <div key={r.id}>
                    <p className="mb-1.5 flex items-center justify-between text-xs text-gris">
                      <span className="font-medium text-tinta">{KIND_LABEL[r.kind]}</span>
                      <span>
                        {r.skipped
                          ? "No se envía"
                          : sent
                            ? `Enviado ${relativeDay(ymdOf(r.scheduledFor))} ${hora(r.scheduledFor)}`
                            : `Se envía ${relativeDay(ymdOf(r.scheduledFor))} ${hora(r.scheduledFor)}`}
                      </span>
                    </p>
                    <MessagePreview
                      channel={r.channel}
                      body={r.body}
                      time={hora(r.scheduledFor)}
                      className={r.skipped ? "opacity-50" : sent ? "" : "opacity-80"}
                    />
                  </div>
                );
              })}
            </div>
            <p className="mt-6 text-xs text-gris">
              <Link href="/" className="hover:underline">
                ← Volver a {BUSINESS.name}
              </Link>
            </p>
          </aside>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gris">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}
