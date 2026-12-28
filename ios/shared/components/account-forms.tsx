"use client";

import { useActionState } from "react";
import { KeyRound, Loader2, Save, UserRound } from "lucide-react";
import {
  changePasswordAction,
  updateProfileAction,
  type FormState,
} from "@/lib/actions";

const initialState: FormState = {};

export function AccountForms({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  const [profileState, profileAction, profilePending] = useActionState(
    updateProfileAction,
    initialState,
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changePasswordAction,
    initialState,
  );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <form action={profileAction} className="card space-y-3 p-5">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
          <UserRound className="size-4 text-accent" />
          Datos de perfil
        </h3>
        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Nombre
          </span>
          <input
            type="text"
            name="name"
            defaultValue={name}
            required
            minLength={2}
            maxLength={80}
            className="mt-1 h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/60"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Correo electrónico
          </span>
          <input
            type="email"
            name="email"
            defaultValue={email}
            required
            className="mt-1 h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/60"
          />
        </label>
        {profileState.error && (
          <p role="alert" className="text-xs text-brick">
            {profileState.error}
          </p>
        )}
        {profileState.success && (
          <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400">
            {profileState.success}
          </p>
        )}
        <button
          type="submit"
          disabled={profilePending}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {profilePending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Guardar perfil
        </button>
      </form>

      <form action={passwordAction} className="card space-y-3 p-5">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
          <KeyRound className="size-4 text-accent" />
          Cambiar contraseña
        </h3>
        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Contraseña actual
          </span>
          <input
            type="password"
            name="current"
            required
            autoComplete="current-password"
            className="mt-1 h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/60"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Nueva contraseña
          </span>
          <input
            type="password"
            name="next"
            required
            minLength={8}
            autoComplete="new-password"
            className="mt-1 h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/60"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Repetir nueva contraseña
          </span>
          <input
            type="password"
            name="confirm"
            required
            minLength={8}
            autoComplete="new-password"
            className="mt-1 h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/60"
          />
        </label>
        {passwordState.error && (
          <p role="alert" className="text-xs text-brick">
            {passwordState.error}
          </p>
        )}
        {passwordState.success && (
          <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400">
            {passwordState.success}
          </p>
        )}
        <button
          type="submit"
          disabled={passwordPending}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {passwordPending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
          Actualizar contraseña
        </button>
      </form>
    </div>
  );
}
