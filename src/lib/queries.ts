import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export async function getCatalog(onlyActive = true) {
  const [services, professionals, links] = await Promise.all([
    db
      .select()
      .from(schema.services)
      .where(onlyActive ? eq(schema.services.active, true) : undefined)
      .orderBy(asc(schema.services.id)),
    db
      .select()
      .from(schema.professionals)
      .where(onlyActive ? eq(schema.professionals.active, true) : undefined)
      .orderBy(asc(schema.professionals.id)),
    db.select().from(schema.professionalServices),
  ]);
  return {
    services: services.map((s) => ({
      ...s,
      professionalIds: links.filter((l) => l.serviceId === s.id).map((l) => l.professionalId),
    })),
    professionals: professionals.map((p) => ({
      ...p,
      serviceIds: links.filter((l) => l.professionalId === p.id).map((l) => l.serviceId),
    })),
  };
}

export type Catalog = Awaited<ReturnType<typeof getCatalog>>;

export async function getAppointmentByCode(code: string) {
  const [row] = await db
    .select({
      id: schema.appointments.id,
      code: schema.appointments.code,
      startsAt: schema.appointments.startsAt,
      endsAt: schema.appointments.endsAt,
      status: schema.appointments.status,
      price: schema.appointments.price,
      service: schema.services.name,
      duration: schema.services.durationMin,
      professional: schema.professionals.name,
      professionalColor: schema.professionals.color,
      customer: schema.customers.name,
      phone: schema.customers.phone,
      email: schema.customers.email,
    })
    .from(schema.appointments)
    .innerJoin(schema.services, eq(schema.services.id, schema.appointments.serviceId))
    .innerJoin(schema.professionals, eq(schema.professionals.id, schema.appointments.professionalId))
    .innerJoin(schema.customers, eq(schema.customers.id, schema.appointments.customerId))
    .where(eq(schema.appointments.code, code.toUpperCase()));
  return row ?? null;
}

export async function getReminders(appointmentId: number) {
  return db
    .select()
    .from(schema.reminders)
    .where(eq(schema.reminders.appointmentId, appointmentId))
    .orderBy(asc(schema.reminders.scheduledFor), asc(schema.reminders.id));
}
