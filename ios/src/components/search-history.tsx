import { useEffect } from "react";
import Link from "next/link";
import { History, Search, Trash2 } from "lucide-react";
import { useSearchHistory, type SearchHistoryEntry } from "../lib/store";

/** Guarda la búsqueda actual en el historial local del teléfono. */
export function SearchHistoryRecorder({
  query,
  tipo,
}: {
  query: string;
  tipo: SearchHistoryEntry["tipo"];
}) {
  const { remember } = useSearchHistory();
  useEffect(() => {
    remember(query, tipo);
  }, [query, tipo, remember]);
  return null;
}

/** Muestra las últimas búsquedas guardadas solo en este dispositivo. */
export function SearchHistory({
  currentTipo = "personajes",
}: {
  currentTipo?: SearchHistoryEntry["tipo"];
}) {
  const { history, setHistory } = useSearchHistory();

  if (history.length === 0) return null;

  return (
    <div className="mt-6 rounded-xl border border-line/70 bg-surface/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
          <History className="size-3.5 text-accent" />
          Búsquedas recientes en este dispositivo
        </h2>
        <button
          type="button"
          onClick={() => setHistory([])}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-muted transition hover:bg-brick/10 hover:text-brick"
        >
          <Trash2 className="size-3" />
          Borrar historial
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {history.map((entry) => (
          <Link
            key={`${entry.tipo}-${entry.q}`}
            href={`/buscar?q=${encodeURIComponent(entry.q)}${
              entry.tipo === currentTipo ? "" : `&tipo=${entry.tipo}`
            }`}
            className="chip max-w-full hover:border-accent/40 hover:text-accent"
          >
            <Search className="size-3 shrink-0" />
            <span className="truncate">{entry.q}</span>
            {entry.tipo === "versiculos" && (
              <span className="text-[9px] uppercase tracking-wider text-accent">texto</span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
