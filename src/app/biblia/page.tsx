import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, BookOpenText, Search } from "lucide-react";
import { getBibleBooks } from "@/data/bible";
import {
  BIBLE_ATTRIBUTION,
  BIBLE_LICENSE_URL,
  BIBLE_NAME,
  BIBLE_VERSION,
} from "@/lib/bible-meta";
import { Breadcrumbs, PageHeader, Tag } from "@/components/ui";

export const metadata: Metadata = {
  title: "La Biblia completa",
  description:
    "Lee la Biblia completa dentro de Toledot: 66 libros, 1 189 capítulos y 31 104 versículos de la Reina-Valera 1960 (RVR1960), de Génesis a Apocalipsis, sin anuncios ni enlaces externos.",
};

const GROUPS = [
  {
    testament: "AT" as const,
    title: "Antiguo Testamento",
    description: "De la creación al último profeta: 39 libros.",
  },
  {
    testament: "NT" as const,
    title: "Nuevo Testamento",
    description: "De Mateo a Apocalipsis: 27 libros.",
  },
];

export default function BibleIndexPage() {
  const books = getBibleBooks();
  const chapterCount = books.reduce((sum, book) => sum + book.chapters.length, 0);
  const verseCount = books.reduce(
    (sum, book) =>
      sum + book.chapters.reduce((chapterTotal, chapter) => chapterTotal + chapter.length, 0),
    0,
  );
  const numberFormat = new Intl.NumberFormat("es-ES");

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs items={[{ href: "/", label: "Inicio" }, { label: "Biblia" }]} />
        </div>
      </div>

      <PageHeader
        eyebrow="Escritura integrada"
        title="La Biblia completa"
        description="Los 66 libros de la Biblia, de Génesis a Apocalipsis, disponibles dentro de Toledot. Lee cualquier capítulo al instante, sin publicidad, sin salir de la aplicación y con cada cita enlazada a su pasaje exacto."
      >
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone="accent">
            <BookOpen className="size-3" />
            {books.length} libros
          </Tag>
          <Tag>{numberFormat.format(chapterCount)} capítulos</Tag>
          <Tag>{numberFormat.format(verseCount)} versículos</Tag>
          <Tag>{BIBLE_VERSION}</Tag>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/biblia/genesis/1"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
          >
            <BookOpenText className="size-4" />
            Comenzar por Génesis
          </Link>
          <Link
            href="/biblia/apocalipsis/22"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
          >
            Ir a Apocalipsis 22
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/buscar?tipo=versiculos"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
          >
            <Search className="size-4" />
            Buscar por libro, capítulo y versículo
          </Link>
        </div>
      </PageHeader>

      <section className="container-page py-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {GROUPS.map((group) => {
            const groupBooks = books.filter((book) => book.testament === group.testament);
            return (
              <div key={group.testament}>
                <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line/70 pb-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold tracking-tight">
                      {group.title}
                    </h2>
                    <p className="mt-1 text-sm text-muted">{group.description}</p>
                  </div>
                  <span className="text-xs font-semibold text-muted">
                    {groupBooks.length} libros
                  </span>
                </div>

                <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                  {groupBooks.map((book) => {
                    const verses = book.chapters.reduce(
                      (total, chapter) => total + chapter.length,
                      0,
                    );
                    return (
                      <li key={book.slug}>
                        <Link
                          href={`/biblia/${book.slug}/1`}
                          className="group flex items-center gap-3 rounded-xl border border-line/70 bg-surface/60 p-3 transition hover:border-accent/45 hover:bg-surface"
                        >
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 font-display text-xs font-semibold tabular-nums text-muted">
                            {book.order}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-display text-base font-semibold text-fg transition group-hover:text-accent">
                              {book.name}
                            </span>
                            <span className="block text-[11px] text-muted">
                              {book.chapters.length} capítulos ·{" "}
                              {numberFormat.format(verses)} versículos
                            </span>
                          </span>
                          <ArrowRight className="size-4 shrink-0 text-muted/50 transition group-hover:translate-x-0.5 group-hover:text-accent" />
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>

        <div className="card mt-10 p-5 text-xs leading-relaxed text-muted">
          <p>
            <strong className="text-fg">Texto bíblico:</strong>{" "}
            <a
              href={BIBLE_LICENSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-accent"
            >
              {BIBLE_ATTRIBUTION}
            </a>
            .
          </p>
          <p className="mt-1.5">
            Toda la Escritura está integrada en la aplicación ({BIBLE_NAME}). Las citas de
            personajes, lugares, acontecimientos y planes de estudio abren directamente el
            capítulo correspondiente y destacan el pasaje citado.
          </p>
        </div>
      </section>
    </>
  );
}
