import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { addDays, atLocal, todayYmd, weekday } from "../lib/time";
import { plannedReminders } from "../lib/messages";

type DB = PostgresJsDatabase<typeof schema>;

export const DEMO_PASSWORD = "demo1234";

const LUN_SAB = [1, 2, 3, 4, 5, 6];
const MAR_SAB = [2, 3, 4, 5, 6];
const LUN_VIE = [1, 2, 3, 4, 5];

// [nombre, especialidad, color, días, desde, hasta]
const PROFESSIONALS: [string, string, string, number[], number, number][] = [
  ["Valentina Rodríguez", "Estilista y colorista", "#3D5AFE", MAR_SAB, 10 * 60, 19 * 60],
  ["Joaquín Fernández", "Barbero", "#0E9F8E", LUN_SAB, 10 * 60, 20 * 60],
  ["Sofía Martínez", "Estilista", "#E0871B", LUN_VIE, 9 * 60, 18 * 60],
  ["Camila Silva", "Uñas, pestañas y cejas", "#D64584", MAR_SAB, 10 * 60, 19 * 60],
];

// [nombre, categoría, descripción, minutos, precio, profesionales (índices), peso]
const SERVICES: [string, string, string, number, number, number[], number][] = [
  ["Corte mujer", "Peluquería", "Lavado, corte y secado.", 45, 1100, [0, 2], 8],
  ["Brushing", "Peluquería", "Lavado y brushing liso u ondas.", 45, 800, [0, 2], 5],
  ["Color raíz", "Peluquería", "Retoque de color en raíz con lavado y secado.", 90, 2200, [0, 2], 4],
  ["Mechas o balayage", "Peluquería", "Aclarado a mano alzada o con papel. Incluye matizado.", 150, 4200, [0], 2],
  ["Alisado con keratina", "Peluquería", "Tratamiento alisador de larga duración.", 180, 4800, [0, 2], 1],
  ["Corte hombre", "Barbería", "Corte con máquina y tijera.", 30, 650, [1, 2], 9],
  ["Corte y barba", "Barbería", "Corte completo más perfilado de barba con navaja.", 45, 900, [1], 7],
  ["Arreglo de barba", "Barbería", "Perfilado y toalla caliente.", 30, 450, [1], 4],
  ["Manicura semipermanente", "Uñas", "Esmaltado semipermanente con limado y cutículas.", 60, 900, [3], 7],
  ["Kapping", "Uñas", "Refuerzo de uña natural con gel.", 90, 1300, [3], 3],
  ["Pedicura", "Uñas", "Pedicura completa con esmaltado.", 60, 950, [3], 3],
  ["Lifting de pestañas", "Pestañas y cejas", "Lifting y tinte de pestañas.", 60, 1200, [3], 2],
  ["Perfilado de cejas", "Pestañas y cejas", "Diseño y perfilado con pinza.", 30, 500, [3], 3],
];

export const DEMO_USERS = [
  { name: "Mariana López", email: "duena@turnos.pexouy.com", role: "admin" as const, prof: null },
  { name: "Valentina Rodríguez", email: "valentina@turnos.pexouy.com", role: "profesional" as const, prof: 0 },
  { name: "Joaquín Fernández", email: "joaquin@turnos.pexouy.com", role: "profesional" as const, prof: 1 },
];

