import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  boolean,
  pgEnum,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["admin", "profesional"]);
export const apptStatusEnum = pgEnum("appt_status", [
  "pendiente",
  "confirmado",
  "completado",
  "ausente",
  "cancelado",
]);
export const sourceEnum = pgEnum("appt_source", ["online", "telefono", "presencial"]);
export const channelEnum = pgEnum("channel", ["whatsapp", "email"]);
export const reminderKindEnum = pgEnum("reminder_kind", ["confirmacion", "recordatorio", "cancelacion"]);

export const professionals = pgTable("professionals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  title: text("title").notNull(),
  color: text("color").notNull(),
  // Días que trabaja: 0 = domingo … 6 = sábado
  workDays: integer("work_days").array().notNull(),
  // Horario en minutos desde las 00:00 (hora de Montevideo)
  startMin: integer("start_min").notNull(),
  endMin: integer("end_min").notNull(),
  active: boolean("active").notNull().default(true),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  professionalId: integer("professional_id").references(() => professionals.id),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  durationMin: integer("duration_min").notNull(),
  // Precio final en pesos uruguayos
  price: integer("price").notNull(),
  active: boolean("active").notNull().default(true),
});

export const professionalServices = pgTable(
  "professional_services",
  {
    professionalId: integer("professional_id")
      .notNull()
      .references(() => professionals.id, { onDelete: "cascade" }),
    serviceId: integer("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.professionalId, t.serviceId] })],
);

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(),
  email: text("email"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const appointments = pgTable(
  "appointments",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    professionalId: integer("professional_id")
      .notNull()
      .references(() => professionals.id),
    serviceId: integer("service_id")
      .notNull()
      .references(() => services.id),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: apptStatusEnum("status").notNull().default("pendiente"),
    source: sourceEnum("source").notNull(),
    price: integer("price").notNull(),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("appt_prof_start_idx").on(t.professionalId, t.startsAt), index("appt_start_idx").on(t.startsAt)],
);

export const reminders = pgTable(
  "reminders",
  {
    id: serial("id").primaryKey(),
    appointmentId: integer("appointment_id")
      .notNull()
      .references(() => appointments.id, { onDelete: "cascade" }),
    channel: channelEnum("channel").notNull(),
    kind: reminderKindEnum("kind").notNull(),
    to: text("to").notNull(),
    body: text("body").notNull(),
    // Se considera "enviado" cuando pasó esta hora (en la demo no sale nada de verdad)
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }).notNull(),
    skipped: boolean("skipped").notNull().default(false),
  },
  (t) => [index("rem_appt_idx").on(t.appointmentId), index("rem_sched_idx").on(t.scheduledFor)],
);

export type Role = (typeof roleEnum.enumValues)[number];
export type ApptStatus = (typeof apptStatusEnum.enumValues)[number];
export type ApptSource = (typeof sourceEnum.enumValues)[number];
export type Channel = (typeof channelEnum.enumValues)[number];
export type ReminderKind = (typeof reminderKindEnum.enumValues)[number];
