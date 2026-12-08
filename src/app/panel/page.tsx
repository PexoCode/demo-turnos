import type { Metadata } from "next";
import Link from "next/link";
import { RotateCcw, TrendingDown, TrendingUp } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getMetrics } from "@/lib/metrics";
import { appointmentsBetween } from "@/lib/agenda";
import { resetDemo } from "@/actions/panel";
import { Button, Card, CardHeader, LinkButton, PageHeader, StatusBadge, cn } from "@/components/ui";
import { Flash } from "@/components/flash";
import { addDays, atLocal, fechaLarga, hora, mesNombre, weekday } from "@/lib/time";
import { pct, pesos } from "@/lib/format";

export const metadata: Metadata = { title: "Resumen" };

export default async function ResumenPage({ searchParams }: PageProps<"/panel">) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const m = await getMetrics();
  const upcoming = (await appointmentsBetween(new Date(), atLocal(addDays(m.today, 1), 0))).filter((a) => a.status !== "cancelado");
  const { kpi } = m;
  const delta = kpi.ingresos_prev ? (kpi.ingresos_mes - kpi.ingresos_prev) / kpi.ingresos_prev : 0;
  const noShow = kpi.cerrados_30 ? kpi.ausentes_30 / kpi.cerrados_30 : 0;
  const online = kpi.total_30 ? kpi.online_30 / kpi.total_30 : 0;
  const maxDay = Math.max(...m.days.map((d) => d.n), 1);
  const maxSvc = Math.max(...m.topServices.map((s) => s.n), 1);

  return (
    <>
      <Flash ok={sp.ok} error={sp.error} />
      <PageHeader
        title={`Hola, ${user.name.split(" ")[0]}`}
        subtitle={<span className="first-letter:uppercase">{fechaLarga(m.today)}</span>}
        actions={
          <>
            <LinkButton href="/panel/agenda" variant="secondary">Ver agenda de hoy</LinkButton>
            <LinkButton href="/panel/turnos/nuevo">Nuevo turno</LinkButton>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Turnos hoy" value={String(kpi.hoy)} foot={`${kpi.hoy_atendidos} atendidos · ${kpi.hoy_pendientes} sin confirmar`} />
        <Kpi label="Ocupación de la semana" value={pct(m.weekOccupancy)} foot="Horas reservadas sobre horas de trabajo" />
        <Kpi
          label={`Ingresos de ${mesNombre(m.today).split(" ")[0]}`}
          value={pesos(kpi.ingresos_mes)}
          foot={
            kpi.ingresos_prev ? (
              <span className={cn("inline-flex items-center gap-1", delta >= 0 ? "text-emerald-700" : "text-peligro")}>
                {delta >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                {delta >= 0 ? "+" : ""}
                {Math.round(delta * 100)} % contra el mismo tramo del mes pasado
              </span>
            ) : (
              "Turnos atendidos en el mes"
            )
          }
        />
        <Kpi
          label="Ausentismo (30 días)"
          value={pct(noShow)}
          foot={`${kpi.ausentes_30} turnos sin aviso · ${pct(online)} reservó online`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Turnos atendidos por día" subtitle="Últimas 4 semanas (el local cierra los domingos)" />
          <div className="px-5 pt-6 pb-4">
            <div className="flex h-44 items-end gap-[2px]">
              {m.days.map((d) => (
                <div key={d.ymd} className="group relative flex h-full flex-1 flex-col justify-end">
                  <div
                    className="rounded-t-[4px] bg-senal transition-colors group-hover:bg-senal-oscuro"
                    style={{ height: `${(d.n / maxDay) * 100}%`, minHeight: d.n ? 2 : 0 }}
                  />
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-tinta px-2 py-1 text-xs text-white shadow group-hover:block">
                    <span className="first-letter:uppercase">{fechaLarga(d.ymd)}</span>
                    <br />
                    <b>{d.n}</b> turnos · {pesos(d.ingresos)}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-[2px] border-t border-linea pt-1.5">
              {m.days.map((d) => (
                <span key={d.ymd} className="flex-1 text-center font-mono text-[10px] text-gris">
                  {weekday(d.ymd) === 1 ? `${Number(d.ymd.slice(8))}/${Number(d.ymd.slice(5, 7))}` : ""}
                </span>
              ))}
            </div>
            <p className="mt-1 text-xs text-gris">Las etiquetas marcan cada lunes. Pasá el mouse por una barra para ver el detalle.</p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Ocupación por profesional" subtitle="Esta semana" />
          <ul className="space-y-4 p-5">
            {m.occupancy.map((o) => (
              <li key={o.id}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <Link href={`/panel/agenda?vista=semana&prof=${o.id}`} className="flex items-center gap-2 font-medium hover:text-senal">
                    <span className="size-2.5 rounded-full" style={{ background: o.color }} />
                    {o.name}
                  </Link>
                  <span className="font-mono tabular">{pct(o.rate)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-linea/70">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(o.rate, 1) * 100}%`, background: o.color }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Servicios más pedidos" subtitle="Atendidos en los últimos 30 días" />
          <ul className="space-y-3 p-5">
            {m.topServices.map((s) => (
              <li key={s.name} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate">{s.name}</span>
                <div className="h-5 rounded-r-[4px] bg-senal/85" style={{ width: `${(s.n / maxSvc) * 100}%` }} />
                <span className="w-28 text-right font-mono text-xs tabular text-gris">
                  <b className="text-tinta">{s.n}</b> · {pesos(s.ingresos)}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="Lo que queda de hoy"
            subtitle={`${upcoming.length} turnos`}
            action={<Link href="/panel/agenda" className="text-sm font-medium text-senal hover:underline">Agenda →</Link>}
          />
          {upcoming.length === 0 ? (
            <p className="p-5 text-sm text-gris">No quedan turnos por hoy.</p>
          ) : (
            <ul className="divide-y divide-linea">
              {upcoming.slice(0, 8).map((a) => (
                <li key={a.id}>
                  <Link href={`/panel/turnos/${a.id}`} className="flex items-center gap-3 px-5 py-2.5 text-sm hover:bg-papel">
                    <span className="w-12 font-mono text-xs">{hora(a.startsAt)}</span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{a.customer}</span> <span className="text-gris">· {a.service}</span>
                    </span>
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-linea p-4 text-sm text-gris">
        <span>
          ¿Probaste muchas cosas? Podés dejar la demo como nueva. También se reinicia sola cada noche.
        </span>
        <form action={resetDemo}>
          <Button variant="secondary" size="sm">
            <RotateCcw className="size-3.5" /> Restablecer datos de la demo
          </Button>
        </form>
      </div>
    </>
  );
}

function Kpi({ label, value, foot }: { label: string; value: string; foot: React.ReactNode }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-gris">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold tabular">{value}</p>
      <p className="mt-1 text-xs text-gris">{foot}</p>
    </Card>
  );
}
