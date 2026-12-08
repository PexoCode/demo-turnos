import "server-only";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { db, schema } from "@/db";

export async function appointmentsBetween(from: Date, to: Date, professionalId?: number | null) {
  return db
    .select({
      id: schema.appointments.id,
      code: schema.appointments.code,
      startsAt: schema.appointments.startsAt,
      endsAt: schema.appointments.endsAt,
      status: schema.appointments.status,
      source: schema.appointments.source,
      price: schema.appointments.price,
      notes: schema.appointments.notes,
      professionalId: schema.appointments.professionalId,
      service: schema.services.name,
      customer: schema.customers.name,
      phone: schema.customers.phone,
    })
    .from(schema.appointments)
    .innerJoin(schema.services, eq(schema.services.id, schema.appointments.serviceId))
    .innerJoin(schema.customers, eq(schema.customers.id, schema.appointments.customerId))
    .where(
      and(
        gte(schema.appointments.startsAt, from),
        lt(schema.appointments.startsAt, to),
        professionalId ? eq(schema.appointments.professionalId, professionalId) : undefined,
      ),
    )
    .orderBy(asc(schema.appointments.startsAt));
}

export type AgendaItem = Awaited<ReturnType<typeof appointmentsBetween>>[number];
