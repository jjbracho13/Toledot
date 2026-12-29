import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, GitBranch, MapPin, Route, ScrollText, Users } from "lucide-react";
import { getDictionary } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Toledot — Bible genealogies (English)",
  description:
    "An introduction in English to Toledot, a Spanish-language PWA covering every genealogy of the Bible: people, lineages, ages, chronology, places and citations.",
  alternates: {
    canonical: "/en",
    languages: { "es-ES": "/", en: "/en", "x-default": "/" },
  },
  openGraph: {
    title: "Toledot — Bible genealogies",
    description:
      "Every genealogy of the Bible with ages, kinship, lineages, chronology and citations. Content in Spanish.",
    locale: "en_US",
    url: "/en",
  },
};

const sections = [
  { href: "/personajes", key: "characters" as const, icon: Users },
  { href: "/linajes", key: "lineages" as const, icon: GitBranch },
  { href: "/genealogias", key: "genealogies" as const, icon: ScrollText },
  { href: "/cronologia", key: "chronology" as const, icon: BookOpen },
  { href: "/lugares", key: "places" as const, icon: MapPin },
  { href: "/parentesco", key: "kinship" as const, icon: Route },
];

export default function EnglishLandingPage() {
  const t = getDictionary("en");
  return (
    <>
      <section className="relative overflow-hidden border-b border-line/70">
        <div className="container-page py-14 md:py-20">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">
            {t.hero.eyebrow}
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-4xl">
            {t.hero.title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
            {t.hero.description}
          </p>
          <p className="mt-4 max-w-2xl rounded-xl border border-line/70 bg-surface/60 p-4 text-sm leading-relaxed text-muted">
            {t.note}
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link
              href="/personajes"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Browse all people
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/"
              hrefLang="es"
              lang="es"
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
            >
              Ver el sitio en español
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page py-10">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group card flex items-center justify-between gap-3 p-5 transition hover:-translate-y-0.5 hover:border-accent/40"
            >
              <span className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl border border-accent/25 bg-accent-soft text-accent">
                  <Icon className="size-4.5" />
                </span>
                <span className="font-display text-lg font-semibold group-hover:text-accent">
                  {t.nav[key]}
                </span>
              </span>
              <ArrowRight className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
            </Link>
          ))}
        </div>
        <p className="mt-8 text-xs leading-relaxed text-muted">
          Scripture text in Toledot: Reina-Valera 1960 (RVR1960), © 1960 Sociedades Bíblicas en América Latina; renewed © 1988 Sociedades Bíblicas Unidas. Private personal use only. The interface language is Spanish; English localisation is partial by design.
        </p>
      </section>
    </>
  );
}
