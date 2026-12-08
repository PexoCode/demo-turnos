import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], weight: ["500", "700"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: {
    default: "Agenda de turnos · Demo de Pexo",
    template: "%s · Demo de Pexo",
  },
  description:
    "Proyecto demo de Pexo: agenda de turnos online para una peluquería ficticia. Reserva online, agenda diaria y semanal, recordatorios por WhatsApp y métricas del negocio.",
  metadataBase: new URL("https://turnos.pexouy.com"),
  openGraph: {
    title: "Agenda de turnos online · Demo de Pexo",
    description: "Reservá un turno y mirá cómo lo ve el negocio. Datos ficticios.",
    locale: "es_UY",
    type: "website",
  },
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#14162B" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-UY" className={`${inter.variable} ${grotesk.variable} ${mono.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
