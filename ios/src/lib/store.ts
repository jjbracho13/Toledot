import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Almacenamiento local de la app offline: favoritos, notas, colecciones,
 * progreso de planes e historial. Todo vive en el teléfono (localStorage).
 */
const STORE_EVENT = "toledot:store";

export function newId(prefix = "id"): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch {
    /* usa el respaldo */
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStored<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento lleno o deshabilitado */
  }
  window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: key }));
}

export function useStoredValue<T>(key: string, fallback: T) {
  const fallbackRef = useRef(fallback);
  const [value, setValue] = useState<T>(() => readStored(key, fallbackRef.current));

  useEffect(() => {
    const sync = (event: Event) => {
      if (event instanceof CustomEvent && event.detail !== key) return;
      setValue(readStored(key, fallbackRef.current));
    };
    window.addEventListener(STORE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STORE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);

  const update = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved =
          typeof next === "function" ? (next as (prev: T) => T)(previous) : next;
        writeStored(key, resolved);
        return resolved;
      });
    },
    [key],
  );

  return [value, update] as const;
}

export const STORE_KEYS = {
  favorites: "toledot-offline-favorites",
  notes: "toledot-offline-notes",
  collections: "toledot-offline-collections",
  planProgress: "toledot-offline-plan-progress",
  searchHistory: "toledot-offline-search-history",
} as const;

export type LocalNote = {
  id: string;
  personId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type LocalCollection = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  items: string[];
};

export type PlanProgressMap = Record<string, number[]>;

export function useFavorites() {
  const [favorites, setFavorites] = useStoredValue<string[]>(STORE_KEYS.favorites, []);
  const toggle = useCallback(
    (personId: string) => {
      setFavorites((current) =>
        current.includes(personId)
          ? current.filter((id) => id !== personId)
          : [...current, personId],
      );
    },
    [setFavorites],
  );
  return { favorites, setFavorites, toggle };
}

export function useNotes() {
  const [notes, setNotes] = useStoredValue<LocalNote[]>(STORE_KEYS.notes, []);
  const addNote = useCallback(
    (personId: string, content: string) => {
      const clean = content.trim();
      if (!clean) return null;
      const now = new Date().toISOString();
      const note: LocalNote = {
        id: newId("nota"),
        personId,
        content: clean,
        createdAt: now,
        updatedAt: now,
      };
      setNotes((current) => [note, ...current]);
      return note;
    },
    [setNotes],
  );
  const updateNote = useCallback(
    (id: string, content: string) => {
      const clean = content.trim();
      if (!clean) return;
      setNotes((current) =>
        current.map((note) =>
          note.id === id
            ? { ...note, content: clean, updatedAt: new Date().toISOString() }
            : note,
        ),
      );
    },
    [setNotes],
  );
  const deleteNote = useCallback(
    (id: string) => setNotes((current) => current.filter((note) => note.id !== id)),
    [setNotes],
  );
  return { notes, setNotes, addNote, updateNote, deleteNote };
}

export function useCollections() {
  const [collections, setCollections] = useStoredValue<LocalCollection[]>(
    STORE_KEYS.collections,
    [],
  );
  const createCollection = useCallback(
    (name: string, description = "") => {
      const clean = name.trim();
      if (!clean) return null;
      const collection: LocalCollection = {
        id: newId("coleccion"),
        name: clean,
        description: description.trim(),
        createdAt: new Date().toISOString(),
        items: [],
      };
      setCollections((current) => [...current, collection]);
      return collection;
    },
    [setCollections],
  );
  const deleteCollection = useCallback(
    (id: string) => setCollections((current) => current.filter((item) => item.id !== id)),
    [setCollections],
  );
  const renameCollection = useCallback(
    (id: string, name: string, description: string) => {
      const clean = name.trim();
      if (!clean) return;
      setCollections((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, name: clean, description: description.trim() }
            : item,
        ),
      );
    },
    [setCollections],
  );
  const toggleItem = useCallback(
    (collectionId: string, personId: string) => {
      setCollections((current) =>
        current.map((collection) => {
          if (collection.id !== collectionId) return collection;
          const exists = collection.items.includes(personId);
          return {
            ...collection,
            items: exists
              ? collection.items.filter((id) => id !== personId)
              : [...collection.items, personId],
          };
        }),
      );
    },
    [setCollections],
  );
  const addItem = useCallback(
    (collectionId: string, personId: string) => {
      setCollections((current) =>
        current.map((collection) =>
          collection.id === collectionId && !collection.items.includes(personId)
            ? { ...collection, items: [...collection.items, personId] }
            : collection,
        ),
      );
    },
    [setCollections],
  );
  return {
    collections,
    setCollections,
    createCollection,
    deleteCollection,
    renameCollection,
    toggleItem,
    addItem,
  };
}

export function usePlanProgress() {
  const [progress, setProgress] = useStoredValue<PlanProgressMap>(STORE_KEYS.planProgress, {});
  const toggleStep = useCallback(
    (planId: string, stepIndex: number) => {
      setProgress((current) => {
        const steps = new Set(current[planId] ?? []);
        if (steps.has(stepIndex)) steps.delete(stepIndex);
        else steps.add(stepIndex);
        return { ...current, [planId]: [...steps].sort((a, b) => a - b) };
      });
    },
    [setProgress],
  );
  const resetPlan = useCallback(
    (planId: string) => {
      setProgress((current) => ({ ...current, [planId]: [] }));
    },
    [setProgress],
  );
  return { progress, setProgress, toggleStep, resetPlan };
}

export type SearchHistoryEntry = {
  q: string;
  tipo: "personajes" | "versiculos";
  at: number;
};

export function useSearchHistory() {
  const [history, setHistory] = useStoredValue<SearchHistoryEntry[]>(
    STORE_KEYS.searchHistory,
    [],
  );
  const remember = useCallback(
    (query: string, tipo: "personajes" | "versiculos") => {
      const clean = query.trim();
      if (clean.length < 2) return;
      setHistory((current) =>
        [
          { q: clean, tipo, at: Date.now() },
          ...current.filter(
            (item) => !(item.q.toLowerCase() === clean.toLowerCase() && item.tipo === tipo),
          ),
        ].slice(0, 10),
      );
    },
    [setHistory],
  );
  const clear = useCallback(() => setHistory([]), [setHistory]);
  return { history, setHistory, remember, clear };
}

export function formatStoredDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short" }).format(date);
}
