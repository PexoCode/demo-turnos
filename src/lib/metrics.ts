import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { addDays, atLocal, mondayOf, todayYmd, weekday } from "./time";

export async function getMetrics() {
  const today = todayYmd();
  const now = new Date();
  const monthStart = today.slice(0, 8) + "01";
  const [y, m] = today.split("-").map(Number);
  const prevMonthStart = m === 1 ? `${y - 1}-12-01` : `${y}-${String(m - 1).padStart(2, "0")}-01`;
  const dayOfMonth = Number(today.slice(8));
  const prevSamePoint = addDays(prevMonthStart, dayOfMonth); // mismo tramo del mes anterior
  const d30 = atLocal(addDays(today, -30), 0);
  const week0 = mondayOf(today);
  const week1 = addDays(week0, 7);

  const [kpi] = await db.execute<{
    hoy: number;
    hoy_atendidos: number;
    hoy_pendientes: number;
    ingresos_mes: number;
    ingresos_prev: number;
    ausentes_30: number;
    cerrados_30: number;
    online_30: number;
    total_30: number;
    clientes_nuevos_30: number;
  }>(sql`
    select
      count(*) filter (where starts_at >= ${(atLocal(today, 0)).toISOString()} and starts_at < ${(atLocal(addDays(today, 1), 0)).toISOString()} and status <> 'cancelado')::int as hoy,
      count(*) filter (where starts_at >= ${(atLocal(today, 0)).toISOString()} and starts_at < ${(atLocal(addDays(today, 1), 0)).toISOString()} and status = 'completado')::int as hoy_atendidos,
      count(*) filter (where starts_at >= ${(atLocal(today, 0)).toISOString()} and starts_at < ${(atLocal(addDays(today, 1), 0)).toISOString()} and status = 'pendiente')::int as hoy_pendientes,
      coalesce(sum(price) filter (where status = 'completado' and starts_at >= ${(atLocal(monthStart, 0)).toISOString()} and starts_at < ${(now).toISOString()}), 0)::int as ingresos_mes,
      coalesce(sum(price) filter (where status = 'completado' and starts_at >= ${(atLocal(prevMonthStart, 0)).toISOString()} and starts_at < ${(atLocal(prevSamePoint, 0)).toISOString()}), 0)::int as ingresos_prev,
      count(*) filter (where status = 'ausente' and starts_at >= ${(d30).toISOString()})::int as ausentes_30,
      count(*) filter (where status in ('ausente','completado') and starts_at >= ${(d30).toISOString()})::int as cerrados_30,
      count(*) filter (where source = 'online' and created_at >= ${(d30).toISOString()})::int as online_30,
      count(*) filter (where created_at >= ${(d30).toISOString()})::int as total_30,
      (select count(*) from customers c where c.created_at >= ${(d30).toISOString()})::int as clientes_nuevos_30
    from appointments`);

  const perDay = await db.execute<{ d: string; n: number; ingresos: number }>(sql`
    select to_char(starts_at at time zone 'America/Montevideo', 'YYYY-MM-DD') as d,
           count(*) filter (where status = 'completado')::int as n,
           coalesce(sum(price) filter (where status = 'completado'), 0)::int as ingresos
    from appointments
    where starts_at >= ${(atLocal(addDays(today, -27), 0)).toISOString()} and starts_at < ${(atLocal(today, 0)).toISOString()}
    group by 1 order by 1`);
  const byDay = new Map(perDay.map((r) => [r.d, r]));
  const days = Array.from({ length: 27 }, (_, i) => addDays(today, -27 + i))
    .filter((d) => weekday(d) !== 0)
    .map((d) => ({ ymd: d, n: byDay.get(d)?.n ?? 0, ingresos: byDay.get(d)?.ingresos ?? 0 }));

  const topServices = await db.execute<{ name: string; n: number; ingresos: number }>(sql`
    select s.name, count(*)::int as n, coalesce(sum(a.price), 0)::int as ingresos
    from appointments a join services s on s.id = a.service_id
    where a.status = 'completado' and a.starts_at >= ${(d30).toISOString()}
    group by s.name order by n desc limit 6`);

  const profs = await db.execute<{ id: number; name: string; color: string; work_days: number[]; start_min: number; end_min: number; booked: number }>(sql`
    select p.id, p.name, p.color, p.work_days, p.start_min, p.end_min,
      coalesce((select sum(extract(epoch from (a.ends_at - a.starts_at)) / 60) from appointments a
        where a.professional_id = p.id and a.status <> 'cancelado'
          and a.starts_at >= ${(atLocal(week0, 0)).toISOString()} and a.starts_at < ${(atLocal(week1, 0)).toISOString()}), 0)::int as booked
    from professionals p where p.active order by p.id`);
  const occupancy = profs.map((p) => {
    const available = Array.from({ length: 7 }, (_, i) => addDays(week0, i)).filter((d) => p.work_days.includes(weekday(d))).length * (p.end_min - p.start_min);
    return { id: p.id, name: p.name, color: p.color, rate: available ? p.booked / available : 0, booked: p.booked, available };
  });
  const totalAvail = occupancy.reduce((a, o) => a + o.available, 0);
  const totalBooked = occupancy.reduce((a, o) => a + o.booked, 0);

  return {
    today,
    kpi,
    days,
    topServices,
    occupancy,
    weekOccupancy: totalAvail ? totalBooked / totalAvail : 0,
  };
}
