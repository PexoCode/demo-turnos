# Demo · Agenda de turnos online

Proyecto demo de [Pexo](https://pexouy.com): agenda de turnos para una peluquería **ficticia** (Estudio Malva). Todos los datos son inventados y ningún mensaje se envía de verdad.

**Demo:** https://turnos.pexouy.com · usuarios de prueba en la pantalla de login (contraseña `demo1234`).

## Qué hace

- **Reserva online** para clientes: servicio → profesional (o "me da igual") → día y hora libres → datos. Confirmación al instante con código para cancelar.
- **Sin superposiciones:** los horarios salen del horario de cada profesional, la duración del servicio y los turnos ya tomados. Al reservar se vuelve a comprobar dentro de una transacción.
- **Agenda** del día (una columna por profesional) y de la semana, con hora actual, turnos pendientes de confirmar y origen de la reserva (online, teléfono, local).
- **Estados del turno:** pendiente → confirmado → atendido / no vino, o cancelado.
- **Recordatorios simulados:** confirmación por WhatsApp y correo al reservar, recordatorio 24 h antes, aviso de cancelación. Se ven tal cual le llegarían al cliente.
- **Resumen** con turnos del día, ocupación de la semana, ingresos del mes, ausentismo, servicios más pedidos y ocupación por profesional.
- **Servicios y equipo** editables: duración, precio, quién hace cada servicio, días y horarios de trabajo.
- **Roles:** dueña (todo) y profesional (solo su agenda y sus recordatorios).
- La demo se reinicia cada noche (Vercel Cron) y la dueña la puede restablecer a mano.

## Stack

Next.js 16 (App Router, Server Actions) · TypeScript · Postgres (Neon) · Drizzle ORM · Tailwind CSS 4 · sesiones con JWT firmado (jose). Hora de Montevideo (UTC−3).

## Correr en local

```bash
cp .env.example .env     # completar DATABASE_URL y SESSION_SECRET
npm install
npm run db:migrate       # crea las tablas y carga los datos de ejemplo
npm run dev
```

`npm run db:reset` vuelve a cargar los datos de ejemplo desde cero.

## Deploy en Vercel

1. Importar el repo en Vercel (framework Next.js, todo por defecto).
2. En **Storage**, conectar una base **Neon** (carga `DATABASE_URL` sola).
3. En **Settings → Environment Variables**, agregar `SESSION_SECRET` y `CRON_SECRET` (textos aleatorios).
4. Redeploy. El build aplica las migraciones y, si la base está vacía, carga los datos.
5. En **Settings → Domains**, agregar `turnos.pexouy.com`.
