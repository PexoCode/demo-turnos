"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { availabilityByDay, slotsForDay } from "@/lib/slots";
import { BookingError, cancelAppointment, createAppointment } from "@/lib/booking";
import { isYmd } from "@/lib/time";

const toId = (v: unknown) => (Number.isInteger(v) && (v as number) > 0 ? (v as number) : null);

export async function fetchDays(serviceId: number, professionalId: number | null) {
  const sid = toId(serviceId);
  if (!sid) return [];
  return availabilityByDay(sid, toId(professionalId));
}

export async function fetchSlots(serviceId: number, professionalId: number | null, ymd: string, step = 30) {
  const sid = toId(serviceId);
  if (!sid || !isYmd(ymd)) return [];
  return slotsForDay(sid, toId(professionalId), ymd, step === 15 ? 15 : 30);
}

export type BookState = { error?: string } | undefined;

export async function bookOnline(input: {
  serviceId: number;
  professionalId: number | null;
  ymd: string;
  minutes: number;
  name: string;
  phone: string;
  email: string;
  notes: string;
}): Promise<BookState> {
  if (!toId(input.serviceId) || !isYmd(input.ymd)) return { error: "Faltan datos del turno." };
  let code: string;
  try {
    const appt = await createAppointment({
      serviceId: input.serviceId,
      professionalId: toId(input.professionalId),
      ymd: input.ymd,
      minutes: Number(input.minutes),
      name: String(input.name ?? ""),
      phone: String(input.phone ?? ""),
      email: String(input.email ?? ""),
      notes: String(input.notes ?? ""),
      source: "online",
      status: "pendiente",
    });
    code = appt.code;
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    throw e;
  }
  revalidatePath("/panel", "layout");
  redirect(`/reserva/${code}?nueva=1`);
}

export async function cancelByCode(formData: FormData) {
  const code = String(formData.get("code") ?? "").toUpperCase();
  const [a] = await db
    .select({ id: schema.appointments.id })
    .from(schema.appointments)
    .where(and(eq(schema.appointments.code, code), gt(schema.appointments.startsAt, new Date())));
  if (a) await cancelAppointment(a.id);
  revalidatePath("/panel", "layout");
  redirect(`/reserva/${code}`);
}
