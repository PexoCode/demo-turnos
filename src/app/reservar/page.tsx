import type { Metadata } from "next";
import { DemoBanner } from "@/components/demo-banner";
import { PublicFooter, PublicHeader } from "@/components/public-header";
import { getCatalog } from "@/lib/queries";
import { BUSINESS } from "@/lib/business";
import { BookingWizard } from "./booking-wizard";

export const metadata: Metadata = { title: "Reservar turno" };

export default async function ReservarPage({ searchParams }: PageProps<"/reservar">) {
  const sp = await searchParams;
  const { services, professionals } = await getCatalog();
  const wanted = Number(sp.servicio);
  const initial = services.some((s) => s.id === wanted) ? wanted : null;
  return (
    <>
      <DemoBanner />
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <p className="font-mono text-xs uppercase tracking-widest text-malva">Reserva online</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Sacá tu turno en {BUSINESS.name}</h1>
        <p className="mt-2 mb-10 text-gris">Elegí el servicio, con quién y cuándo. Te confirmamos al instante.</p>
        <BookingWizard
          services={services}
          professionals={professionals.map((p) => ({ id: p.id, name: p.name, title: p.title, color: p.color }))}
          initialServiceId={initial}
        />
      </main>
      <PublicFooter />
    </>
  );
}
