"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History, Search, Trash2 } from "lucide-react";

const STORAGE_KEY = "toledot-search-history";
const MAX_ITEMS = 8;

export type HistoryEntry = {
  q: string;
  tipo: "personajes" | "versiculos";
  at: number;
};

function readHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryEntry =>
        Boolean(item) &&
        typeof (item as HistoryEntry).q === "string" &&
        ((item as HistoryEntry).tipo === "personajes" ||
          (item as HistoryEntry).tipo === "versiculos"),
    );
  } catch {
    return [];
  }
}

function writeHistory(entries: HistoryEntry[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event("toledot-history-change"));
  } catch {
    /* almacenamiento no disponible */
  }
}

/** Guarda la búsqueda actual en el historial local del navegador. */
export function SearchHistoryRecorder({
  query,
  tipo,
}: {
  query: string;
  tipo: "personajes" | "versiculos";
}) {
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) return;
    const current = readHistory().filter(
      (item) => !(item.q.toLowerCase() === clean.toLowerCase() && item.tipo === tipo),
    );
    const next: HistoryEntry[] = [
      { q: clean, tipo, at: Date.now() },
      ...current,
    ].slice(0, MAX_ITEMS);
    writeHistory(next);
  }, [query, tipo]);

  return null;
}

/** Muestra las últimas búsquedas guardadas solo en este dispositivo. */
export function SearchHistory({
  currentTipo = "personajes",
}: {
  currentTipo?: "personajes" | "versiculos";
}) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setEntries(readHistory());
    sync();
    setReady(true);
    window.addEventListener("toledot-history-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("toledot-history-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!ready || entries.length === 0) return null;

  return (
    <div className="mt-6 rounded-xl border border-line/70 bg-surface/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
          <History className="size-3.5 text-accent" />
          Búsquedas recientes en este dispositivo
        </h2>
        <button
          type="button"
          onClick={() => {
            writeHistory([]);
            setEntries([]);
          }}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-muted transition hover:bg-brick/10 hover:text-brick"
        >
          <Trash2 className="size-3" />
          Borrar historial
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {entries.map((entry) => (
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
