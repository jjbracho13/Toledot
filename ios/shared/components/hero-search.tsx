"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";

const suggestions = ["Matusalén", "Noé", "Abraham", "David", "Rut", "Jesús", "Apocalipsis 1:7", "misericordia"];

export function HeroSearch({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    if (term.length === 0) return;
    router.push(`/buscar?q=${encodeURIComponent(term)}`);
  }

  return (
    <div className="w-full">
      <form
        onSubmit={onSubmit}
        action="/buscar"
        method="get"
        className="group relative flex items-center overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_18px_50px_-30px_rgba(50,35,10,0.65)] transition focus-within:border-accent/60 focus-within:shadow-[0_22px_60px_-30px_rgba(149,103,28,0.55)]"
        role="search"
      >
        <Search className="ml-4 size-5 shrink-0 text-accent" />
        <input
          type="search"
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Busca un personaje, una referencia o una palabra…"
          className="h-14 w-full min-w-0 flex-1 bg-transparent px-3 text-base text-fg outline-none placeholder:text-muted/70 md:h-16 md:text-lg"
          aria-label="Buscar en la Biblia"
        />
        <button
          type="submit"
          aria-label="Buscar"
          className="mr-2 inline-flex size-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent text-sm font-semibold text-white transition hover:brightness-110 md:h-12 md:w-auto md:px-5"
        >
          <span className="hidden md:inline">Buscar</span>
          <ArrowRight className="size-4" />
        </button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span className="mr-1 font-medium uppercase tracking-wider">Prueba:</span>
        {suggestions.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              setQuery(name);
              router.push(`/buscar?q=${encodeURIComponent(name)}`);
            }}
            className="rounded-full border border-line/80 bg-surface/50 px-2.5 py-1 transition hover:border-accent/50 hover:bg-accent-soft hover:text-accent"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
