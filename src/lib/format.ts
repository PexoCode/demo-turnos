const pesosFmt = new Intl.NumberFormat("es-UY", { maximumFractionDigits: 0 });
export const pesos = (n: number) => `$ ${pesosFmt.format(Math.round(n))}`;
export const pct = (n: number) => `${Math.round(n * 100)} %`;

/** Deja solo los dígitos del celular y lo muestra como 099 123 456. */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("598")) d = "0" + d.slice(3);
  if (d.length === 8 && d.startsWith("9")) d = "0" + d;
  return d;
}
export function prettyPhone(d: string): string {
  if (d.length === 9) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  return d;
}
export function isValidPhone(d: string): boolean {
  return /^09\d{7}$/.test(d);
}
