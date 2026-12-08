import { db } from "@/db";
import { seedDemo } from "@/db/seed";

// Vercel Cron llama a esta ruta cada noche para dejar la demo como nueva.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("No autorizado", { status: 401 });
  }
  const result = await seedDemo(db);
  return Response.json({ ok: true, ...result });
}
