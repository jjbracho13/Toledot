import { useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Clock3,
  Download,
  FolderHeart,
  FolderPlus,
  GraduationCap,
  Heart,
  History,
  NotebookPen,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { studyPlans } from "@/data/study-plans";
import { useBible } from "../lib/bible";
import { graph, peopleAlphabetical } from "../lib/data";
import { useRouter } from "../lib/router";
import {
  STORE_KEYS,
  formatStoredDate,
  useCollections,
  useFavorites,
  useNotes,
  usePlanProgress,
  useSearchHistory,
  writeStored,
  type LocalCollection,
  type LocalNote,
  type PlanProgressMap,
  type SearchHistoryEntry,
} from "../lib/store";
import { EmptyState, PageHeader, PersonAvatar, Stat, Tag } from "@/components/ui";
import { PersonCard } from "@/components/person-card";

type SectionId = "favoritos" | "notas" | "colecciones" | "planes" | "historial" | "datos";

declare global {
  interface Window {
    /** Puente nativo de la APK Android para guardar copias de seguridad. */
    ToledotAndroid?: {
      exportBackup?: (filename: string, content: string) => void;
    };
    /** Puentes nativos de la app iOS (WKWebView) para copias de seguridad. */
    webkit?: {
      messageHandlers?: {
        toledotExport?: { postMessage?: (message: unknown) => void };
        toledotImport?: { postMessage?: (message: unknown) => void };
      };
    };
    /** La app iOS llama a esta función con el texto JSON de la copia elegida. */
    __toledotApplyBackup?: (content: string) => void;
  }
}

const SECTIONS: { id: SectionId; label: string; icon: React.ReactNode }[] = [
  { id: "favoritos", label: "Favoritos", icon: <Heart className="size-3.5" /> },
  { id: "notas", label: "Notas", icon: <NotebookPen className="size-3.5" /> },
  { id: "colecciones", label: "Colecciones", icon: <FolderHeart className="size-3.5" /> },
  { id: "planes", label: "Planes", icon: <GraduationCap className="size-3.5" /> },
  { id: "historial", label: "Historial", icon: <History className="size-3.5" /> },
  { id: "datos", label: "Copia de seguridad", icon: <Download className="size-3.5" /> },
];

function isSection(value: string | null): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function MySpacePage({ query }: { query: URLSearchParams }) {
  const { navigate } = useRouter();
  const { favorites } = useFavorites();
  const { notes } = useNotes();
  const { collections } = useCollections();
  const { progress } = usePlanProgress();
  const { history } = useSearchHistory();
  const { bible } = useBible();

  const requested = query.get("seccion");
  const section: SectionId = isSection(requested) ? requested : "favoritos";

  const planSteps = Object.values(progress).reduce((sum, steps) => sum + steps.length, 0);
  const startedPlans = studyPlans.filter((plan) => (progress[plan.id]?.length ?? 0) > 0).length;

  return (
    <>
      <PageHeader
        eyebrow="Tu estudio"
        title="Mi espacio"
        description="Tu espacio personal de estudio vive dentro de este teléfono: favoritos, notas, colecciones, progreso de planes e historial de búsquedas. No necesita cuenta ni conexión, y nada de esto sale del dispositivo."
      >
        <p className="inline-flex max-w-2xl items-start gap-2 rounded-xl border border-emerald-700/20 bg-emerald-700/5 px-3 py-2 text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-300">
          <BookOpen className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Los datos se guardan en el almacenamiento local de la aplicación. Puedes exportar una
            copia de seguridad y restaurarla más adelante desde la pestaña «Copia de seguridad».
          </span>
        </p>
      </PageHeader>

      <section className="container-page py-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Favoritos"
            value={favorites.length}
            hint="Personajes guardados"
            icon={<Heart className="size-4" />}
          />
          <Stat
            label="Notas"
            value={notes.length}
            hint="Observaciones personales"
            icon={<NotebookPen className="size-4" />}
          />
          <Stat
            label="Colecciones"
            value={collections.length}
            hint="Listas temáticas propias"
            icon={<FolderHeart className="size-4" />}
          />
          <Stat
            label="Pasos de planes"
            value={planSteps}
            hint={`${startedPlans} ${startedPlans === 1 ? "plan iniciado" : "planes iniciados"}`}
            icon={<GraduationCap className="size-4" />}
          />
        </div>

        <nav
          aria-label="Secciones de Mi espacio"
          className="mt-8 flex flex-wrap gap-1.5 rounded-2xl border border-line/70 bg-surface/60 p-1.5"
        >
          {SECTIONS.map((item) => (
            <Link
              key={item.id}
              href={`/mi-espacio?seccion=${item.id}`}
              aria-current={section === item.id ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                section === item.id
                  ? "bg-accent text-white shadow-sm"
                  : "text-muted hover:bg-surface-2 hover:text-fg"
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-8">
          {section === "favoritos" && <FavoritesSection favorites={favorites} />}
          {section === "notas" && <NotesSection notes={notes} />}
          {section === "colecciones" && <CollectionsSection />}
          {section === "planes" && <PlansSection />}
          {section === "historial" && <HistorySection history={history} />}
          {section === "datos" && <BackupSection />}
        </div>

        {bible && (
          <p className="mt-12 text-[11px] text-muted">
            <Link href="/biblia" className="font-semibold text-accent hover:underline">
              Abrir la Biblia completa
            </Link>{" "}
            · {bible.totalVerses.toLocaleString("es-ES")} versículos disponibles sin conexión.
            {" "}
            <button
              type="button"
              onClick={() => navigate("/personajes")}
              className="font-semibold text-accent hover:underline"
            >
              Explorar personajes
            </button>
          </p>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Favoritos                                                          */
/* ------------------------------------------------------------------ */

function FavoritesSection({ favorites }: { favorites: string[] }) {
  const { toggle } = useFavorites();
  const people = favorites.map((id) => graph.byId.get(id)).filter((p) => p !== undefined);

  if (people.length === 0) {
    return (
      <EmptyState
        title="Aún no tienes favoritos"
        description="Abre cualquier ficha y pulsa «Guardar personaje» para añadirlo aquí."
        action={
          <Link
            href="/personajes"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
          >
            <BookMarked className="size-4" />
            Explorar personajes
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <Heart className="size-5 text-brick" />
        Tus personajes favoritos
      </h2>
      <p className="mt-1 text-sm text-muted">Los personajes que guardaste para volver a ellos.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {people.map((person) => (
          <div key={person.id} className="flex flex-col gap-1.5">
            <PersonCard person={person} />
            <button
              type="button"
              onClick={() => toggle(person.id)}
              className="inline-flex items-center gap-1 self-start rounded-md px-2 py-1 text-[11px] font-semibold text-muted transition hover:bg-brick/10 hover:text-brick"
            >
              <X className="size-3.5" />
              Quitar de favoritos
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Notas                                                              */
/* ------------------------------------------------------------------ */

function NotesSection({ notes }: { notes: LocalNote[] }) {
  const { deleteNote } = useNotes();

  if (notes.length === 0) {
    return (
      <EmptyState
        title="Aún no has escrito notas"
        description="Entra en la ficha de un personaje y usa el editor de notas para empezar. Tus notas se quedan en este teléfono."
        action={
          <Link
            href="/personajes"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
          >
            Elegir un personaje
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <NotebookPen className="size-5 text-accent" />
        Tus notas
      </h2>
      <p className="mt-1 text-sm text-muted">
        Observaciones que escribiste en las fichas. Se guardan solo en este dispositivo.
      </p>
      <ul className="mt-4 space-y-3">
        {notes.map((note) => {
          const person = graph.byId.get(note.personId);
          return (
            <li key={note.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <Link
                  href={`/persona/${note.personId}`}
                  className="font-display text-lg font-semibold hover:text-accent"
                >
                  {person?.name ?? note.personId}
                </Link>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                  <Clock3 className="size-3.5" />
                  {formatStoredDate(note.createdAt)}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fg/90">
                {note.content}
              </p>
              {note.updatedAt !== note.createdAt && (
                <p className="mt-1 text-[10px] uppercase tracking-wider text-muted">
                  Editada · {formatStoredDate(note.updatedAt)}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2">
                <Link
                  href={`/persona/${note.personId}`}
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Abrir ficha de {person?.name ?? "el personaje"}
                </Link>
                <button
                  type="button"
                  onClick={() => deleteNote(note.id)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted transition hover:bg-brick/10 hover:text-brick"
                >
                  <Trash2 className="size-3.5" />
                  Eliminar
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Colecciones                                                        */
/* ------------------------------------------------------------------ */

function CollectionsSection() {
  const { collections, createCollection } = useCollections();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const created = createCollection(name, description);
    if (!created) return;
    setName("");
    setDescription("");
  }

  return (
    <div>
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <FolderHeart className="size-5 text-accent" />
        Tus colecciones
      </h2>
      <p className="mt-1 text-sm text-muted">
        Agrupa personajes por temas, linajes o estudios propios. Las colecciones se guardan en
        este teléfono.
      </p>

      <form onSubmit={submit} className="card mt-4 space-y-3 p-4 md:p-5">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
          <FolderPlus className="size-4 text-accent" />
          Nueva colección
        </h3>
        <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              Nombre
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              placeholder="Mujeres valientes"
              className="mt-1.5 h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none placeholder:text-muted/60 focus:border-accent/60"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              Descripción (opcional)
            </span>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={240}
              placeholder="Personajes que quiero estudiar este mes"
              className="mt-1.5 h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none placeholder:text-muted/60 focus:border-accent/60"
            />
          </label>
          <button
            type="submit"
            disabled={name.trim().length === 0}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-4" />
            Crear colección
          </button>
        </div>
      </form>

      {collections.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Aún no tienes colecciones"
            description="Crea la primera arriba para agrupar personajes por temas. También puedes añadir personajes desde sus fichas."
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {collections.map((collection) => (
            <CollectionCard key={collection.id} collection={collection} />
          ))}
        </div>
      )}
    </div>
  );
}

function CollectionCard({ collection }: { collection: LocalCollection }) {
  const { deleteCollection, renameCollection, toggleItem, addItem } = useCollections();
  const [personId, setPersonId] = useState("");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(collection.name);
  const [description, setDescription] = useState(collection.description);

  function add() {
    if (!personId) return;
    addItem(collection.id, personId);
    setPersonId("");
  }

  function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    renameCollection(collection.id, name, description);
    setEditing(false);
  }

  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-xl font-semibold">{collection.name}</h3>
          {collection.description && (
            <p className="mt-1 text-sm leading-relaxed text-muted">{collection.description}</p>
          )}
          <p className="mt-1 text-[11px] text-muted">
            {collection.items.length} {collection.items.length === 1 ? "personaje" : "personajes"} ·
            creada el {new Date(collection.createdAt).toLocaleDateString("es-ES")}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setName(collection.name);
              setDescription(collection.description);
              setEditing((value) => !value);
            }}
            className="rounded-md px-2 py-1 text-[11px] font-semibold text-muted transition hover:bg-surface-2 hover:text-accent"
          >
            {editing ? "Cancelar" : "Editar"}
          </button>
          <button
            type="button"
            onClick={() => deleteCollection(collection.id)}
            aria-label={`Eliminar colección ${collection.name}`}
            className="rounded-md px-2 py-1 text-[11px] font-semibold text-muted transition hover:bg-brick/10 hover:text-brick"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>

      {editing && (
        <form onSubmit={saveEdit} className="mt-3 space-y-2 rounded-xl border border-line/70 bg-surface-2/40 p-3">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            aria-label="Nombre de la colección"
            className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/60"
          />
          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={240}
            aria-label="Descripción de la colección"
            placeholder="Descripción (opcional)"
            className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/60"
          />
          <button
            type="submit"
            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
          >
            Guardar cambios
          </button>
        </form>
      )}

      <div className="mt-4">
        {collection.items.length === 0 ? (
          <p className="text-xs text-muted">La colección está vacía. Añade un personaje:</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {collection.items.map((id) => {
              const person = graph.byId.get(id);
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2/60 py-0.5 pl-2.5 pr-1 text-[11px] font-medium"
                >
                  <Link href={`/persona/${id}`} className="hover:text-accent">
                    {person?.name ?? id}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleItem(collection.id, id)}
                    aria-label={`Quitar a ${person?.name ?? id} de ${collection.name}`}
                    className="grid size-4 place-items-center rounded-full text-muted transition hover:bg-brick/10 hover:text-brick"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <select
          value={personId}
          onChange={(event) => setPersonId(event.target.value)}
          aria-label={`Añadir personaje a ${collection.name}`}
          className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-bg/60 px-2.5 text-sm outline-none focus:border-accent/60"
        >
          <option value="">Elige un personaje…</option>
          {peopleAlphabetical.map((person) => (
            <option key={person.id} value={person.id} disabled={collection.items.includes(person.id)}>
              {person.name} {person.title ? `— ${person.title}` : ""}
              {collection.items.includes(person.id) ? " (ya incluido)" : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={add}
          disabled={!personId}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-3.5" />
          Añadir
        </button>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/*  Planes                                                             */
/* ------------------------------------------------------------------ */

function PlansSection() {
  const { progress, resetPlan } = usePlanProgress();

  return (
    <div>
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <GraduationCap className="size-5 text-accent" />
        Tus planes de estudio
      </h2>
      <p className="mt-1 text-sm text-muted">
        Tu avance en cada itinerario de lectura. Puedes continuar donde lo dejaste o reiniciar un
        plan.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {studyPlans.map((plan) => {
          const done = progress[plan.id]?.length ?? 0;
          const percent = Math.round((done / plan.steps.length) * 100);
          return (
            <article key={plan.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
                    {plan.subtitle}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-semibold">{plan.name}</h3>
                </div>
                <Tag tone={done > 0 ? "accent" : "neutral"}>{percent}%</Tag>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted">
                {done} de {plan.steps.length} pasos completados
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  href={`/planes/${plan.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                >
                  {done > 0 ? "Continuar plan" : "Comenzar plan"}
                  <ArrowRight className="size-3.5" />
                </Link>
                {done > 0 && (
                  <button
                    type="button"
                    onClick={() => resetPlan(plan.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brick"
                  >
                    <RotateCcw className="size-3.5" />
                    Reiniciar progreso
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Historial                                                          */
/* ------------------------------------------------------------------ */

function HistorySection({ history }: { history: SearchHistoryEntry[] }) {
  const { clear } = useSearchHistory();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
            <History className="size-5 text-accent" />
            Historial de búsquedas
          </h2>
          <p className="mt-1 text-sm text-muted">
            Las últimas búsquedas guardadas en este dispositivo.
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-muted transition hover:border-brick/30 hover:text-brick"
          >
            <Trash2 className="size-3.5" />
            Borrar historial
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Sin búsquedas recientes"
            description="Cuando busques personajes o versículos, aparecerán aquí para volver a ellos con un toque."
            action={
              <Link
                href="/buscar"
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
              >
                <Search className="size-4" />
                Ir a buscar
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {history.map((entry) => (
            <li key={`${entry.tipo}-${entry.q}`}>
              <Link
                href={`/buscar?q=${encodeURIComponent(entry.q)}${
                  entry.tipo === "versiculos" ? "&tipo=versiculos" : "&tipo=personajes"
                }`}
                className="group card flex items-center justify-between gap-3 p-3.5 transition hover:border-accent/40"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {entry.tipo === "versiculos" ? (
                    <BookOpen className="size-4 shrink-0 text-accent" />
                  ) : (
                    <Users className="size-4 shrink-0 text-accent" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium group-hover:text-accent">
                      {entry.q}
                    </span>
                    <span className="block text-[10px] uppercase tracking-wider text-muted">
                      {entry.tipo === "versiculos" ? "Texto bíblico" : "Personajes"} ·{" "}
                      {new Date(entry.at).toLocaleDateString("es-ES")}
                    </span>
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted/60 transition group-hover:text-accent" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Copia de seguridad                                                 */
/* ------------------------------------------------------------------ */

function readRaw(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const EMPTY_VALUES: Record<(typeof STORE_KEYS)[keyof typeof STORE_KEYS], unknown> = {
  [STORE_KEYS.favorites]: [],
  [STORE_KEYS.notes]: [],
  [STORE_KEYS.collections]: [],
  [STORE_KEYS.planProgress]: {},
  [STORE_KEYS.searchHistory]: [],
};

function BackupSection() {
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  function exportBackup() {
    const data: Record<string, unknown> = {
      app: "Toledot",
      version: 1,
      exportedAt: new Date().toISOString(),
    };
    for (const key of Object.values(STORE_KEYS)) data[key] = readRaw(key) ?? EMPTY_VALUES[key];
    const filename = `toledot-copia-${new Date().toISOString().slice(0, 10)}.json`;
    const json = JSON.stringify(data, null, 2);
    if (window.ToledotAndroid?.exportBackup) {
      try {
        window.ToledotAndroid.exportBackup(filename, json);
        setFailed(false);
        setMessage("Elige dónde guardar la copia de seguridad en tu teléfono.");
      } catch {
        setFailed(true);
        setMessage("No se pudo abrir el selector para guardar la copia de seguridad.");
      }
      return;
    }
    const iosExport = window.webkit?.messageHandlers?.toledotExport;
    if (iosExport?.postMessage) {
      try {
        iosExport.postMessage({ filename, content: json });
        setFailed(false);
        setMessage("Elige dónde guardar la copia de seguridad en tu teléfono.");
      } catch {
        setFailed(true);
        setMessage("No se pudo abrir el selector para guardar la copia de seguridad.");
      }
      return;
    }
    try {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFailed(false);
      setMessage("Copia de seguridad descargada.");
    } catch {
      setFailed(true);
      setMessage("No se pudo descargar la copia de seguridad en este dispositivo.");
    }
  }

  async function applyBackupText(text: string) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      let restored = 0;
      for (const key of Object.values(STORE_KEYS)) {
        if (!(key in parsed)) continue;
        const value = parsed[key];
        const expected = EMPTY_VALUES[key];
        const sameType =
          Array.isArray(expected) ? Array.isArray(value) : typeof value === typeof expected;
        if (!sameType) continue;
        writeStored(key, value);
        restored += 1;
      }
      if (restored === 0) {
        setFailed(true);
        setMessage("El archivo no contiene datos reconocibles de Toledot.");
        return;
      }
      setFailed(false);
      setMessage(`Copia restaurada: ${restored} ${restored === 1 ? "grupo de datos" : "grupos de datos"}.`);
    } catch {
      setFailed(true);
      setMessage("No se pudo leer el archivo. Debe ser una copia de seguridad JSON de Toledot.");
    }
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await applyBackupText(await file.text());
  }

  // El selector nativo de iOS lee el archivo y llama a esta función con su contenido.
  useEffect(() => {
    window.__toledotApplyBackup = (content: string) => {
      void applyBackupText(content);
    };
    return () => {
      delete window.__toledotApplyBackup;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const iosImport = window.webkit?.messageHandlers?.toledotImport;

  function resetAll() {
    for (const key of Object.values(STORE_KEYS)) {
      writeStored(key, EMPTY_VALUES[key]);
    }
    setFailed(false);
    setMessage("Se borraron todos tus datos personales guardados en este teléfono.");
  }

  return (
    <div>
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <Download className="size-5 text-accent" />
        Copia de seguridad
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
        Tus favoritos, notas, colecciones, planes e historial solo existen en este teléfono.
        Exporta una copia antes de cambiar de dispositivo o borrar los datos de la aplicación.
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <h3 className="font-display text-lg font-semibold">Exportar mis datos</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Descarga un archivo JSON con todo tu estudio personal. Puedes guardarlo en tus
            documentos o compartirlo contigo mismo.
          </p>
          <button
            type="button"
            onClick={exportBackup}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
          >
            <Download className="size-4" />
            Descargar copia
          </button>
        </div>

        <div className="card p-5">
          <h3 className="font-display text-lg font-semibold">Restaurar una copia</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Selecciona un archivo exportado por Toledot. Se reemplazarán los datos actuales de
            las secciones incluidas en la copia.
          </p>
          {iosImport?.postMessage ? (
            <button
              type="button"
              onClick={() => iosImport.postMessage?.({})}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
            >
              <Upload className="size-4" />
              Elegir archivo…
            </button>
          ) : (
            <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent">
              <Upload className="size-4" />
              Elegir archivo…
              <input type="file" accept="application/json,.json" onChange={importBackup} className="sr-only" />
            </label>
          )}
        </div>
      </div>

      {message && (
        <p
          role="status"
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            failed
              ? "border-brick/30 bg-brick/5 text-brick"
              : "border-emerald-700/20 bg-emerald-700/5 text-emerald-800 dark:text-emerald-300"
          }`}
        >
          {message}
        </p>
      )}

      <div className="mt-6 rounded-xl border border-brick/25 bg-brick/5 p-5">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-brick">
          <Trash2 className="size-4" />
          Borrar todos mis datos
        </h3>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
          Elimina de este teléfono tus favoritos, notas, colecciones, progreso de planes e
          historial de búsquedas. El contenido bíblico y las genealogías no se modifican.
        </p>
        <ConfirmReset onConfirm={resetAll} />
      </div>
    </div>
  );
}

function ConfirmReset({ onConfirm }: { onConfirm: () => void }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-brick/30 px-4 py-2 text-sm font-semibold text-brick transition hover:bg-brick/10"
      >
        <Trash2 className="size-4" />
        Borrar todos mis datos
      </button>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-brick/30 bg-surface p-3">
      <p className="text-xs font-semibold text-brick">¿Seguro? Esta acción no se puede deshacer.</p>
      <button
        type="button"
        onClick={() => {
          onConfirm();
          setConfirming(false);
        }}
        className="rounded-lg bg-brick px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
      >
        Sí, borrar todo
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-muted transition hover:text-fg"
      >
        Cancelar
      </button>
    </div>
  );
}
