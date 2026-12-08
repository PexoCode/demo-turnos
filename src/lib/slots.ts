import "server-only";
import { and, eq, gte, lt, ne, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { addDays, atLocal, minutesOf, weekday, todayYmd } from "./time";

export const BOOKING_WINDOW_DAYS = 21;
const MIN_NOTICE_MIN = 30;

type Prof = { id: number; workDays: number[]; startMin: number; endMin: number };
type Busy = { professionalId: number; startsAt: Date; endsAt: Date };

/** Horarios libres de un día para un servicio, por profesional. Función pura. */
export function computeSlots(
  ymd: string,
  duration: number,
  profs: Prof[],
  busy: Busy[],
  step: number,
  now: Date,
): Map<number, number[]> {
  const wd = weekday(ymd);
  const out = new Map<number, number[]>();
  const earliest = now.getTime() + MIN_NOTICE_MIN * 60_000;
  for (const p of profs) {
    if (!p.workDays.includes(wd)) continue;
    const mine = busy
      .filter((b) => b.professionalId === p.id)
      .map((b) => [b.startsAt.getTime(), b.endsAt.getTime()] as const);
    const free: number[] = [];
    for (let m = p.startMin; m + duration <= p.endMin; m += step) {
      const s = atLocal(ymd, m).getTime();
      const e = s + duration * 60_000;
      if (s < earliest) continue;
      if (mine.some(([bs, be]) => s < be && e > bs)) continue;
      free.push(m);
    }
    if (free.length) out.set(p.id, free);
  }
  return out;
}

export async function professionalsFor(serviceId: number, professionalId?: number | null) {
  const rows = await db
    .select({
      id: schema.professionals.id,
      name: schema.professionals.name,
      workDays: schema.professionals.workDays,
      startMin: schema.professionals.startMin,
      endMin: schema.professionals.endMin,
    })
    .from(schema.professionals)
    .innerJoin(schema.professionalServices, eq(schema.professionalServices.professionalId, schema.professionals.id))
    .where(
      and(
        eq(schema.professionalServices.serviceId, serviceId),
        eq(schema.professionals.active, true),
        professionalId ? eq(schema.professionals.id, professionalId) : undefined,
      ),
    );
  return rows;
}

async function busyBetween(profIds: number[], from: Date, to: Date, excludeId?: number) {
  if (profIds.length === 0) return [];
  return db
    .select({
      professionalId: schema.appointments.professionalId,
      startsAt: schema.appointments.startsAt,
      endsAt: schema.appointments.endsAt,
    })
    .from(schema.appointments)
    .where(
      and(
        inArray(schema.appointments.professionalId, profIds),
        ne(schema.appointments.status, "cancelado"),
        lt(schema.appointments.startsAt, to),
        gte(schema.appointments.endsAt, from),
        excludeId ? ne(schema.appointments.id, excludeId) : undefined,
      ),
    );
}

export async function getService(serviceId: number) {
  const [s] = await db.select().from(schema.services).where(eq(schema.services.id, serviceId));
  return s ?? null;
}

/** Horarios libres de un día: cada hora con los profesionales que la tienen libre. */
export async function slotsForDay(serviceId: number, professionalId: number | null, ymd: string, step = 30) {
  const service = await getService(serviceId);
  if (!service || !service.active) return [];
  const profs = await professionalsFor(serviceId, professionalId);
  const busy = await busyBetween(profs.map((p) => p.id), atLocal(ymd, 0), atLocal(addDays(ymd, 1), 0));
  const map = computeSlots(ymd, service.durationMin, profs, busy, step, new Date());
  const byTime = new Map<number, number[]>();
  for (const [pid, times] of map) for (const t of times) byTime.set(t, [...(byTime.get(t) ?? []), pid]);
  return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([minutes, professionalIds]) => ({ minutes, professionalIds }));
}

/** Cantidad de horarios libres por día, para los próximos días. */
export async function availabilityByDay(serviceId: number, professionalId: number | null, days = BOOKING_WINDOW_DAYS) {
  const service = await getService(serviceId);
  if (!service || !service.active) return [];
  const profs = await professionalsFor(serviceId, professionalId);
  const today = todayYmd();
  const end = addDays(today, days);
  const busy = await busyBetween(profs.map((p) => p.id), atLocal(today, 0), atLocal(end, 0));
  const now = new Date();
  const out: { ymd: string; free: number; open: boolean }[] = [];
  for (let i = 0; i < days; i++) {
    const ymd = addDays(today, i);
    const open = profs.some((p) => p.workDays.includes(weekday(ymd)));
    const map = computeSlots(ymd, service.durationMin, profs, busy, 30, now);
    const times = new Set<number>();
    for (const t of map.values()) t.forEach((x) => times.add(x));
    out.push({ ymd, free: times.size, open });
  }
  return out;
}

/** Comprueba que el horario siga libre (se usa dentro de la transacción al reservar). */
export function fitsSchedule(p: Prof, start: Date, duration: number) {
  const ymdMin = minutesOf(start);
  return ymdMin >= p.startMin && ymdMin + duration <= p.endMin;
}

export { busyBetween };
