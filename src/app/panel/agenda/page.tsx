import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Globe, Phone, Plus, Store } from "lucide-react";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { appointmentsBetween, type AgendaItem } from "@/lib/agenda";
import { goToDate } from "@/actions/panel";
import { Card, LinkButton, PageHeader, STATUS_LABEL, StatusBadge, buttonClass, cn } from "@/components/ui";
import { Flash } from "@/components/flash";
import { DIAS_CORTOS, addDays, atLocal, fechaLarga, hhmm, hora, isYmd, minutesOf, mondayOf, todayYmd, weekday, ymdOf } from "@/lib/time";
import { pesos } from "@/lib/format";

export const metadata: Metadata = { title: "Agenda" };

const PX_PER_MIN = 1.3;
type Prof = typeof schema.professionals.$inferSelect;

export default async function AgendaPage({ searchParams }: PageProps<"/panel/agenda">) {
  const user = await requireUser();
  const sp = await searchParams;
  const today = todayYmd();
  const fecha = isYmd(sp.fecha) ? sp.fecha : today;
  const vista = sp.vista === "semana" ? "semana" : "dia";
  const isAdmin = user.role === "admin";

  const allProfs = await db.select().from(schema.professionals).where(eq(schema.professionals.active, true)).orderBy(asc(schema.professionals.id));
  const wantedProf = isAdmin ? Number(sp.prof) || null : user.professionalId;
  const profs = wantedProf ? allProfs.filter((p) => p.id === wantedProf) : allProfs;

  const from = vista === "dia" ? fecha : mondayOf(fecha);
  const days = vista === "dia" ? [fecha] : Array.from({ length: 7 }, (_, i) => addDays(from, i)).filter((d) => weekday(d) !== 0 || profs.some((p) => p.workDays.includes(0)));
  const items = await appointmentsBetween(atLocal(from, 0), atLocal(addDays(days.at(-1)!, 1), 0), wantedProf);

  const gridStart = Math.min(...profs.map((p) => p.startMin), 9 * 60);
  const gridEnd = Math.max(...profs.map((p) => p.endMin), 19 * 60);
  const live = items.filter((i) => i.status !== "cancelado");
  const cancelled = items.filter((i) => i.status === "cancelado");

  const step = vista === "dia" ? 1 : 7;
  const link = (f: string, v = vista) => {
    const p = new URLSearchParams({ vista: v, fecha: f });
    if (isAdmin && wantedProf) p.set("prof", String(wantedProf));
    return `/panel/agenda?${p}`;
  };
  const profLink = (id: number | null) => {
    const p = new URLSearchParams({ vista, fecha });
    if (id) p.set("prof", String(id));
    return `/panel/agenda?${p}`;
  };

  // Resumen del período
  const workedMin = days.reduce(
    (acc, d) => acc + profs.filter((p) => p.workDays.includes(weekday(d))).reduce((a, p) => a + p.endMin - p.startMin, 0),
    0,
  );
  const bookedMin = live.reduce((a, i) => a + (i.endsAt.getTime() - i.startsAt.getTime()) / 60_000, 0);
  const revenue = live.filter((i) => i.status !== "ausente").reduce((a, i) => a + i.price, 0);
  const pendientes = live.filter((i) => i.status === "pendiente").length;

  const title =
    vista === "dia"
      ? fechaLarga(fecha)
      : `Semana del ${Number(from.slice(8))}/${Number(from.slice(5, 7))} al ${Number(days.at(-1)!.slice(8))}/${Number(days.at(-1)!.slice(5, 7))}`;

  return (
    <>
      <Flash ok={sp.ok} error={sp.error} />
      <PageHeader
        title={isAdmin ? "Agenda" : "Mi agenda"}
        subtitle={<span className="first-letter:uppercase">{title}{fecha === today && vista === "dia" ? " · hoy" : ""}</span>}
        actions={
          <LinkButton href={`/panel/turnos/nuevo?fecha=${fecha}${wantedProf ? `&prof=${wantedProf}` : ""}`}>
            <Plus className="size-4" /> Nuevo turno
          </LinkButton>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg border border-linea bg-white">
          <Link href={link(addDays(fecha, -step))} className="p-2 text-gris hover:text-tinta" aria-label="Anterior">
            <ChevronLeft className="size-4" />
          </Link>
          <Link href={link(today)} className="px-2 text-sm font-medium hover:text-senal">
            Hoy
          </Link>
          <Link href={link(addDays(fecha, step))} className="p-2 text-gris hover:text-tinta" aria-label="Siguiente">
            <ChevronRight className="size-4" />
          </Link>
        </div>
        <form action={goToDate} className="flex items-center gap-2">
          <input type="hidden" name="vista" value={vista} />
          {wantedProf && isAdmin && <input type="hidden" name="prof" value={wantedProf} />}
          <input
            type="date"
            name="fecha"
            defaultValue={fecha}
            className="h-9 rounded-lg border border-linea bg-white px-2 text-sm"
            aria-label="Ir a la fecha"
          />
          <button className={buttonClass("secondary", "sm")}>Ir</button>
        </form>
        <div className="flex rounded-lg border border-linea bg-white p-0.5 text-sm">
          {(["dia", "semana"] as const).map((v) => (
            <Link
              key={v}
              href={link(fecha, v)}
              className={cn("rounded-md px-3 py-1", vista === v ? "bg-tinta text-white" : "text-gris hover:text-tinta")}
            >
              {v === "dia" ? "Día" : "Semana"}
            </Link>
          ))}
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-1.5 lg:ml-auto">
            <Link
              href={profLink(null)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                !wantedProf ? "border-tinta bg-tinta text-white" : "border-linea bg-white text-gris hover:text-tinta",
              )}
            >
              Todo el equipo
            </Link>
            {allProfs.map((p) => (
              <Link
                key={p.id}
                href={profLink(p.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
                  wantedProf === p.id ? "border-tinta bg-tinta text-white" : "border-linea bg-white text-gris hover:text-tinta",
                )}
              >
                <span className="size-2 rounded-full" style={{ background: p.color }} />
                {p.name.split(" ")[0]}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Mini label="Turnos" value={String(live.length)} />
        <Mini label="Ocupación" value={workedMin ? `${Math.round((bookedMin / workedMin) * 100)} %` : "—"} />
        <Mini label="Sin confirmar" value={String(pendientes)} warn={pendientes > 0} />
        <Mini label="Ingresos previstos" value={pesos(revenue)} />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          {vista === "dia" ? (
            <DayGrid ymd={fecha} profs={profs} items={live} gridStart={gridStart} gridEnd={gridEnd} />
          ) : (
            <WeekGrid days={days} profs={profs} items={live} gridStart={gridStart} gridEnd={gridEnd} today={today} link={link} />
          )}
        </div>
      </Card>

      {vista === "semana" && profs.length > 1 && (
        <p className="mt-3 text-xs text-gris">
          Cada columna de color es una profesional. Pasá el mouse por un turno para ver el detalle, o elegí una profesional arriba para ver los nombres.
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gris">
        <span className="flex items-center gap-1.5"><Globe className="size-3.5" /> Reserva online</span>
        <span className="flex items-center gap-1.5"><Phone className="size-3.5" /> Por teléfono</span>
        <span className="flex items-center gap-1.5"><Store className="size-3.5" /> En el local</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm border border-dashed border-amber-500 bg-amber-50" /> {STATUS_LABEL.pendiente}</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm bg-stone-200" /> Atendido o no vino</span>
      </div>

      {cancelled.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-gris">Cancelados en este período ({cancelled.length})</summary>
          <ul className="mt-2 divide-y divide-linea rounded-xl border border-linea bg-white text-sm">
            {cancelled.map((c) => (
              <li key={c.id}>
                <Link href={`/panel/turnos/${c.id}`} className="flex items-center gap-3 px-4 py-2 hover:bg-papel">
                  <span className="w-28 font-mono text-xs text-gris">
                    {vista === "semana" && `${DIAS_CORTOS[weekday(ymdOf(c.startsAt))]} `}
                    {hora(c.startsAt)}
                  </span>
                  <span className="flex-1 line-through decoration-stone-400">{c.customer} · {c.service}</span>
                  <StatusBadge status={c.status} />
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function Mini({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-linea bg-white px-4 py-3">
      <p className="text-xs text-gris">{label}</p>
      <p className={cn("font-display text-xl font-bold tabular", warn && "text-amber-700")}>{value}</p>
    </div>
  );
}

function hours(gridStart: number, gridEnd: number) {
  const out: number[] = [];
  for (let m = Math.ceil(gridStart / 60) * 60; m < gridEnd; m += 60) out.push(m);
  return out;
}

function TimeColumn({ gridStart, gridEnd }: { gridStart: number; gridEnd: number }) {
  return (
    <div className="relative w-14 shrink-0 border-r border-linea" style={{ height: (gridEnd - gridStart) * PX_PER_MIN }}>
      {hours(gridStart, gridEnd).map((m) => (
        <span key={m} className="absolute right-2 -translate-y-1/2 font-mono text-[11px] text-gris" style={{ top: (m - gridStart) * PX_PER_MIN }}>
          {hhmm(m)}
        </span>
      ))}
    </div>
  );
}

function HourLines({ gridStart, gridEnd }: { gridStart: number; gridEnd: number }) {
  return (
    <>
      {hours(gridStart, gridEnd).map((m) => (
        <div key={m} className="absolute inset-x-0 border-t border-linea/70" style={{ top: (m - gridStart) * PX_PER_MIN }} />
      ))}
      {hours(gridStart, gridEnd).map((m) => (
        <div key={`h${m}`} className="absolute inset-x-0 border-t border-dashed border-linea/40" style={{ top: (m + 30 - gridStart) * PX_PER_MIN }} />
      ))}
    </>
  );
}

function OffHours({ prof, ymd, gridStart, gridEnd }: { prof: Prof; ymd: string; gridStart: number; gridEnd: number }) {
  const works = prof.workDays.includes(weekday(ymd));
  const hatch = "repeating-linear-gradient(135deg, transparent 0 6px, rgba(20,22,43,0.05) 6px 7px)";
  if (!works) return <div className="absolute inset-0" style={{ background: hatch }} />;
  return (
    <>
      {prof.startMin > gridStart && <div className="absolute inset-x-0 top-0" style={{ height: (prof.startMin - gridStart) * PX_PER_MIN, background: hatch }} />}
      {prof.endMin < gridEnd && <div className="absolute inset-x-0 bottom-0" style={{ height: (gridEnd - prof.endMin) * PX_PER_MIN, background: hatch }} />}
    </>
  );
}

function NowLine({ ymd, gridStart, gridEnd }: { ymd: string; gridStart: number; gridEnd: number }) {
  const now = new Date();
  if (ymdOf(now) !== ymd) return null;
  const m = minutesOf(now);
  if (m < gridStart || m > gridEnd) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: (m - gridStart) * PX_PER_MIN }}>
      <span className="-ml-1 size-2 rounded-full bg-red-500" />
      <span className="h-px flex-1 bg-red-500" />
    </div>
  );
}

const SourceIcon = ({ s }: { s: AgendaItem["source"] }) =>
  s === "online" ? <Globe className="size-3 shrink-0" /> : s === "telefono" ? <Phone className="size-3 shrink-0" /> : <Store className="size-3 shrink-0" />;

function Block({ item, color, gridStart, compact }: { item: AgendaItem; color: string; gridStart: number; compact?: boolean }) {
  const start = minutesOf(item.startsAt);
  const dur = (item.endsAt.getTime() - item.startsAt.getTime()) / 60_000;
  const done = item.status === "completado" || item.status === "ausente";
  const pending = item.status === "pendiente";
  return (
    <Link
      href={`/panel/turnos/${item.id}`}
      title={`${hora(item.startsAt)}–${hora(item.endsAt)} · ${item.customer} · ${item.service} · ${STATUS_LABEL[item.status]}`}
      className={cn(
        compact ? "absolute inset-x-px" : "absolute inset-x-1",
        "overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-[11px] leading-tight shadow-[0_0_0_2px_white] transition hover:z-20 hover:shadow-md",
        pending && "border border-l-[3px] border-dashed border-amber-500",
        done && "opacity-60 saturate-50",
        item.status === "ausente" && "line-through",
      )}
      style={{
        top: (start - gridStart) * PX_PER_MIN + 1,
        height: Math.max(dur * PX_PER_MIN - 2, 16),
        borderLeftColor: color,
        background: `color-mix(in srgb, ${color} 12%, white)`,
      }}
    >
      {!compact && (
        <>
          <span className="flex items-center gap-1 font-mono text-[10px] text-tinta/70">
            {hora(item.startsAt)}
            <SourceIcon s={item.source} />
          </span>
          <span className="block truncate font-medium text-tinta">{item.customer}</span>
          {dur >= 45 && <span className="block truncate text-tinta/70">{item.service}</span>}
        </>
      )}
    </Link>
  );
}

function DayGrid({ ymd, profs, items, gridStart, gridEnd }: { ymd: string; profs: Prof[]; items: AgendaItem[]; gridStart: number; gridEnd: number }) {
  const h = (gridEnd - gridStart) * PX_PER_MIN;
  return (
    <div style={{ minWidth: 56 + profs.length * 170 }}>
      <div className="flex border-b border-linea bg-papel/60">
        <div className="w-14 shrink-0" />
        {profs.map((p) => {
          const n = items.filter((i) => i.professionalId === p.id).length;
          return (
            <div key={p.id} className="flex flex-1 items-center gap-2 border-l border-linea px-3 py-2.5 first:border-l-0">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className="truncate text-sm font-medium">{p.name}</span>
              <span className="ml-auto text-xs text-gris">{p.workDays.includes(weekday(ymd)) ? `${n} turnos` : "No trabaja"}</span>
            </div>
          );
        })}
      </div>
      <div className="flex py-3">
        <TimeColumn gridStart={gridStart} gridEnd={gridEnd} />
        {profs.map((p) => (
          <div key={p.id} className="relative flex-1 border-l border-linea first:border-l-0" style={{ height: h }}>
            <OffHours prof={p} ymd={ymd} gridStart={gridStart} gridEnd={gridEnd} />
            <HourLines gridStart={gridStart} gridEnd={gridEnd} />
            <NowLine ymd={ymd} gridStart={gridStart} gridEnd={gridEnd} />
            {items
              .filter((i) => i.professionalId === p.id)
              .map((i) => (
                <Block key={i.id} item={i} color={p.color} gridStart={gridStart} />
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function WeekGrid({
  days,
  profs,
  items,
  gridStart,
  gridEnd,
  today,
  link,
}: {
  days: string[];
  profs: Prof[];
  items: AgendaItem[];
  gridStart: number;
  gridEnd: number;
  today: string;
  link: (f: string, v?: "dia" | "semana") => string;
}) {
  const h = (gridEnd - gridStart) * PX_PER_MIN;
  const single = profs.length === 1;
  return (
    <div style={{ minWidth: 56 + days.length * (single ? 130 : 150) }}>
      <div className="flex border-b border-linea bg-papel/60">
        <div className="w-14 shrink-0" />
        {days.map((d) => (
          <Link
            key={d}
            href={link(d, "dia")}
            className={cn("flex-1 border-l border-linea px-2 py-2 text-center hover:bg-bruma/40", d === today && "bg-bruma/60")}
          >
            <span className="block text-[11px] uppercase tracking-wide text-gris">{DIAS_CORTOS[weekday(d)]}</span>
            <span className={cn("font-display text-lg font-bold", d === today && "text-senal")}>{Number(d.slice(8))}</span>
            <span className="block text-[11px] text-gris">{items.filter((i) => ymdOf(i.startsAt) === d).length} turnos</span>
          </Link>
        ))}
      </div>
      <div className="flex py-3">
        <TimeColumn gridStart={gridStart} gridEnd={gridEnd} />
        {days.map((d) => (
          <div key={d} className="relative flex flex-1 border-l border-linea" style={{ height: h }}>
            {profs.map((p) => (
              <div key={p.id} className="relative flex-1">
                <OffHours prof={p} ymd={d} gridStart={gridStart} gridEnd={gridEnd} />
              </div>
            ))}
            <div className="pointer-events-none absolute inset-0">
              <HourLines gridStart={gridStart} gridEnd={gridEnd} />
            </div>
            <div className="absolute inset-0 flex">
              {profs.map((p) => (
                <div key={p.id} className="relative flex-1">
                  {items
                    .filter((i) => i.professionalId === p.id && ymdOf(i.startsAt) === d)
                    .map((i) => (
                      <Block key={i.id} item={i} color={p.color} gridStart={gridStart} compact={!single} />
                    ))}
                </div>
              ))}
            </div>
            <NowLine ymd={d} gridStart={gridStart} gridEnd={gridEnd} />
          </div>
        ))}
      </div>
    </div>
  );
}