const NOMBRES = [
  "Lucía", "Martina", "Florencia", "Agustina", "Carolina", "Natalia", "Paula", "Victoria", "Micaela", "Camila",
  "Josefina", "Andrea", "Laura", "Gabriela", "Mariana", "Fernanda", "Romina", "Silvana", "Daniela", "Cecilia",
  "Santiago", "Matías", "Nicolás", "Federico", "Gonzalo", "Diego", "Rodrigo", "Martín", "Sebastián", "Pablo",
  "Facundo", "Bruno", "Agustín", "Juan Pablo", "Emiliano", "Ignacio",
];
const APELLIDOS = [
  "González", "Rodríguez", "Pérez", "Fernández", "López", "García", "Martínez", "Sosa", "Silva", "Díaz",
  "Suárez", "Méndez", "Castro", "Ramírez", "Romero", "Núñez", "Acosta", "Benítez", "Cabrera", "Olivera",
  "Pereira", "Techera", "Correa", "De León", "Viera", "Ferreira",
];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function seedDemo(db: DB, now = new Date()) {
  const rand = rng(20261208);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const today = todayYmd();

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`truncate reminders, appointments, customers, professional_services, services, users, professionals restart identity cascade`,
    );

    const profs = await tx
      .insert(schema.professionals)
      .values(PROFESSIONALS.map(([name, title, color, workDays, startMin, endMin]) => ({ name, title, color, workDays, startMin, endMin })))
      .returning();

    const services = await tx
      .insert(schema.services)
      .values(SERVICES.map(([name, category, description, durationMin, price]) => ({ name, category, description, durationMin, price })))
      .returning();

    await tx.insert(schema.professionalServices).values(
      SERVICES.flatMap((s, si) => s[5].map((pi) => ({ professionalId: profs[pi].id, serviceId: services[si].id }))),
    );

    const hash = await bcrypt.hash(DEMO_PASSWORD, 8);
    await tx.insert(schema.users).values(
      DEMO_USERS.map((u) => ({
        name: u.name,
        email: u.email,
        role: u.role,
        passwordHash: hash,
        professionalId: u.prof === null ? null : profs[u.prof].id,
      })),
    );

    // Clientes ficticios con celulares inventados (prefijo 099 0xx xxx, sin uso real).
    const used = new Set<string>();
    const customerRows: { name: string; phone: string; email: string | null }[] = [];
    while (customerRows.length < 90) {
      const name = `${pick(NOMBRES)} ${pick(APELLIDOS)}`;
      if (used.has(name)) continue;
      used.add(name);
      const phone = `0990${String(customerRows.length * 37 + 10000).padStart(5, "0")}`;
      const email =
        rand() < 0.55
          ? `${name.split(" ")[0].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}.${customerRows.length}@ejemplo.com`
          : null;
      customerRows.push({ name, phone, email });
    }
    const customers = await tx.insert(schema.customers).values(customerRows).returning();
    // Algunos clientes son habituales: vuelven más seguido.
    const regulars = customers.slice(0, 30);

    const svcByProf = profs.map((p, pi) =>
      SERVICES.map((s, si) => ({ s, si })).filter(({ s }) => s[5].includes(pi)),
    );

    type Row = typeof schema.appointments.$inferInsert;
    const appts: Row[] = [];
    let codeN = 0;
    const code = () => {
      let n = 7_919 * ++codeN + 104_729;
      let s = "";
      for (let i = 0; i < 6; i++) {
        s += CODE_ALPHABET[n % CODE_ALPHABET.length];
        n = Math.floor(n / CODE_ALPHABET.length) + i * 7;
      }
      return s;
    };

    for (let offset = -56; offset <= 20; offset++) {
      const ymd = addDays(today, offset);
      const wd = weekday(ymd);
      // Ocupación objetivo: alta en el pasado y los próximos días, baja más adelante.
      const target =
        offset < 0 ? (wd === 6 ? 0.9 : 0.72) : offset <= 2 ? 0.68 : offset <= 7 ? 0.45 : offset <= 14 ? 0.22 : 0.08;
      profs.forEach((p, pi) => {
        if (!p.workDays.includes(wd)) return;
        let cursor = p.startMin;
        while (cursor < p.endMin) {
          if (rand() > target) {
            cursor += 30;
            continue;
          }
          const options = svcByProf[pi];
          const total = options.reduce((a, o) => a + o.s[6], 0);
          let r = rand() * total;
          let chosen = options[0];
          for (const o of options) {
            r -= o.s[6];
            if (r <= 0) {
              chosen = o;
              break;
            }
          }
          const dur = chosen.s[3];
          if (cursor + dur > p.endMin) break;
          const startsAt = atLocal(ymd, cursor);
          const endsAt = atLocal(ymd, cursor + dur);
          const isPast = endsAt <= now;
          const roll = rand();
          let status: Row["status"];
          if (isPast) status = roll < 0.86 ? "completado" : roll < 0.93 ? "ausente" : "cancelado";
          else if (startsAt <= now) status = "confirmado";
          else status = roll < 0.05 ? "cancelado" : offset <= 2 ? (roll < 0.8 ? "confirmado" : "pendiente") : roll < 0.55 ? "confirmado" : "pendiente";
          const src = rand();
          const customer = rand() < 0.6 ? pick(regulars) : pick(customers);
          const service = services[chosen.si];
          const leadDays = 1 + Math.floor(rand() * 9);
          const createdAt = new Date(Math.min(now.getTime() - 3600_000, startsAt.getTime() - leadDays * 86_400_000));
          appts.push({
            code: code(),
            professionalId: p.id,
            serviceId: service.id,
            customerId: customer.id,
            startsAt,
            endsAt,
            status,
            source: src < 0.58 ? "online" : src < 0.86 ? "telefono" : "presencial",
            price: service.price,
            notes: rand() < 0.08 ? pick(["Primera vez.", "Prefiere sin secador.", "Trae foto de referencia.", "Alergia a la acetona."]) : "",
            createdAt,
          });
          cursor += dur;
        }
      });
    }

    const inserted: (typeof schema.appointments.$inferSelect)[] = [];
    for (let i = 0; i < appts.length; i += 500) {
      inserted.push(...(await tx.insert(schema.appointments).values(appts.slice(i, i + 500)).returning()));
    }

    // Mensajes simulados: los de la última semana en adelante.
    const custById = new Map(customers.map((c) => [c.id, c]));
    const svcById = new Map(services.map((s) => [s.id, s]));
    const profById = new Map(profs.map((p) => [p.id, p]));
    const weekAgo = atLocal(addDays(today, -7), 0);
    const rems: (typeof schema.reminders.$inferInsert)[] = [];
    for (const a of inserted) {
      if (a.startsAt < weekAgo) continue;
      const c = custById.get(a.customerId)!;
      const planned = plannedReminders(
        {
          customer: c.name,
          service: svcById.get(a.serviceId)!.name,
          professional: profById.get(a.professionalId)!.name,
          startsAt: a.startsAt,
          code: a.code,
          phone: c.phone,
          email: c.email,
        },
        a.createdAt,
      );
      for (const r of planned) {
        rems.push({ ...r, appointmentId: a.id, skipped: a.status === "cancelado" && r.kind === "recordatorio" });
      }
    }
    for (let i = 0; i < rems.length; i += 500) await tx.insert(schema.reminders).values(rems.slice(i, i + 500));

    return { profesionales: profs.length, servicios: services.length, clientes: customers.length, turnos: inserted.length, mensajes: rems.length };
  });
}
