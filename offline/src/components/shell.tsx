import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  Clock3,
  GitBranch,
  Heart,
  MapPin,
  Menu,
  Moon,
  Route,
  Scroll,
  Search,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "../lib/router";
import { BIBLE_ATTRIBUTION, BIBLE_LICENSE_URL } from "@/lib/bible-meta";
import { BackButton } from "@/components/back-button";
import { ElegantCursor } from "@/components/elegant-cursor";

export type NavItem = { href: string; label: string };

export const PRIMARY_NAV: NavItem[] = [
  { href: "/biblia", label: "Biblia" },
  { href: "/personajes", label: "Personajes" },
  { href: "/linajes", label: "Linajes" },
  { href: "/genealogias", label: "Genealogías" },
  { href: "/cronologia", label: "Cronología" },
  { href: "/lugares", label: "Lugares" },
  { href: "/parentesco", label: "Parentesco" },
  { href: "/planes", label: "Planes" },
];

const DRAWER_NAV: NavItem[] = [
  { href: "/", label: "Inicio" },
  { href: "/biblia", label: "Biblia completa" },
  { href: "/buscar", label: "Buscar" },
  { href: "/personajes", label: "Personajes" },
  { href: "/linajes", label: "Linajes" },
  { href: "/genealogias", label: "Genealogías en paralelo" },
  { href: "/arbol", label: "Árbol unificado" },
  { href: "/cronologia", label: "Cronología" },
  { href: "/lugares", label: "Lugares" },
  { href: "/parentesco", label: "Calculadora de parentesco" },
  { href: "/planes", label: "Planes de estudio" },
  { href: "/mi-espacio", label: "Mi espacio" },
  { href: "/estadisticas", label: "Estadísticas" },
];

export function TreeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 21v-7M12 14c0-3.2 2.4-5 5-5M12 14c0-3.2-2.4-5-5-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="12" cy="4.5" r="2.2" fill="currentColor" />
      <circle cx="5.5" cy="7" r="1.7" fill="currentColor" opacity=".75" />
      <circle cx="18.5" cy="7" r="1.7" fill="currentColor" opacity=".75" />
      <circle cx="12" cy="21" r="1.2" fill="currentColor" opacity=".55" />
    </svg>
  );
}

type Theme = "light" | "sepia" | "dark";
const THEME_ORDER: Theme[] = ["light", "sepia", "dark"];
const THEME_LABELS: Record<Theme, { label: string; next: string }> = {
  light: { label: "Tema claro", next: "Cambiar a tema pergamino" },
  sepia: { label: "Tema pergamino", next: "Cambiar a tema oscuro" },
  dark: { label: "Tema oscuro", next: "Cambiar a tema claro" },
};

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem("toledot-theme");
    if (stored === "dark" || stored === "sepia" || stored === "light") return stored;
  } catch {
    /* almacenamiento no disponible */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("sepia", theme === "sepia");
  root.dataset.theme = theme;
  try {
    localStorage.setItem("toledot-theme", theme);
  } catch {
    /* almacenamiento no disponible */
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const root = document.documentElement;
    setTheme(root.classList.contains("dark") ? "dark" : root.classList.contains("sepia") ? "sepia" : "light");
  }, []);

  function cycle() {
    const next = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
    setTheme(next);
    applyTheme(next);
  }

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={mounted ? `${THEME_LABELS[theme].label}. ${THEME_LABELS[theme].next}` : "Cambiar tema de color"}
      title={mounted ? THEME_LABELS[theme].label : "Tema"}
      className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
    >
      {mounted && theme === "dark" ? (
        <Moon className="size-4" />
      ) : mounted && theme === "sepia" ? (
        <Scroll className="size-4" />
      ) : (
        <Sun className="size-4" />
      )}
    </button>
  );
}

