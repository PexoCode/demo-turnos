import { AlertTriangle, CheckCircle2 } from "lucide-react";

const MESSAGES: Record<string, string> = {
  creado: "Turno agendado. Se programaron los mensajes de confirmación y recordatorio.",
  guardado: "Cambios guardados.",
  estado: "Estado actualizado.",
  cancelado: "Turno cancelado. Se le avisó al cliente (simulado).",
  reenviado: "Recordatorio enviado (simulado).",
  reiniciado: "Datos de la demo restablecidos.",
};
const ERRORS: Record<string, string> = {
  "solo-admin": "Esa sección es solo para la dueña del local.",
};

export function Flash({ ok, error }: { ok?: string | string[]; error?: string | string[] }) {
  const msg = typeof ok === "string" ? MESSAGES[ok] : undefined;
  const err = typeof error === "string" ? ERRORS[error] : undefined;
  if (err)
    return (
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <AlertTriangle className="size-4" /> {err}
      </div>
    );
  if (!msg) return null;
  return (
    <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      <CheckCircle2 className="size-4" /> {msg}
    </div>
  );
}
