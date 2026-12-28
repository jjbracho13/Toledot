import Link from "next/link";
import { BookOpen, GitBranch, Landmark } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line/70 bg-surface/50">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg border border-accent/25 bg-accent-soft text-accent">
              <Landmark className="size-4" />
            </span>
            <span className="font-display text-lg font-semibold">Toledot</span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            Una enciclopedia visual de las genealogías de la Biblia: personajes,
            parentescos, edades, linajes y citas verificadas. Del primer Adán al
            último David.
          </p>
          <p className="mt-4 text-xs leading-relaxed text-muted/80">
            Las edades y los años «AM» siguen la cronología masorética tradicional.
            Las fechas de la era monárquica son aproximadas y se ofrecen como
            referencia histórica.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            Explorar
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/biblia" className="link-quiet">
                Biblia completa
              </Link>
            </li>
            <li>
              <Link href="/personajes" className="link-quiet">
                Todos los personajes
              </Link>
            </li>
            <li>
              <Link href="/buscar" className="link-quiet">
                Búsqueda avanzada
              </Link>
            </li>
            <li>
              <Link href="/linajes" className="link-quiet">
                Linajes principales
              </Link>
            </li>
            <li>
              <Link href="/cronologia" className="link-quiet">
                Línea de tiempo
              </Link>
            </li>
            <li>
              <Link href="/genealogias" className="link-quiet">
                Genealogías en paralelo
              </Link>
            </li>
            <li>
              <Link href="/lugares" className="link-quiet">
                Lugares bíblicos
              </Link>
            </li>
            <li>
              <Link href="/parentesco" className="link-quiet">
                Calculadora de parentesco
              </Link>
            </li>
            <li>
              <Link href="/planes" className="link-quiet">
                Planes de estudio
              </Link>
            </li>
            <li>
              <Link href="/colecciones" className="link-quiet">
                Colecciones
              </Link>
            </li>
            <li>
              <Link href="/estadisticas" className="link-quiet">
                Récords y estadísticas
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            Fuentes
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li className="flex items-center gap-2">
              <BookOpen className="size-4 text-accent" />
              Génesis, Éxodo, Crónicas
            </li>
            <li className="flex items-center gap-2">
              <BookOpen className="size-4 text-accent" />
              Rut, Samuel, Reyes
            </li>
            <li className="flex items-center gap-2">
              <GitBranch className="size-4 text-accent" />
              Mateo 1 y Lucas 3
            </li>
          </ul>
          <p className="mt-4 text-xs text-muted/80">
            Referencias bíblicas según la numeración estándar de capítulos y
            versículos.
          </p>
        </div>
      </div>
      <div className="border-t border-line/70 py-5">
        <div className="container-page flex flex-col items-center justify-between gap-2 text-xs text-muted sm:flex-row">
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
