import type { Metadata } from "next";
import Link from "next/link";
import { DemoBanner } from "@/components/demo-banner";
import { BusinessMark } from "@/components/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar al panel" };

const FEATURES = [
  "Agenda del día y de la semana, por profesional",
  "Reservas online las 24 horas, sin superposiciones",
  "Recordatorios automáticos por WhatsApp y correo",
  "Métricas: ocupación, ausentismo e ingresos",
];

export default function LoginPage() {
  return (
    <>
      <DemoBanner />
      <main className="grid flex-1 lg:grid-cols-2">
        <section className="relative hidden overflow-hidden bg-tinta p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <BusinessMark />
          <div className="max-w-md">
            <p className="font-mono text-xs uppercase tracking-widest text-senal-claro">Panel del negocio</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight">
              Todos los turnos del local, ordenados y sin papelitos.
            </h1>
            <ul className="mt-8 space-y-3 text-white/80">
              {FEATURES.map((f) => (
                <li key={f} className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 bg-senal-claro" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <a href="https://pexouy.com" className="flex items-center gap-3 text-sm text-white/60 hover:text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/pexo-logo-negativo.svg" alt="Pexo" className="h-6 w-auto" />
            Software a medida, hecho en Uruguay
          </a>
        </section>
        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <BusinessMark className="mb-8 lg:hidden" tone="dark" />
            <h2 className="font-display text-2xl font-bold">Entrar al panel</h2>
            <p className="mt-1 mb-8 text-sm text-gris">
              Es una demo con datos ficticios. Elegí un usuario para ver qué puede hacer cada uno.
            </p>
            <LoginForm />
            <p className="mt-8 text-center text-sm text-gris">
              ¿Querés ver el lado del cliente?{" "}
              <Link href="/reservar" className="font-medium text-senal hover:underline">
                Reservá un turno →
              </Link>
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
