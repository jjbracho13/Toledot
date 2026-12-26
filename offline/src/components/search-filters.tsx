import { useState, type FormEvent } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "../lib/router";

export function SearchFilters({
  action,
  q = "",
  testament = "",
  gender = "",
  onlyAges = false,
  tag = "",
  order = "",
}: {
  action: string;
  q?: string;
  testament?: string;
  gender?: string;
  onlyAges?: boolean;
  tag?: string;
  order?: string;
}) {
  const { navigate } = useRouter();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    const text = String(form.get("q") ?? "").trim();
    if (text) params.set("q", text);
    const test = String(form.get("testamento") ?? "");
    if (test) params.set("testamento", test);
    const gen = String(form.get("genero") ?? "");
    if (gen) params.set("genero", gen);
    if (form.get("edades")) params.set("edades", "1");
    if (tag) params.set("tag", tag);
    const sort = String(form.get("orden") ?? "");
    if (sort) params.set("orden", sort);
    const query = params.toString();
    navigate(query ? `${action}?${query}` : action);
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-3 p-3 md:flex-row md:items-center">
      {tag && <input type="hidden" name="tag" value={tag} />}
      <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-bg/60 px-3">
        <Search className="size-4 shrink-0 text-accent" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Buscar por nombre, título, tribu, etiqueta o descripción…"
          className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
          aria-label="Buscar"
          enterKeyHint="search"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="hidden items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted md:flex">
          <SlidersHorizontal className="size-3.5" />
          Filtrar
        </span>
        <select
          name="testamento"
          defaultValue={testament}
          className="h-10 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/50"
          aria-label="Testamento"
        >
          <option value="">Ambos testamentos</option>
          <option value="AT">Antiguo Testamento</option>
          <option value="NT">Nuevo Testamento</option>
        </select>
        <select
          name="genero"
          defaultValue={gender}
          className="h-10 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/50"
          aria-label="Género"
        >
          <option value="">Todos</option>
          <option value="male">Hombres</option>
          <option value="female">Mujeres</option>
        </select>
        <label className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-2.5 text-sm text-muted">
          <input
            type="checkbox"
            name="edades"
            value="1"
            defaultChecked={onlyAges}
            className="size-3.5 accent-[var(--accent)]"
          />
          Con edad
        </label>
        <select
          name="orden"
          defaultValue={order}
          className="h-10 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/50"
          aria-label="Ordenar resultados"
        >
          <option value="">Relevancia</option>
          <option value="nombre">Nombre (A–Z)</option>
          <option value="nacimiento">Nacimiento (AM)</option>
          <option value="longevidad">Mayor longevidad</option>
        </select>
        <button
          type="submit"
          className="h-10 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:brightness-110"
        >
          Aplicar
        </button>
        {(q || testament || gender || onlyAges || tag || order) && (
          <button
            type="button"
            onClick={() => navigate(action)}
            className="grid size-9 place-items-center rounded-xl border border-line text-muted transition hover:text-brick"
            aria-label="Limpiar filtros"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
    </form>
  );
}
