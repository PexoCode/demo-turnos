import "server-only";
import { randomInt } from "node:crypto";
import { and, eq, gt, lt, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ApptSource } from "@/db/schema";
import { plannedReminders, renderMessage } from "./messages";
import { atLocal, minutesOf, weekday, ymdOf } from "./time";
import { isValidPhone, normalizePhone } from "./format";

export class BookingError extends Error {}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export type BookingInput = {
  serviceId: number;
  professionalId: number | null; // null = cualquiera disponible
  ymd: string;
  minutes: number;
  name: string;
  phone: string;
  email: string;
  notes: string;
  source: ApptSource;
  status: "pendiente" | "confirmado";
};

export async function createAppointment(input: BookingInput) {
  const name = input.name.trim().replace(/\s+/g, " ").slice(0, 80);
  const phone = normalizePhone(input.phone);
  const email = input.email.trim().toLowerCase().slice(0, 120) || null;
  if (name.length < 2) throw new BookingError("Escribí el nombre.");
  if (!isValidPhone(phone)) throw new BookingError("El celular tiene que ser uruguayo, por ejemplo 099 123 456.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BookingError("Revisá el correo.");
  if (!Number.isInteger(input.minutes) || input.minutes < 0 || input.minutes >= 24 * 60)
    throw new BookingError("Elegí un horario.");

  const [service] = await db.select().from(schema.services).where(eq(schema.services.id, input.serviceId));
  if (!service || !service.active) throw new BookingError("Ese servicio ya no está disponible.");

  const startsAt = atLocal(input.ymd, input.minutes);
  const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
  if (startsAt.getTime() < Date.now()) throw new BookingError("Ese horario ya pasó. Elegí otro.");

  return db.transaction(async (tx) => {
    // Un solo turno nuevo por vez en todo el local: evita reservas superpuestas.
    await tx.execute(sql`select pg_advisory_xact_lock(4242)`);

    const candidates = await tx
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
          eq(schema.professionalServices.serviceId, service.id),
          eq(schema.professionals.active, true),
          input.professionalId ? eq(schema.professionals.id, input.professionalId) : undefined,
        ),
      );

    const wd = weekday(ymdOf(startsAt));
    const m = minutesOf(startsAt);
    let chosen: (typeof candidates)[number] | undefined;
    // Si eligió "cualquiera", repartimos: probamos primero a quien tiene menos turnos ese día.
    const ordered = await orderByLoad(tx, candidates, input.ymd);
    for (const p of ordered) {
      if (!p.workDays.includes(wd) || m < p.startMin || m + service.durationMin > p.endMin) continue;
      const [clash] = await tx
        .select({ id: schema.appointments.id })
        .from(schema.appointments)
        .where(
          and(
            eq(schema.appointments.professionalId, p.id),
            ne(schema.appointments.status, "cancelado"),
            lt(schema.appointments.startsAt, endsAt),
            gt(schema.appointments.endsAt, startsAt),
          ),
        )
        .limit(1);
      if (!clash) {
        chosen = p;
        break;
      }
    }
    if (!chosen) throw new BookingError("Ese horario se acaba de ocupar. Elegí otro, por favor.");

    // Freno anti abuso para la demo pública: máximo 4 turnos futuros por celular.
    const [{ n }] = await tx.execute<{ n: number }>(
      sql`select count(*)::int as n from appointments a join customers c on c.id = a.customer_id
          where c.phone = ${phone} and a.starts_at > now() and a.status <> 'cancelado'`,
    );
    if (input.source === "online" && n >= 4)
      throw new BookingError("Ese celular ya tiene 4 turnos reservados. Cancelá alguno para sacar otro.");

    const [customer] = await tx
      .insert(schema.customers)
      .values({ name, phone, email })
      .onConflictDoUpdate({
        target: schema.customers.phone,
        set: { name, email: email ?? sql`${schema.customers.email}` },
      })
      .returning();

    let code = newCode();
    for (let i = 0; i < 5; i++) {
      const [dup] = await tx.select({ id: schema.appointments.id }).from(schema.appointments).where(eq(schema.appointments.code, code));
      if (!dup) break;
      code = newCode();
    }

    const [appt] = await tx
      .insert(schema.appointments)
      .values({
        code,
        professionalId: chosen.id,
        serviceId: service.id,
        customerId: customer.id,
        startsAt,
        endsAt,
        status: input.status,
        source: input.source,
        price: service.price,
        notes: input.notes.trim().slice(0, 300),
      })
      .returning();

    const msgs = plannedReminders({
      customer: customer.name,
      service: service.name,
      professional: chosen.name,
      startsAt,
      code,
      phone: customer.phone,
      email: customer.email,
    });
    await tx.insert(schema.reminders).values(msgs.map((r) => ({ ...r, appointmentId: appt.id })));
    return appt;
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
async function orderByLoad<T extends { id: number }>(tx: Tx, profs: T[], ymd: string): Promise<T[]> {
  if (profs.length < 2) return profs;
  const rows = await tx.execute<{ pid: number; n: number }>(
    sql`select professional_id as pid, count(*)::int as n from appointments
        where starts_at >= ${(atLocal(ymd, 0)).toISOString()} and starts_at < ${(atLocal(ymd, 24 * 60)).toISOString()} and status <> 'cancelado'
        group by professional_id`,
  );
  const load = new Map(rows.map((r) => [r.pid, r.n]));
  return [...profs].sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0));
}

/** Cancela un turno, avisa al cliente (simulado) y descarta los recordatorios pendientes. */
export async function cancelAppointment(id: number) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        a: schema.appointments,
        customer: schema.customers.name,
        phone: schema.customers.phone,
        service: schema.services.name,
        professional: schema.professionals.name,
      })
      .from(schema.appointments)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.appointments.customerId))
      .innerJoin(schema.services, eq(schema.services.id, schema.appointments.serviceId))
      .innerJoin(schema.professionals, eq(schema.professionals.id, schema.appointments.professionalId))
      .where(eq(schema.appointments.id, id))
      .for("update", { of: schema.appointments });
    if (!row || row.a.status === "cancelado") return;
    const now = new Date();
    await tx.update(schema.appointments).set({ status: "cancelado" }).where(eq(schema.appointments.id, id));
    await tx
      .update(schema.reminders)
      .set({ skipped: true })
      .where(and(eq(schema.reminders.appointmentId, id), gt(schema.reminders.scheduledFor, now)));
    if (row.a.startsAt > now) {
      await tx.insert(schema.reminders).values({
        appointmentId: id,
        channel: "whatsapp",
        kind: "cancelacion",
        to: row.phone,
        body: renderMessage("cancelacion", "whatsapp", {
          customer: row.customer,
          service: row.service,
          professional: row.professional,
          startsAt: row.a.startsAt,
          code: row.a.code,
        }),
        scheduledFor: now,
      });
    }
  });
}
