import Link from "next/link";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ComponentProps, ReactNode } from "react";
import type { ApptSource, ApptStatus } from "@/db/schema";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Variant = "primary" | "secondary" | "ghost" | "danger" | "malva";
type Size = "sm" | "md" | "lg";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-senal disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";
const variants: Record<Variant, string> = {
  primary: "bg-senal text-white hover:bg-senal-oscuro",
  secondary: "bg-white text-tinta border border-linea hover:bg-bruma/50",
  ghost: "text-tinta hover:bg-bruma/60",
  danger: "bg-white text-peligro border border-peligro/30 hover:bg-peligro/5",
  malva: "bg-malva text-white hover:bg-malva/90 focus-visible:outline-malva",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(buttonBase, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-xl border border-linea bg-white", className)} {...props} />;
}

export function CardHeader({ title, action, subtitle }: { title: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-linea px-5 py-4">
      <div>
        <h2 className="font-display text-base font-bold">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-gris">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", className)}
      {...props}
    />
  );
}

export const STATUS_LABEL: Record<ApptStatus, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  completado: "Atendido",
  ausente: "No vino",
  cancelado: "Cancelado",
};

export const statusStyle: Record<ApptStatus, string> = {
  pendiente: "bg-amber-100 text-amber-800",
  confirmado: "bg-senal/10 text-senal-oscuro",
  completado: "bg-emerald-100 text-emerald-800",
  ausente: "bg-red-100 text-red-800",
  cancelado: "bg-stone-200 text-stone-600",
};

export function StatusBadge({ status, className }: { status: ApptStatus; className?: string }) {
  return (
    <Badge className={cn(statusStyle[status], className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {STATUS_LABEL[status]}
    </Badge>
  );
}

export const SOURCE_LABEL: Record<ApptSource, string> = {
  online: "Reserva online",
  telefono: "Por teléfono",
  presencial: "En el local",
};

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-lg border border-linea bg-white px-3 text-sm placeholder:text-gris/70 focus:border-senal focus:outline-none focus:ring-2 focus:ring-senal/20",
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-lg border border-linea bg-white px-3 text-sm focus:border-senal focus:outline-none focus:ring-2 focus:ring-senal/20",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full rounded-lg border border-linea bg-white px-3 py-2 text-sm placeholder:text-gris/70 focus:border-senal focus:outline-none focus:ring-2 focus:ring-senal/20",
        className,
      )}
      {...props}
    />
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gris">{hint}</span>}
    </label>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gris">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}

export const th = "px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-gris whitespace-nowrap";
export const td = "px-4 py-3 border-t border-linea align-middle";
