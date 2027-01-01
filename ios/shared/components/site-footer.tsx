import Link from "next/link";
import { BookOpen, GitBranch, Landmark } from "lucide-react";

const EXPLORE_LINKS = [
  { href: "/biblia", label: "Biblia completa" },
  { href: "/personajes", label: "Todos los personajes" },
  { href: "/buscar", label: "Búsqueda avanzada" },
  { href: "/linajes", label: "Linajes principales" },
  { href: "/cronologia", label: "Línea de tiempo" },
  { href: "/genealogias", label: "Genealogías en paralelo" },
  { href: "/lugares", label: "Lugares bíblicos" },
  { href: "/parentesco", label: "Calculadora de parentesco" },
  { href: "/planes", label: "Planes de estudio" },
  { href: "/colecciones", label: "Colecciones" },
  { href: "/estadisticas", label: "Récords y estadísticas" },
];

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line/70 bg-surface/50">
      <div className="container-page grid gap-6 py-8 sm:grid-cols-2 md:grid-cols-[1.2fr_1.5fr_0.9fr] md:gap-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg border border-accent/25 bg-accent-soft text-accent">
              <Landmark className="size-3.5" />
            </span>
            <span className="font-display text-base font-semibold">Toledot</span>
          </div>
          <p className="mt-2 max-w-xs text-[11px] leading-relaxed text-muted">
            Una enciclopedia visual de las genealogías de la Biblia: personajes,
            parentescos, edades, linajes y citas verificadas. Del primer Adán al
            último David.
          </p>
          <p className="mt-2 max-w-sm text-[10px] leading-relaxed text-muted/80">
            Las edades y los años «AM» siguen la cronología masorética tradicional.
            Las fechas de la era monárquica son aproximadas y se ofrecen como
            referencia histórica.
          </p>
        </div>

        <div>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Explorar
          </h3>
          <ul className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
            {EXPLORE_LINKS.map((item) => (
              <li key={item.href} className="min-w-0">
                <Link href={item.href} className="link-quiet block truncate">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Fuentes
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-[11px] text-muted">
            <li className="flex items-center gap-1.5">
              <BookOpen className="size-3.5 shrink-0 text-accent" />
              Génesis, Éxodo, Crónicas
            </li>
            <li className="flex items-center gap-1.5">
              <BookOpen className="size-3.5 shrink-0 text-accent" />
              Rut, Samuel, Reyes
            </li>
            <li className="flex items-center gap-1.5">
              <GitBranch className="size-3.5 shrink-0 text-accent" />
              Mateo 1 y Lucas 3
            </li>
          </ul>
          <p className="mt-2.5 text-[10px] leading-relaxed text-muted/80">
            Referencias bíblicas según la numeración estándar de capítulos y
            versículos.
          </p>
        </div>
      </div>
      <div className="border-t border-line/70 py-3.5">
        <div className="container-page flex flex-col items-center justify-between gap-1 text-[10px] text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Toledot. Hecho para estudiar la Escritura.</p>
          <p className="font-display italic">
            «Estas son las generaciones…» — Génesis 2:4 ·{" "}
            <Link href="/en" hrefLang="en" lang="en" className="font-sans not-italic underline-offset-2 hover:text-accent hover:underline">
              English
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
