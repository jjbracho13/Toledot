import Link from "next/link";
import { UserRound } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import { SearchCommand } from "./search-command";
import { ThemeToggle } from "./theme-toggle";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";
import { BackButton } from "./back-button";

const navLinks = [
  { href: "/biblia", label: "Biblia" },
  { href: "/personajes", label: "Personajes" },
  { href: "/linajes", label: "Linajes" },
  { href: "/genealogias", label: "Genealogías" },
  { href: "/cronologia", label: "Cronología" },
  { href: "/lugares", label: "Lugares" },
  { href: "/parentesco", label: "Parentesco" },
  { href: "/planes", label: "Planes" },
  { href: "/colecciones", label: "Colecciones" },
  { href: "/estadisticas", label: "Estadísticas" },
];

export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/80 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center gap-2 sm:gap-4">
        <BackButton />
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2 sm:gap-2.5"
          aria-label="Toledot, inicio"
        >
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

        <NavLinks links={navLinks} />

        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <SearchCommand />
          <ThemeToggle />
          <div className="hidden items-center gap-1.5 md:flex">
            {user ? (
              <>
                <Link
                  href="/mi-espacio"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-fg"
                >
                  <UserRound className="size-4" />
                  <span className="max-w-28 truncate">{user.name}</span>
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="rounded-lg px-2 py-2 text-xs font-medium text-muted transition hover:bg-surface-2 hover:text-brick"
                  >
                    Salir
                  </button>
                </form>
              </>
            ) : (
              <Link
                href="/entrar"
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-fg shadow-sm transition hover:border-accent/40 hover:text-accent"
              >
                <UserRound className="size-4" />
                Entrar
              </Link>
            )}
          </div>
          <MobileNav user={user ? { name: user.name } : null} links={navLinks} />
        </div>
      </div>
    </header>
  );
}

function TreeMark({ className }: { className?: string }) {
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
