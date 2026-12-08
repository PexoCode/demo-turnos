"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutDashboard, MessageCircle, Scissors, Users, UserRound } from "lucide-react";
import { cn } from "./ui";

const LINKS = [
  { href: "/panel", label: "Resumen", icon: LayoutDashboard, admin: true },
  { href: "/panel/agenda", label: "Agenda", icon: CalendarDays, admin: false },
  { href: "/panel/mensajes", label: "Recordatorios", icon: MessageCircle, admin: false },
  { href: "/panel/clientes", label: "Clientes", icon: UserRound, admin: true },
  { href: "/panel/servicios", label: "Servicios", icon: Scissors, admin: true },
  { href: "/panel/equipo", label: "Equipo", icon: Users, admin: true },
];

export function Nav({ isAdmin, pendingToday }: { isAdmin: boolean; pendingToday: number }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/panel" ? pathname === "/panel" : pathname.startsWith(href));
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {LINKS.filter((l) => isAdmin || !l.admin).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            isActive(href) ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
          {href === "/panel/agenda" && pendingToday > 0 && (
            <span
              className="ml-auto rounded-full bg-amber-400 px-1.5 text-[11px] font-semibold text-tinta"
              title="Turnos de hoy sin confirmar"
            >
              {pendingToday}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
