import Link from "next/link";
import { BookOpen, Home } from "lucide-react";

export default function NotFound() {
  return (
    <section className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid size-16 place-items-center rounded-2xl border border-accent/25 bg-accent-soft text-accent">
        <BookOpen className="size-7" />
      </span>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
        Página no encontrada
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold md:text-4xl">
        Este eslabón no está en la cadena
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        El personaje o la página que buscas no existe o cambió de nombre. Vuelve al
        inicio o busca entre los 541 personajes.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Home className="size-4" />
          Ir al inicio
        </Link>
        <Link
          href="/personajes"
          className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold"
        >
          Ver personajes
        </Link>
      </div>
    </section>
  );
}
