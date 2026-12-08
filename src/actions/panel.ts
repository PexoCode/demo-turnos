"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ApptStatus } from "@/db/schema";
import { requireAdmin, requireUser, type CurrentUser } from "@/lib/auth";
import { BookingError, cancelAppointment, createAppointment } from "@/lib/booking";
import { renderMessage } from "@/lib/messages";
import { seedDemo } from "@/db/seed";
import { isYmd, ymdOf } from "@/lib/time";

async function loadOwned(user: CurrentUser, id: number) {
  const [a] = await db.select().from(schema.appointments).where(eq(schema.appointments.id, id));
  if (!a) redirect("/panel/agenda");
  if (user.role !== "admin" && a.professionalId !== user.professionalId) redirect("/panel/agenda");
  return a;
}

const STATUSES: ApptStatus[] = ["pendiente", "confirmado", "completado", "ausente"];

export async function setStatus(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status")) as ApptStatus;
  await loadOwned(user, id);
  if (status === "cancelado") {
    await cancelAppointment(id);
  } else if (STATUSES.includes(status)) {
    await db.update(schema.appointments).set({ status }).where(eq(schema.appointments.id, id));
  }
  revalidatePath("/panel", "layout");
  redirect(`/panel/turnos/${id}?ok=${status === "cancelado" ? "cancelado" : "estado"}`);
}

export async function saveNotes(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  await loadOwned(user, id);
  await db
    .update(schema.appointments)
    .set({ notes: String(formData.get("notes") ?? "").slice(0, 300) })
    .where(eq(schema.appointments.id, id));
  revalidatePath(`/panel/turnos/${id}`);
  redirect(`/panel/turnos/${id}?ok=guardado`);
}

export async function sendReminderNow(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const a = await loadOwned(user, id);
  const [row] = await db
    .select({
      customer: schema.customers.name,
      phone: schema.customers.phone,
      service: schema.services.name,
      professional: schema.professionals.name,
    })
    .from(schema.appointments)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.appointments.customerId))
    .innerJoin(schema.services, eq(schema.services.id, schema.appointments.serviceId))
    .innerJoin(schema.professionals, eq(schema.professionals.id, schema.appointments.professionalId))
    .where(eq(schema.appointments.id, id));
  await db.insert(schema.reminders).values({
    appointmentId: id,
    channel: "whatsapp",
    kind: "recordatorio",
    to: row.phone,
    body: renderMessage("recordatorio", "whatsapp", { ...row, startsAt: a.startsAt, code: a.code }),
    scheduledFor: new Date(),
  });
  revalidatePath("/panel", "layout");
  redirect(`/panel/turnos/${id}?ok=reenviado`);
}

export async function createStaffAppointment(input: {
  serviceId: number;
  professionalId: number | null;
  ymd: string;
  minutes: number;
  name: string;
  phone: string;
  email: string;
  notes: string;
  source: "telefono" | "presencial";
}): Promise<{ error: string } | undefined> {
  const user = await requireUser();
  if (!isYmd(input.ymd)) return { error: "Elegí un día." };
  const professionalId = user.role === "admin" ? input.professionalId : user.professionalId;
  let id: number;
  try {
    const appt = await createAppointment({
      ...input,
      professionalId,
      source: input.source === "presencial" ? "presencial" : "telefono",
      status: "confirmado",
    });
    id = appt.id;
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    throw e;
  }
  revalidatePath("/panel", "layout");
  redirect(`/panel/turnos/${id}?ok=creado`);
}

// ---------- Servicios ----------

export async function saveService(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || null;
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const category = String(formData.get("category") ?? "").trim().slice(0, 40) || "Otros";
  const description = String(formData.get("description") ?? "").trim().slice(0, 200);
  const durationMin = Math.round(Number(formData.get("durationMin")) / 15) * 15;
  const price = Math.max(0, Math.round(Number(formData.get("price")) || 0));
  const active = formData.get("active") === "on";
  const profIds = formData.getAll("professionals").map(Number).filter(Boolean);
  if (!name || durationMin < 15 || durationMin > 480) redirect(`/panel/servicios/${id ?? "nuevo"}?error=datos`);

  await db.transaction(async (tx) => {
    let sid = id;
    if (sid) {
      await tx.update(schema.services).set({ name, category, description, durationMin, price, active }).where(eq(schema.services.id, sid));
    } else {
      const [s] = await tx.insert(schema.services).values({ name, category, description, durationMin, price, active }).returning();
      sid = s.id;
    }
    await tx.delete(schema.professionalServices).where(eq(schema.professionalServices.serviceId, sid));
    if (profIds.length)
      await tx.insert(schema.professionalServices).values(profIds.map((professionalId) => ({ professionalId, serviceId: sid! })));
  });
  revalidatePath("/", "layout");
  redirect("/panel/servicios?ok=guardado");
}

// ---------- Equipo ----------

export async function saveProfessional(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const title = String(formData.get("title") ?? "").trim().slice(0, 80);
  const color = /^#[0-9a-f]{6}$/i.test(String(formData.get("color"))) ? String(formData.get("color")) : "#3D5AFE";
  const workDays = formData.getAll("workDays").map(Number).filter((d) => d >= 0 && d <= 6).sort();
  const toMin = (v: FormDataEntryValue | null) => {
    const [h, m] = String(v ?? "").split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const startMin = toMin(formData.get("start"));
  const endMin = toMin(formData.get("end"));
  const active = formData.get("active") === "on";
  const serviceIds = formData.getAll("services").map(Number).filter(Boolean);
  if (!name || endMin <= startMin) redirect(`/panel/equipo/${id}?error=datos`);

  await db.transaction(async (tx) => {
    await tx
      .update(schema.professionals)
      .set({ name, title, color, workDays, startMin, endMin, active })
      .where(eq(schema.professionals.id, id));
    await tx.delete(schema.professionalServices).where(eq(schema.professionalServices.professionalId, id));
    if (serviceIds.length)
      await tx.insert(schema.professionalServices).values(serviceIds.map((serviceId) => ({ professionalId: id, serviceId })));
  });
  revalidatePath("/", "layout");
  redirect("/panel/equipo?ok=guardado");
}

export async function resetDemo() {
  await requireAdmin();
  await seedDemo(db);
  revalidatePath("/", "layout");
  redirect("/panel?ok=reiniciado");
}

export async function goToDate(formData: FormData) {
  const fecha = String(formData.get("fecha") ?? "");
  const vista = formData.get("vista") === "semana" ? "semana" : "dia";
  const prof = String(formData.get("prof") ?? "");
  const params = new URLSearchParams({ vista, fecha: isYmd(fecha) ? fecha : ymdOf(new Date()) });
  if (prof) params.set("prof", prof);
  redirect(`/panel/agenda?${params}`);
}

