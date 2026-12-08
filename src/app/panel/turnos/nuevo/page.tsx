import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/queries";
import { PageHeader } from "@/components/ui";
import { NewAppointmentForm } from "./form";

export const metadata: Metadata = { title: "Nuevo turno" };

export default async function NuevoTurnoPage({ searchParams }: PageProps<"/panel/turnos/nuevo">) {
  const user = await requireUser();
  const sp = await searchParams;
  const { services, professionals } = await getCatalog();
  const customers = await db
    .select({ name: schema.customers.name, phone: schema.customers.phone, email: schema.customers.email })
    .from(schema.customers)
    .orderBy(desc(schema.customers.id))
    .limit(300);
  const lockedProf = user.role === "admin" ? null : user.professionalId;
  const wantedProf = lockedProf ?? (Number(sp.prof) || null);
  const visibleServices = lockedProf ? services.filter((s) => s.professionalIds.includes(lockedProf)) : services;

  return (
    <>
      <Link href="/panel/agenda" className="mb-4 inline-flex items-center gap-1.5 text-sm text-gris hover:text-tinta">
        <ArrowLeft className="size-4" /> Volver a la agenda
      </Link>
      <PageHeader title="Nuevo turno" subtitle="Para reservas que llegan por teléfono o en el local." />
      <NewAppointmentForm
        services={visibleServices.map((s) => ({ id: s.id, name: s.name, durationMin: s.durationMin, price: s.price, professionalIds: s.professionalIds }))}
        professionals={professionals.map((p) => ({ id: p.id, name: p.name }))}
        customers={customers}
        initialProf={wantedProf}
        lockedProf={lockedProf}
      />
    </>
  );
}
