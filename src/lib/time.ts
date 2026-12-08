// Uruguay no tiene horario de verano desde 2015: Montevideo es siempre UTC-3.
const OFFSET_MIN = -180;
const DAY_MS = 86_400_000;

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** Fecha local de Montevideo como "AAAA-MM-DD". */
export function ymdOf(d: Date): string {
  return new Date(d.getTime() + OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

export function todayYmd(): string {
  return ymdOf(new Date());
}

/** Minutos desde la medianoche, hora de Montevideo. */
export function minutesOf(d: Date): number {
  const local = new Date(d.getTime() + OFFSET_MIN * 60_000);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}

/** Instante para una fecha local y minutos desde la medianoche. */
export function atLocal(ymd: string, minutes: number): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + (minutes - OFFSET_MIN) * 60_000);
}

export function addDays(ymd: string, n: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * DAY_MS).toISOString().slice(0, 10);
}

export function weekday(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Lunes de la semana de esa fecha. */
export function mondayOf(ymd: string): string {
  const wd = weekday(ymd);
  return addDays(ymd, wd === 0 ? -6 : 1 - wd);
}

export function isYmd(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

export function hhmm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export const hora = (d: Date) => hhmm(minutesOf(d));

/** "lunes 8 de diciembre" */
export function fechaLarga(ymd: string): string {
  const [, m, d] = ymd.split("-").map(Number);
  return `${DIAS[weekday(ymd)]} ${d} de ${MESES[m - 1]}`;
}

/** "8/12" */
export function fechaCorta(ymd: string): string {
  const [, m, d] = ymd.split("-").map(Number);
  return `${d}/${m}`;
}

export function mesNombre(ymd: string): string {
  const [y, m] = ymd.split("-").map(Number);
  return `${MESES[m - 1]} ${y}`;
}

export function duracion(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function relativeDay(ymd: string, today = todayYmd()): string {
  if (ymd === today) return "hoy";
  if (ymd === addDays(today, 1)) return "mañana";
  if (ymd === addDays(today, -1)) return "ayer";
  return fechaLarga(ymd);
}
