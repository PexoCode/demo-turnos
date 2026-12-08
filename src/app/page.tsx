import Link from "next/link";
import { connection } from "next/server";
import { CalendarCheck, Clock, MapPin, MessageCircle } from "lucide-react";
import { DemoBanner } from "@/components/demo-banner";
import { PublicFooter, PublicHeader } from "@/components/public-header";
import { LinkButton } from "@/components/ui";
import { getCatalog } from "@/lib/queries";
import { BUSINESS, OPEN_DAYS_LABEL } from "@/lib/business";
import { DIAS_CORTOS, duracion, hhmm } from "@/lib/time";
import { pesos } from "@/lib/format";

export default async function Home() {
  await connection();
  const { services, professionals } = await getCatalog();
  const categories = [...new Set(services.map((s) => s.category))];
  return (
    <>
      <DemoBanner />
      <PublicHeader />
      <main className="flex-1">
        <section className="bg-malva-claro/60">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-20">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-malva">{BUSINESS.tagline}</p>
              <h1 className="mt-3 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Reservá tu turno en {BUSINESS.name}, a cualquier hora.
              </h1>
              <p className="mt-4 max-w-lg text-lg text-tinta/75">
                Elegís servicio, profesional y horario en un minuto. Te llega la confirmación por WhatsApp y un recordatorio el día
                antes.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <LinkButton href="/reservar" variant="malva" size="lg">
                  <CalendarCheck className="size-5" /> Reservar turno
                </LinkButton>
                <LinkButton href="/login" variant="secondary" size="lg">
                  Ver cómo lo ve el negocio
                </LinkButton>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-tinta/70">
                <li className="flex items-center gap-2">
                  <MapPin className="size-4 text-malva" /> {BUSINESS.address}
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="size-4 text-malva" /> {OPEN_DAYS_LABEL}
                </li>
                <li className="flex items-center gap-2">
                  <MessageCircle className="size-4 text-malva" /> Confirmación por WhatsApp
                </li>
              </ul>
            </div>
            <div className="rounded-2xl border border-linea bg-white p-6 shadow-sm">
              <p className="font-display font-bold">Nuestro equipo</p>
              <ul className="mt-4 divide-y divide-linea">
                {professionals.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-full font-display text-sm font-bold text-white"
                      style={{ background: p.color }}
                    >
                      {p.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{p.name}</p>
                      <p className="text-sm text-gris">{p.title}</p>
                    </div>
                    <p className="text-right font-mono text-[11px] leading-tight text-gris">
                      {p.workDays.length === 6 ? "Lun a Sáb" : `${DIAS_CORTOS[p.workDays[0]]} a ${DIAS_CORTOS[p.workDays.at(-1)!]}`}
                      <br />
                      {hhmm(p.startMin)}–{hhmm(p.endMin)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="font-display text-2xl font-bold">Servicios y precios</h2>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            {categories.map((cat) => (
              <div key={cat}>
                <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-malva">{cat}</p>
                <ul className="divide-y divide-linea rounded-xl border border-linea bg-white">
                  {services
                    .filter((s) => s.category === cat)
                    .map((s) => (
                      <li key={s.id}>
                        <Link
                          href={`/reservar?servicio=${s.id}`}
                          className="group flex items-center justify-between gap-4 px-4 py-3 hover:bg-malva-claro/40"
                        >
                          <span>
                            <span className="block font-medium group-hover:text-malva">{s.name}</span>
                            <span className="text-xs text-gris">{duracion(s.durationMin)}</span>
                          </span>
                          <span className="font-mono text-sm tabular">{pesos(s.price)}</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