function isActive(path: string, href: string): boolean {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { route } = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Menú de navegación">
      <button
        type="button"
        aria-label="Cerrar menú"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        id="menu-movil"
        className="absolute inset-y-0 right-0 flex w-80 max-w-[86vw] flex-col overflow-y-auto border-l border-line bg-bg p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-display text-lg font-semibold">
            <span className="grid size-8 place-items-center rounded-lg border border-accent/25 bg-accent-soft text-accent">
              <TreeMark className="size-5" />
            </span>
            Toledot
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-5" />
          </button>
        </div>

        <p className="mt-4 rounded-lg border border-accent/20 bg-accent-soft/30 px-3 py-2 text-[11px] leading-relaxed text-muted">
          Aplicación completa en tu teléfono. Funciona sin conexión y sin computadora.
        </p>

        <nav className="mt-4 flex flex-col gap-0.5" aria-label="Secciones de Toledot">
          {DRAWER_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              aria-current={isActive(route.path, item.href) ? "page" : undefined}
              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${
                isActive(route.path, item.href)
                  ? "bg-surface-2 text-accent"
                  : "text-fg hover:bg-surface-2"
              }`}
            >
              {item.label}
              <ChevronRight className="size-4 opacity-40" />
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { route } = useRouter();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Cierra el menú al navegar y devuelve el foco al botón que lo abrió.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      return;
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      menuButtonRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [route.path]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido-principal"
        className="skip-link"
        onClick={(event) => {
          // Evita cambiar el hash: en esta app el hash contiene la ruta actual.
          event.preventDefault();
          const main = document.getElementById("contenido-principal");
          main?.focus();
          main?.scrollIntoView({ block: "start" });
        }}
      >
        Saltar al contenido principal
      </a>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/85 backdrop-blur-xl">
        <div className="container-page flex h-16 items-center gap-2 sm:gap-4">
          <BackButton />
          <Link href="/" className="group flex shrink-0 items-center gap-2 sm:gap-2.5" aria-label="Toledot, inicio">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-accent/25 bg-accent-soft text-accent shadow-sm transition group-hover:border-accent/50 sm:size-9">
              <TreeMark className="size-5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-base font-semibold tracking-tight sm:text-lg">Toledot</span>
              <span className="mt-0.5 hidden text-[9px] font-medium uppercase tracking-[0.12em] text-muted min-[360px]:block sm:text-[10px] sm:tracking-[0.18em]">
                Genealogías bíblicas
              </span>
            </span>
          </Link>

          <nav className="ml-3 hidden items-center gap-0.5 xl:flex" aria-label="Navegación principal">
            {PRIMARY_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(route.path, item.href) ? "page" : undefined}
                className={`rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                  isActive(route.path, item.href)
                    ? "bg-surface-2 text-accent"
                    : "text-muted hover:bg-surface-2 hover:text-fg"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
            <Link
              href="/buscar"
              aria-label="Buscar en Toledot"
              title="Buscar"
              className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
            >
              <Search className="size-4" />
            </Link>
            <Link
              href="/mi-espacio"
              aria-label="Mi espacio: favoritos, notas y colecciones"
              title="Mi espacio"
              className={`hidden size-9 place-items-center rounded-lg transition hover:bg-surface-2 hover:text-fg sm:grid ${
                isActive(route.path, "/mi-espacio") ? "text-accent" : "text-muted"
              }`}
            >
              <Heart className="size-4" />
            </Link>
            <ThemeToggle />
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-label="Abrir menú"
              aria-expanded={open}
              aria-controls="menu-movil"
              className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg xl:hidden"
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </header>

      <MobileDrawer open={open} onClose={() => setOpen(false)} />

      <main id="contenido-principal" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>

      <ElegantCursor />

      <footer className="border-t border-line/70 bg-surface/40">
        <div className="container-page grid gap-8 py-10 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl border border-accent/25 bg-accent-soft text-accent">
                <TreeMark className="size-5" />
              </span>
              <span>
                <span className="block font-display text-lg font-semibold leading-none">Toledot</span>
                <span className="mt-1 block text-[9px] font-medium uppercase tracking-[0.18em] text-muted">
                  Genealogías de la Biblia
                </span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Toda la genealogía de la Biblia en tu teléfono: personajes, parentescos, edades,
              linajes, cronología, lugares, la Biblia completa y planes de estudio.
            </p>
            <p className="mt-3 inline-flex items-start gap-2 rounded-lg border border-emerald-700/20 bg-emerald-700/5 px-3 py-2 text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-300">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-600" />
              Edición offline: todo el contenido está incluido en la aplicación y funciona sin
              conexión ni computadora.
            </p>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">Explorar</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-muted">
              {[
                { href: "/biblia", label: "Biblia", icon: <BookOpen className="size-3.5" /> },
                { href: "/personajes", label: "Personajes", icon: <Users className="size-3.5" /> },
                { href: "/linajes", label: "Linajes", icon: <GitBranch className="size-3.5" /> },
                { href: "/cronologia", label: "Cronología", icon: <Clock3 className="size-3.5" /> },
                { href: "/lugares", label: "Lugares", icon: <MapPin className="size-3.5" /> },
                { href: "/parentesco", label: "Parentesco", icon: <Route className="size-3.5" /> },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex items-center gap-1.5 hover:text-accent">
                    {item.icon}
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">Tu estudio</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link href="/arbol" className="hover:text-accent">Árbol unificado</Link></li>
              <li><Link href="/planes" className="hover:text-accent">Planes de estudio</Link></li>
              <li><Link href="/mi-espacio" className="hover:text-accent">Mi espacio</Link></li>
              <li><Link href="/estadisticas" className="hover:text-accent">Récords y estadísticas</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-line/60">
          <div className="container-page flex flex-col gap-2 py-5 text-[11px] leading-relaxed text-muted/80 md:flex-row md:items-start md:justify-between">
            <p className="max-w-3xl">
              Texto bíblico:{" "}
              <a
                href={BIBLE_LICENSE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-accent"
              >
                {BIBLE_ATTRIBUTION}
              </a>
              . Las fechas y edades se muestran tal como la Escritura las declara; cuando no se
              revelan, se indica así.
            </p>
            <p className="shrink-0">Toledot · Edición offline para Android</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function HeroSearch({ initial = "" }: { initial?: string }) {
  const [query, setQuery] = useState(initial);
  const { navigate } = useRouter();

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = query.trim();
    navigate(clean ? `/buscar?q=${encodeURIComponent(clean)}` : "/buscar");
  }

  return (
    <div>
      <form onSubmit={submit} role="search" className="card flex items-center gap-2 p-1.5">
        <Search className="ml-2.5 size-4.5 shrink-0 text-accent" aria-hidden />
        <label htmlFor="hero-search" className="sr-only">
          Buscar personajes, versículos o referencias
        </label>
        <input
          id="hero-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Busca un personaje, un versículo o «Juan 3:16»…"
          autoComplete="off"
          enterKeyHint="search"
          className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-sm font-semibold text-white transition hover:brightness-110 sm:px-4"
        >
          Buscar
          <ChevronRight className="size-4" />
        </button>
      </form>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
        <span>Prueba:</span>
        {["Matusalén", "Rut", "Juan 3:16", "corona de justicia"].map((example) => (
          <Link
            key={example}
            href={`/buscar?q=${encodeURIComponent(example)}`}
            className="rounded-full border border-line/80 bg-surface/60 px-2.5 py-0.5 font-medium transition hover:border-accent/40 hover:text-accent"
          >
            {example}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function Splash({ label = "Cargando la Biblia y las genealogías…" }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-6 text-center">
      <div>
        <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-accent/25 bg-accent-soft text-accent shadow-sm">
          <TreeMark className="size-8" />
        </div>
        <p className="mt-4 font-display text-3xl font-semibold tracking-tight">Toledot</p>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
          Genealogías de la Biblia
        </p>
        <p className="mt-5 text-sm text-muted" role="status">
          {label}
        </p>
      </div>
    </div>
  );
}

export function FatalError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-5 py-10 text-center">
      <div className="card max-w-md p-7">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-brick/10 text-brick">
          <Scroll className="size-6" />
        </div>
        <h1 className="mt-4 font-display text-xl font-semibold">No se pudo cargar la aplicación</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Ocurrió un problema al leer los datos incluidos en Toledot. Vuelve a intentarlo; si
          persiste, reinstala la aplicación.
        </p>
        <p className="mt-3 rounded-lg bg-surface-2/70 px-3 py-2 text-[11px] text-muted">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          Reintentar
        </button>
      </div>
    </div>
  );
}

export function NotFound({ title = "No encontramos esta página", description = "La dirección no existe o el contenido solicitado no está disponible en Toledot." }: { title?: string; description?: string }) {
  return (
    <div className="container-page py-16">
      <div className="card mx-auto max-w-lg p-8 text-center">
        <p className="font-display text-6xl font-semibold text-accent/70">404</p>
        <h1 className="mt-3 font-display text-xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/" className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white">
            Ir al inicio
          </Link>
          <Link href="/buscar" className="rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold hover:border-accent/40 hover:text-accent">
            Buscar
          </Link>
        </div>
      </div>
    </div>
  );
}

export function BreadcrumbBar({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <div className="border-b border-line/70 bg-surface/40">
      <div className="container-page py-6">
        <nav aria-label="Migas de pan" className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
          {items.map((item, index) => (
            <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
              {index > 0 && <span className="text-line">/</span>}
              {item.href ? (
                <Link href={item.href} className="hover:text-accent">
                  {item.label}
                </Link>
              ) : (
                <span className="text-fg">{item.label}</span>
              )}
            </span>
          ))}
        </nav>
      </div>
    </div>
  );
}
