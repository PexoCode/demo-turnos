import { BUSINESS } from "./business";
import { fechaLarga, hora, ymdOf } from "./time";
import type { Channel, ReminderKind } from "@/db/schema";

export type MessageData = {
  customer: string;
  service: string;
  professional: string;
  startsAt: Date;
  code: string;
};

const first = (name: string) => name.split(" ")[0];

/** Texto que se le mandaría al cliente. En la demo no se envía nada de verdad. */
export function renderMessage(kind: ReminderKind, channel: Channel, d: MessageData): string {
  const fecha = fechaLarga(ymdOf(d.startsAt));
  const h = hora(d.startsAt);
  if (channel === "whatsapp") {
    switch (kind) {
      case "confirmacion":
        return [
          `¡Hola ${first(d.customer)}! Tu turno en ${BUSINESS.name} quedó agendado ✅`,
          ``,
          `📅 ${cap(fecha)} a las ${h}`,
          `✂️ ${d.service} con ${d.professional}`,
          `📍 ${BUSINESS.address}`,
          ``,
          `Código de reserva: ${d.code}`,
          `Si no podés venir, avisanos respondiendo este mensaje.`,
        ].join("\n");
      case "recordatorio":
        return [
          `Hola ${first(d.customer)} 👋 Te recordamos tu turno en ${BUSINESS.name}:`,
          ``,
          `📅 ${cap(fecha)} a las ${h}`,
          `✂️ ${d.service} con ${d.professional}`,
          ``,
          `Respondé *1* para confirmar o *2* para cancelar.`,
        ].join("\n");
      case "cancelacion":
        return [
          `Hola ${first(d.customer)}, tu turno del ${fecha} a las ${h} quedó cancelado.`,
          `Cuando quieras, reservá de nuevo en turnos.pexouy.com/reservar 🙌`,
        ].join("\n");
    }
  }
  switch (kind) {
    case "confirmacion":
      return [
        `Asunto: Tu turno en ${BUSINESS.name} – ${fecha}, ${h}`,
        ``,
        `Hola ${first(d.customer)}:`,
        ``,
        `Tu reserva quedó registrada.`,
        `• Servicio: ${d.service}`,
        `• Profesional: ${d.professional}`,
        `• Día y hora: ${fecha}, ${h}`,
        `• Dirección: ${BUSINESS.address}`,
        ``,
        `Código de reserva: ${d.code}. Con ese código podés cancelar desde la web.`,
        ``,
        `¡Te esperamos!`,
        `${BUSINESS.name}`,
      ].join("\n");
    case "recordatorio":
      return [
        `Asunto: Mañana tenés turno en ${BUSINESS.name}`,
        ``,
        `Hola ${first(d.customer)}, te recordamos tu turno de ${d.service} con ${d.professional} el ${fecha} a las ${h}.`,
        ``,
        `Si necesitás cancelar, hacelo desde el link de tu reserva.`,
      ].join("\n");
    case "cancelacion":
      return [
        `Asunto: Turno cancelado`,
        ``,
        `Hola ${first(d.customer)}, cancelamos tu turno del ${fecha} a las ${h}.`,
      ].join("\n");
  }
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const KIND_LABEL: Record<ReminderKind, string> = {
  confirmacion: "Confirmación",
  recordatorio: "Recordatorio 24 h",
  cancelacion: "Aviso de cancelación",
};

/** Arma los mensajes a programar cuando se crea un turno. */
export function plannedReminders(
  d: MessageData & { phone: string; email: string | null },
  now = new Date(),
): { channel: Channel; kind: ReminderKind; to: string; body: string; scheduledFor: Date }[] {
  const out: { channel: Channel; kind: ReminderKind; to: string; body: string; scheduledFor: Date }[] = [];
  out.push({ channel: "whatsapp", kind: "confirmacion", to: d.phone, body: renderMessage("confirmacion", "whatsapp", d), scheduledFor: now });
  if (d.email)
    out.push({ channel: "email", kind: "confirmacion", to: d.email, body: renderMessage("confirmacion", "email", d), scheduledFor: now });
  const dayBefore = new Date(d.startsAt.getTime() - 24 * 3600_000);
  const twoHours = new Date(d.startsAt.getTime() - 2 * 3600_000);
  const when = dayBefore > now ? dayBefore : twoHours > now ? twoHours : null;
  if (when) {
    out.push({ channel: "whatsapp", kind: "recordatorio", to: d.phone, body: renderMessage("recordatorio", "whatsapp", d), scheduledFor: when });
    if (d.email)
      out.push({ channel: "email", kind: "recordatorio", to: d.email, body: renderMessage("recordatorio", "email", d), scheduledFor: when });
  }
  return out;
}
