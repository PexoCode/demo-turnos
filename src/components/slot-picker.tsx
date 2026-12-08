"use client";

import { useEffect, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fetchDays, fetchSlots } from "@/actions/public";
import { DIAS_CORTOS, hhmm, weekday } from "@/lib/time";
import { cn } from "./ui";

type Day = { ymd: string; free: number; open: boolean };
type Slot = { minutes: number; professionalIds: number[] };

/** Elige día y hora libres para un servicio (y profesional opcional). */
export function SlotPicker({
  serviceId,
  professionalId,
  value,
  onChange,
  accent = "malva",
  step = 30,
}: {
  serviceId: number;
  professionalId: number | null;
  value: { ymd: string; minutes: number } | null;
  onChange: (v: { ymd: string; minutes: number } | null, ymd: string | null) => void;
  accent?: "malva" | "senal";
  step?: 15 | 30;
}) {
  const [days, setDays] = useState<Day[] | null>(null);
  const [ymd, setYmd] = useState<string | null>(value?.ymd ?? null);
  const [loaded, setLoaded] = useState<{ key: string; slots: Slot[] } | null>(null);
  const [loadingDays, startDays] = useTransition();
  const [loadingSlots, startSlots] = useTransition();
  const [page, setPage] = useState(0);

  useEffect(() => {
    startDays(async () => {
      const d = await fetchDays(serviceId, professionalId);
      setDays(d);
      const first = d.find((x) => x.free > 0);
      setYmd((cur) => (cur && d.some((x) => x.ymd === cur && x.free > 0) ? cur : first?.ymd ?? null));
      setPage(0);
    });
  }, [serviceId, professionalId]);

  useEffect(() => {
    if (!ymd) return;
    const key = `${serviceId}-${professionalId}-${ymd}-${step}`;
    startSlots(async () => {
      const slots = await fetchSlots(serviceId, professionalId, ymd, step);
      setLoaded({ key, slots });
    });
  }, [serviceId, professionalId, ymd, step]);

  const slots = loaded && loaded.key === `${serviceId}-${professionalId}-${ymd}-${step}` ? loaded.slots : null;
  const on = accent === "malva" ? "border-malva bg-malva text-white" : "border-senal bg-senal text-white";
  const hover = accent === "malva" ? "hover:border-malva" : "hover:border-senal";
  const perPage = 7;
  const visible = days?.slice(page * perPage, page * perPage + perPage) ?? [];
  const pages = days ? Math.ceil(days.length / perPage) : 0;

  const groups = slots
    ? [
        { label: "Mañana", items: slots.filter((s) => s.minutes < 13 * 60) },
        { label: "Tarde", items: slots.filter((s) => s.minutes >= 13 * 60) },
      ].filter((g) => g.items.length)
    : [];

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium">Día</span>
          <div className="flex gap-1">
            <button
              type="button"
              className="rounded-md p-1.5 text-gris hover:bg-bruma/60 disabled:opacity-30"
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 0}
              aria-label="Semana anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              className="rounded-md p-1.5 text-gris hover:bg-bruma/60 disabled:opacity-30"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pages - 1}
              aria-label="Semana siguiente"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
        <div className={cn("grid grid-cols-7 gap-1.5 sm:gap-2", loadingDays && "opacity-50")}>
          {(days ? visible : Array.from({ length: 7 }, () => null)).map((d, i) => {
            if (!d) return <div key={i} className="h-[68px] animate-pulse rounded-lg bg-linea/60" />;
            const dd = Number(d.ymd.slice(8));
            const disabled = d.free === 0;
            const selected = d.ymd === ymd;
            return (
              <button
                key={d.ymd}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setYmd(d.ymd);
                  onChange(null, d.ymd);
                }}
                className={cn(
                  "flex h-[68px] flex-col items-center justify-center rounded-lg border text-center transition",
                  selected ? on : cn("border-linea bg-white", hover),
                  disabled && "cursor-not-allowed border-dashed bg-transparent opacity-45",
                )}
              >
                <span className="text-[11px] uppercase tracking-wide opacity-75">{DIAS_CORTOS[weekday(d.ymd)]}</span>
                <span className="font-display text-lg font-bold leading-none">{dd}</span>
                <span className="text-[10px] opacity-70">{!d.open ? "cerrado" : disabled ? "completo" : `${d.free} libres`}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className="mb-2 block text-sm font-medium">Hora</span>
        {!ymd ? (
          <p className="text-sm text-gris">{days ? "No hay horarios libres en las próximas semanas." : "Buscando días…"}</p>
        ) : loadingSlots || !slots ? (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="h-10 animate-pulse rounded-lg bg-linea/60" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <p className="text-sm text-gris">Ese día ya no quedan horarios. Probá con otro.</p>
        ) : (
          <div className="space-y-3">
            {groups.map((g) => (
              <div key={g.label}>
                <p className="mb-1.5 text-xs uppercase tracking-wide text-gris">{g.label}</p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {g.items.map((s) => {
                    const selected = value?.ymd === ymd && value.minutes === s.minutes;
                    return (
                      <button
                        key={s.minutes}
                        type="button"
                        onClick={() => onChange({ ymd, minutes: s.minutes }, ymd)}
                        className={cn(
                          "h-10 rounded-lg border font-mono text-sm tabular transition",
                          selected ? on : cn("border-linea bg-white", hover),
                        )}
                      >
                        {hhmm(s.minutes)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
