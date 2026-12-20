"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2, LockKeyhole, Mail, UserRound } from "lucide-react";
import { loginAction, registerAction, type ActionState } from "@/lib/actions";

export function AuthForm({
  mode,
  next,
}: {
  mode: "login" | "register";
  next?: string;
}) {
  const action = mode === "login" ? loginAction : registerAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {});

  return (
    <form action={formAction} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}

      {mode === "register" && (
        <div>
          <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-muted">
            Nombre
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-bg/50 px-3 focus-within:border-accent/50">
            <UserRound className="size-4 shrink-0 text-muted" />
            <input
              id="name"
              name="name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              placeholder="Tu nombre"
              className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted/60"
            />
          </div>
        </div>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-muted">
          Correo electrónico
        </label>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-bg/50 px-3 focus-within:border-accent/50">
          <Mail className="size-4 shrink-0 text-muted" />
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="tu@correo.com"
            className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted/60"
          />
        </div>
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-muted">
          Contraseña
        </label>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-bg/50 px-3 focus-within:border-accent/50">
          <LockKeyhole className="size-4 shrink-0 text-muted" />
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={mode === "register" ? 8 : 1}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            placeholder={mode === "register" ? "Mínimo 8 caracteres" : "Tu contraseña"}
            className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted/60"
          />
        </div>
        {mode === "register" && (
          <p className="mt-1.5 text-[11px] text-muted">
            Usa al menos 8 caracteres. La contraseña se guarda cifrada con bcrypt.
          </p>
        )}
      </div>

      {state.error && (
        <p className="rounded-lg border border-brick/30 bg-brick/10 px-3 py-2 text-xs font-medium text-brick">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        {mode === "login" ? "Entrar" : "Crear cuenta"}
      </button>

      <p className="text-center text-xs text-muted">
        {mode === "login" ? (
          <>
            ¿No tienes cuenta?{" "}
            <Link href="/registro" className="font-semibold text-accent hover:underline">
              Regístrate gratis
            </Link>
          </>
        ) : (
          <>
            ¿Ya tienes cuenta?{" "}
            <Link href="/entrar" className="font-semibold text-accent hover:underline">
              Inicia sesión
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
