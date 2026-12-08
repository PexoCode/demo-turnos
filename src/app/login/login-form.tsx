"use client";

import { useActionState, useRef } from "react";
import { login } from "@/actions/auth";
import { Button, Field, Input } from "@/components/ui";

const DEMO = [
  { label: "Entrar como dueña", who: "Mariana López", role: "Dueña · todo el local", email: "duena@turnos.pexouy.com" },
  { label: "Entrar como profesional", who: "Valentina Rodríguez", role: "Profesional · su agenda", email: "valentina@turnos.pexouy.com" },
];

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  function quickLogin(email: string) {
    const form = formRef.current;
    if (!form) return;
    (form.elements.namedItem("email") as HTMLInputElement).value = email;
    (form.elements.namedItem("password") as HTMLInputElement).value = "demo1234";
    form.requestSubmit();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-3 text-sm font-medium">Probalo con un usuario de prueba</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              disabled={pending}
              onClick={() => quickLogin(d.email)}
              className="group rounded-xl border border-linea bg-white p-4 text-left transition hover:border-senal hover:shadow-sm disabled:opacity-60"
            >
              <span className="font-mono text-[11px] uppercase tracking-wider text-senal">{d.role}</span>
              <span className="mt-1 block font-medium">{d.who}</span>
              <span className="mt-2 block text-sm text-gris group-hover:text-senal">{d.label} →</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-gris">
        <span className="h-px flex-1 bg-linea" /> o con correo y contraseña <span className="h-px flex-1 bg-linea" />
      </div>

      <form ref={formRef} action={action} className="space-y-4">
        <Field label="Correo">
          <Input name="email" type="email" autoComplete="username" defaultValue={state?.email} placeholder="duena@turnos.pexouy.com" />
        </Field>
        <Field label="Contraseña" hint="Todos los usuarios de prueba usan la contraseña demo1234.">
          <Input name="password" type="password" autoComplete="current-password" placeholder="demo1234" />
        </Field>
        {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </div>
  );
}
