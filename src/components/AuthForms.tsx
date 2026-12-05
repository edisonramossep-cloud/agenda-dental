"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register, type AuthState } from "@/app/actions/auth";

function ErrorBox({ state }: { state: AuthState }) {
  if (!state?.error) return null;
  return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>;
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  return (
    <form action={action} className="space-y-4">
      <ErrorBox state={state} />
      <label className="block text-sm">
        Nombre completo
        <input name="name" required className="input mt-1" defaultValue={state?.fields?.name} autoComplete="name" />
      </label>
      <label className="block text-sm">
        Correo electrónico
        <input name="email" type="email" required className="input mt-1" defaultValue={state?.fields?.email} autoComplete="email" />
      </label>
      <label className="block text-sm">
        Teléfono <span className="text-slate-400">(opcional)</span>
        <input name="phone" type="tel" className="input mt-1" defaultValue={state?.fields?.phone} placeholder="+56 9 1234 5678" autoComplete="tel" />
      </label>
      <label className="block text-sm">
        Contraseña
        <input name="password" type="password" required minLength={8} className="input mt-1" autoComplete="new-password" />
      </label>
      <label className="block text-sm">
        Repite la contraseña
        <input name="confirm" type="password" required minLength={8} className="input mt-1" autoComplete="new-password" />
      </label>
      <button className="btn w-full" disabled={pending}>{pending ? "Creando cuenta…" : "Crear cuenta"}</button>
      <p className="text-center text-sm text-slate-500">
        ¿Ya tienes cuenta? <Link href="/ingresar" className="text-teal-700 underline">Ingresa aquí</Link>
      </p>
    </form>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <ErrorBox state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="block text-sm">
        Correo electrónico
        <input name="email" type="email" required className="input mt-1" defaultValue={state?.fields?.email} autoComplete="email" />
      </label>
      <label className="block text-sm">
        Contraseña
        <input name="password" type="password" required className="input mt-1" autoComplete="current-password" />
      </label>
      <button className="btn w-full" disabled={pending}>{pending ? "Ingresando…" : "Ingresar"}</button>
      <p className="text-center text-sm text-slate-500">
        ¿No tienes cuenta? <Link href="/registro" className="text-teal-700 underline">Créala aquí</Link>
      </p>
    </form>
  );
}
