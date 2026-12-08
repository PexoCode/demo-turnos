import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { BusinessMark } from "./brand";

export function PublicHeader() {
  return (
    <header className="border-b border-linea bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/">
          <BusinessMark tone="dark" />
        </Link>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-lg border border-dashed border-senal/50 px-3 py-1.5 text-sm font-medium text-senal hover:bg-bruma/50"
        >
          <LayoutDashboard className="size-4" />
          <span className="hidden sm:inline">Ver el panel del negocio</span>
          <span className="sm:hidden">Panel</span>
        </Link>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-16 border-t border-linea">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-gris sm:px-6">
        <span>Estudio Malva es un negocio ficticio, creado para esta demo.</span>
        <a href="https://pexouy.com" className="flex items-center gap-2 hover:text-tinta">
          Sistema hecho por
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pexo-logo.svg" alt="Pexo" className="h-5 w-auto" />
        </a>
      </div>
    </footer>
  );
}
