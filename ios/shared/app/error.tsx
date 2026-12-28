"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid size-16 place-items-center rounded-2xl border border-brick/25 bg-brick/10 text-brick">
        <AlertTriangle className="size-7" />
      </span>
      <h1 className="mt-5 font-display text-3xl font-semibold">
        Algo interrumpió la lectura
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        Ocurrió un error inesperado al cargar esta página. Puedes intentarlo de nuevo o
        volver al inicio.
      </p>
      {error.digest && (
        <p className="mt-2 text-[11px] text-muted/70">Referencia: {error.digest}</p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white"
        >
          <RotateCcw className="size-4" />
          Reintentar
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold"
        >
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
