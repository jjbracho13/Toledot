import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Clock3,
  GitBranch,
  FolderPlus,
  Globe2,
  Heart,
  Lock,
  MapPin,
  NotebookPen,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, collectionItems, collections, favorites, notes, users } from "@/db";
import { getGraph, getPersonProfile } from "@/lib/queries";
import { getSessionUser } from "@/lib/auth";
import { addToCollectionAction, deleteNoteAction, toggleNotePublicAction } from "@/lib/actions";
import { lineages } from "@/data/lineages";
import { placesForPerson } from "@/data/places";
import {
  formatAge,
  formatYear,
  lifespanLabel,
  yearsRange,
} from "@/lib/utils";
import { FavoriteButton } from "@/components/favorite-button";
import { NoteEditor } from "@/components/note-editor";
import { CitationList } from "@/components/citation-list";
import { PersonRow } from "@/components/person-card";
import { AncestorLadder, DescendantOutline } from "@/components/tree-view";
import { TreeTabs } from "@/components/tree-tabs";
import { ShareButtons } from "@/components/share-buttons";
import { CoetaneosTimeline, buildContemporaries } from "@/components/coetaneos";
import { buildAncestorTree, buildDescendantTree } from "@/lib/family-tree";
import { Breadcrumbs, PersonAvatar, SectionHeading, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPersonProfile(slug);
  if (!profile) return { title: "Personaje no encontrado" };
  const { person } = profile;
  const description =
    person.disambiguation?.slice(0, 155) ??
    person.description?.slice(0, 155) ??
    `Genealogía de ${person.name}: padres, hijos, edades y citas bíblicas.`;
  return {
    title: `${person.name} — genealogía, edad y familia`,
    description,
    alternates: { canonical: `/persona/${person.id}` },
    openGraph: {
      type: "profile",
      title: `${person.name} — Toledot`,
      description,
      locale: "es_ES",
      images: [
        {
          url: `/persona/${person.id}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `Ficha de ${person.name} en Toledot`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${person.name} — Toledot`,
      description,
      images: [`/persona/${person.id}/opengraph-image`],
    },
  };
}

export default async function PersonPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const profile = await getPersonProfile(slug);
  if (!profile) notFound();

  const user = await getSessionUser();
  const [isFavorite, personNotes, userCollections, publicNotes, memberships] = await Promise.all([
    user
      ? db
          .select()
          .from(favorites)
          .where(and(eq(favorites.userId, user.id), eq(favorites.personId, slug)))
          .limit(1)
          .then((rows) => rows.length > 0)
      : Promise.resolve(false),
    user
      ? db
          .select()
          .from(notes)
          .where(and(eq(notes.userId, user.id), eq(notes.personId, slug)))
          .orderBy(desc(notes.createdAt))
      : Promise.resolve([]),
    user
      ? db
          .select({ id: collections.id, name: collections.name })
          .from(collections)
          .where(eq(collections.userId, user.id))
          .orderBy(asc(collections.name))
      : Promise.resolve([]),
    db
      .select({ note: notes, authorName: users.name })
      .from(notes)
      .innerJoin(users, eq(notes.userId, users.id))
      .where(and(eq(notes.personId, slug), eq(notes.isPublic, true)))
      .orderBy(desc(notes.updatedAt)),
    user
      ? db
          .select({ collectionId: collectionItems.collectionId })
          .from(collectionItems)
          .where(eq(collectionItems.personId, slug))
      : Promise.resolve([]),
  ]);
  const memberCollectionIds = new Set(memberships.map((row) => row.collectionId));

  const { person, father, mother, spouses, children, siblings, citations } = profile;
  const graph = await getGraph();
  const ancestorTree = buildAncestorTree(person.id, graph, 4);
  const descendantTree = buildDescendantTree(person.id, graph, 4);
  const contemporaries = buildContemporaries(person, graph.rows);
  const relatedLineages = lineages.filter((lineage) => lineage.people.includes(person.id));
  const relatedPlaces = placesForPerson(person.id);
  const hasFamily = father || mother || spouses.length > 0 || children.length > 0;
  const vitalFacts = [
    { label: "Nacimiento", value: formatYear(person.birthYear) },
    { label: "Muerte", value: formatYear(person.deathYear) },
    { label: "Edad al morir", value: formatAge(person.ageAtDeath, person.ageEstimated) },
    {
      label: "Edad al engendrar",
      value:
        person.ageAtFatherhood != null
          ? `${person.ageAtFatherhood} años`
          : "No revelado",
    },
    { label: "Generación", value: person.generation != null ? `N.º ${person.generation}` : "—" },
    { label: "Descendientes", value: `${profile.descendantsCount}` },
  ];

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const personJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${siteUrl}/persona/${person.id}#person`,
        name: person.name,
        alternateName: person.altNames.length > 0 ? person.altNames : undefined,
        description: person.description ?? person.disambiguation ?? undefined,
        url: `${siteUrl}/persona/${person.id}`,
        image: `${siteUrl}/persona/${person.id}/opengraph-image`,
        isPartOf: { "@type": "WebSite", name: "Toledot", url: siteUrl },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Personajes", item: `${siteUrl}/personajes` },
          {
            "@type": "ListItem",
            position: 3,
            name: person.name,
            item: `${siteUrl}/persona/${person.id}`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { href: "/personajes", label: "Personajes" },
              { label: person.name },
            ]}
          />
        </div>
      </div>

      <section className="container-page py-8 md:py-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4 md:gap-6">
            <PersonAvatar name={person.name} gender={person.gender} size="xl" className="mt-1" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
                  {person.testament === "NT" ? "Nuevo Testamento" : "Antiguo Testamento"}
                </p>
                {person.messiahLine && (
                  <Tag tone="accent">
                    <Star className="size-3" />
                    Línea mesiánica
                  </Tag>
                )}
              </div>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight md:text-4xl">
                {person.name}
              </h1>
              {person.altNames.length > 0 && (
                <p className="mt-1 text-sm text-muted">
                  También: {person.altNames.join(" · ")}
                </p>
              )}
              <p className="mt-2 text-[15px] text-muted md:text-base">
                {person.title ?? "Personaje bíblico"}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {person.tribe && <Tag>{person.tribe}</Tag>}
                {person.nation && <Tag>{person.nation}</Tag>}
                {person.ageAtDeath != null && (
                  <Tag tone="accent">{lifespanLabel(person.ageAtDeath, person.ageEstimated)}</Tag>
                )}
                {person.gender === "female" && <Tag tone="brick">Mujer</Tag>}
                {person.tags.map((tag) => (
                  <Link key={tag} href={`/personajes?tag=${encodeURIComponent(tag)}`}>
                    <Tag className="capitalize transition hover:border-accent/50">{tag}</Tag>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-start gap-2">
            <FavoriteButton
              personId={person.id}
              initial={isFavorite}
              isLoggedIn={Boolean(user)}
            />
            <ShareButtons title={`${person.name} — Toledot`} />
          </div>
        </div>

        {(person.meaning || person.disambiguation || profile.homonyms.length > 0) && (
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {person.meaning && (
              <div className="rounded-xl border border-accent/20 bg-accent-soft/40 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
                  Significado del nombre
                </span>
                <p className="mt-0.5 text-sm font-medium">{person.meaning}</p>
              </div>
            )}
            {person.disambiguation && (
              <div className="rounded-xl border border-brick/20 bg-brick/5 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brick">
                  Homónimos y aclaración
                </span>
                <p className="mt-0.5 text-sm leading-relaxed">{person.disambiguation}</p>
              </div>
            )}
          </div>
        )}
      </section>

      <div className="container-page grid gap-8 pb-16 lg:grid-cols-[1fr_20rem]">
        {/* ------------------------------- MAIN ------------------------------- */}
        <div className="min-w-0 space-y-10">
          {person.description && (
            <section>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <BookOpen className="size-4.5 text-accent" />
                Quién fue
              </h2>
              <p className="mt-3 text-[15px] leading-7 text-fg/90">{person.description}</p>
            </section>
          )}

          <section>
            <SectionHeading
              eyebrow="Parentesco"
              title="Su familia"
              description="Padres, cónyuges, hijos y hermanos registrados en la Escritura."
            />
            {!hasFamily ? (
              <p className="mt-4 text-sm text-muted">
                La Biblia no registra los familiares directos de este personaje.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <FamilyCard title="Padres">
                  {father ? (
                    <PersonRow person={father} relation="Padre" />
                  ) : (
                    <p className="px-2 py-1 text-xs text-muted">Padre no revelado</p>
                  )}
                  {mother && <PersonRow person={mother} relation="Madre" />}
                  {!father && !mother && (
                    <p className="px-2 py-1 text-xs text-muted">Sin padres registrados</p>
                  )}
                </FamilyCard>

                <FamilyCard title={`Cónyuges${spouses.length ? ` (${spouses.length})` : ""}`}>
                  {spouses.length === 0 ? (
                    <p className="px-2 py-1 text-xs text-muted">Sin cónyuge registrado</p>
                  ) : (
                    spouses.map((spouse) => (
                      <PersonRow
                        key={spouse.id}
                        person={spouse}
                        relation={spouse.gender === "female" ? "Esposa" : "Esposo"}
                      />
                    ))
                  )}
                </FamilyCard>

                <FamilyCard title={`Hijos${children.length ? ` (${children.length})` : ""}`}>
                  {children.length === 0 ? (
                    <p className="px-2 py-1 text-xs text-muted">Sin hijos registrados</p>
                  ) : (
                    children.map((child) => (
                      <PersonRow key={child.id} person={child} relation="Hijo/a" />
                    ))
                  )}
                </FamilyCard>

                <FamilyCard title={`Hermanos${siblings.length ? ` (${siblings.length})` : ""}`}>
                  {siblings.length === 0 ? (
                    <p className="px-2 py-1 text-xs text-muted">Sin hermanos registrados</p>
                  ) : (
                    siblings.map((sibling) => (
                      <PersonRow
                        key={sibling.id}
                        person={sibling}
                        relation={sibling.gender === "female" ? "Hermana" : "Hermano"}
                      />
                    ))
                  )}
                </FamilyCard>
              </div>
            )}
          </section>

          <section>
            <SectionHeading
              eyebrow="Ascendencia"
              title="Sus antepasados"
              description="La cadena de padres y madres que conducen hasta este personaje."
            />
            <div className="mt-4">
              <AncestorLadder levels={profile.ancestorLevels} />
            </div>
            {profile.ancestorChain.length > 0 && (
              <p className="mt-4 text-xs text-muted">
                Rastro completo hasta la raíz:{" "}
                <Link
                  href={`/persona/${profile.ancestorChain[profile.ancestorChain.length - 1].id}`}
                  className="font-medium text-accent hover:underline"
                >
                  {profile.ancestorChain[profile.ancestorChain.length - 1].name}
                </Link>{" "}
                · {profile.ancestorChain.length} generaciones hacia arriba.
              </p>
            )}
          </section>

          <section className="no-print">
            <SectionHeading
              eyebrow="Árbol interactivo"
              title="Explora el árbol familiar"
              description="Mueve, amplía y cambia entre disposición vertical, horizontal y radial. Los nodos enlazan a cada ficha."
            />
            <div className="card mt-4 p-4">
              <TreeTabs ancestorTree={ancestorTree} descendantTree={descendantTree} />
            </div>
          </section>

          <section>
            <SectionHeading
              eyebrow="Descendencia"
              title="Su linaje"
              description={`${profile.descendantsCount} descendientes registrados. Explora el árbol generación por generación.`}
            />
            <div className="card mt-4 p-5">
              <DescendantOutline node={profile.descendants} />
            </div>
          </section>

          <section>
            <SectionHeading
              eyebrow="Coetáneos"
              title="Quiénes vivieron cerca de su tiempo"
              description="Personajes con fechas de vida que se solapan con las suyas, según la cronología bíblica tradicional."
            />
            <div className="mt-4">
              <CoetaneosTimeline person={person} contemporaries={contemporaries} />
            </div>
          </section>

          {relatedPlaces.length > 0 && (
            <section>
              <SectionHeading
                eyebrow="Geografía"
                title="Lugares vinculados"
                description="Escenarios bíblicos asociados a este personaje. Ábrelos para ver el mapa, las citas y el texto."
              />
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {relatedPlaces.map((place) => (
                  <Link
                    key={place.id}
                    href={`/lugares#lugar-${place.id}`}
                    className="card group flex items-start gap-3 p-4 transition hover:border-accent/40"
                  >
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                      <MapPin className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-base font-semibold group-hover:text-accent">
                        {place.name}
                      </span>
                      <span className="mt-0.5 block text-[11px] uppercase tracking-[0.12em] text-muted">
                        {place.region}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted">
                        {place.description}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section>
            <SectionHeading
              eyebrow="Referencias"
              title="Citas bíblicas"
              description="Cada dato de esta ficha remite al texto bíblico. Abre la referencia para leer el pasaje."
            />
            <div className="mt-4">
              <CitationList citations={citations} />
            </div>
          </section>

          <section>
            <SectionHeading
              eyebrow="Tu estudio"
              title="Notas personales"
              description={
                user
                  ? "Tus notas son privadas y solo tú puedes verlas."
                  : "Inicia sesión para guardar observaciones privadas."
              }
            />
            <div className="mt-4">
              <NoteEditor personId={person.id} isLoggedIn={Boolean(user)} />
            </div>

            {personNotes.length > 0 && (
              <ul className="mt-4 space-y-2">
                {personNotes.map((note) => (
                  <li
                    key={note.id}
                    className="group rounded-xl border border-line bg-surface/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg/90">
                        {note.content}
                      </p>
                      <form action={deleteNoteAction.bind(null, note.id)}>
                        <button
                          type="submit"
                          aria-label="Eliminar nota"
                          className="grid size-7 place-items-center rounded-md text-muted/60 transition hover:bg-brick/10 hover:text-brick"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </form>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] uppercase tracking-wider text-muted">
                        {new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(
                          note.createdAt,
                        )}
                        {note.isPublic ? " · pública" : " · privada"}
                      </p>
                      <form action={toggleNotePublicAction.bind(null, note.id)}>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-muted transition hover:bg-accent-soft hover:text-accent"
                        >
                          {note.isPublic ? (
                            <>
                              <Lock className="size-3.5" /> Hacer privada
                            </>
                          ) : (
                            <>
                              <Globe2 className="size-3.5" /> Hacer pública
                            </>
                          )}
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8 rounded-xl border border-line/70 bg-surface/50 p-4">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
                <FolderPlus className="size-4 text-accent" />
                Añadir a una colección
              </h3>
              {!user ? (
                <p className="mt-1 text-xs text-muted">
                  <Link
                    href={`/entrar?next=${encodeURIComponent(`/persona/${person.id}`)}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    Inicia sesión
                  </Link>{" "}
                  para guardar a {person.name} en una colección de estudio.
                </p>
              ) : userCollections.length === 0 ? (
                <p className="mt-1 text-xs text-muted">
                  Todavía no tienes colecciones.{" "}
                  <Link href="/colecciones" className="font-semibold text-accent hover:underline">
                    Crea una colección
                  </Link>{" "}
                  y vuelve para añadir personajes.
                </p>
              ) : (
                <form
                  action={addToCollectionAction.bind(null, person.id)}
                  className="mt-3 flex flex-col gap-2 sm:flex-row"
                >
                  <select
                    name="collectionId"
                    required
                    aria-label="Elegir colección"
                    className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/60"
                  >
                    <option value="">Elige una colección…</option>
                    {userCollections.map((collection) => (
                      <option key={collection.id} value={collection.id}>
                        {collection.name}
                        {memberCollectionIds.has(collection.id) ? " (ya incluido)" : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:brightness-110"
                  >
                    <FolderPlus className="size-4" />
                    Añadir
                  </button>
                </form>
              )}
            </div>
          </section>

          {publicNotes.length > 0 && (
            <section>
              <SectionHeading
                eyebrow="Comunidad"
                title="Notas públicas de otros lectores"
                description="Reflexiones que la comunidad de Toledot ha decidido compartir en esta ficha."
              />
              <ul className="mt-4 space-y-3">
                {publicNotes.map(({ note, authorName }) => (
                  <li key={note.id} className="card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                        <Globe2 className="size-3.5" />
                        {authorName}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-muted">
                        {new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(
                          note.updatedAt,
                        )}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fg/90">
                      {note.content}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* ------------------------------ SIDEBAR ------------------------------ */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              <CalendarDays className="size-4 text-accent" />
              Datos vitales
            </h2>
            <dl className="mt-4 space-y-3">
              {vitalFacts.map((fact) => (
                <div key={fact.label} className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs text-muted">{fact.label}</dt>
                  <dd className="text-right text-sm font-semibold tabular-nums">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-[11px] leading-relaxed text-muted">
                {yearsRange(person.birthYear, person.deathYear)}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted/80">
                Años en cronología bíblica tradicional (Anno Mundi).
                {person.ageEstimated ? " La edad se deduce del texto." : ""}
              </p>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              <GitBranch className="size-4 text-accent" />
              Linajes que lo incluyen
            </h2>
            {relatedLineages.length === 0 ? (
              <p className="mt-3 text-xs text-muted">
                No forma parte de un linaje destacado.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {relatedLineages.map((lineage) => (
                  <li key={lineage.id}>
                    <Link
                      href={`/linaje/${lineage.id}`}
                      className="group flex items-center justify-between gap-2 rounded-lg border border-line/70 px-3 py-2 text-sm transition hover:border-accent/40 hover:bg-accent-soft/30"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium group-hover:text-accent">
                          {lineage.shortName}
                        </span>
                        <span className="block truncate text-[10px] text-muted">
                          {lineage.citation}
                        </span>
                      </span>
                      <ArrowLeft className="size-3.5 rotate-180 text-muted/60" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {profile.homonyms.length > 0 && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Users className="size-4 text-accent" />
                Otros llamados «{person.name}»
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                La Escritura menciona a varias personas con este nombre. Revisa cada ficha
                para no confundirlas.
              </p>
              <ul className="mt-3 space-y-2">
                {profile.homonyms.map((other) => (
                  <li key={other.id}>
                    <Link
                      href={`/persona/${other.id}`}
                      className="group block rounded-lg border border-line/70 px-3 py-2 transition hover:border-accent/40 hover:bg-accent-soft/30"
                    >
                      <span className="block text-sm font-medium group-hover:text-accent">
                        {other.name}
                        <span className="ml-1.5 text-[10px] font-normal text-muted">
                          {other.testament === "NT" ? "NT" : "AT"}
                        </span>
                      </span>
                      <span className="block truncate text-[11px] text-muted">
                        {other.title ?? "Personaje bíblico"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {profile.ancestorChain.length > 0 && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Clock3 className="size-4 text-accent" />
                Línea directa
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                {profile.ancestorChain.length} generaciones separan a {person.name} de{" "}
                <Link
                  href={`/persona/${profile.ancestorChain[profile.ancestorChain.length - 1].id}`}
                  className="font-semibold text-accent hover:underline"
                >
                  {profile.ancestorChain[profile.ancestorChain.length - 1].name}
                </Link>
                .
              </p>
            </div>
          )}

          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              <Heart className="size-4 text-brick" />
              Guardar
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Añade a {person.name} a tus favoritos para consultarlo después desde tu
              espacio personal.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

function FamilyCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-3">
      <div className="flex items-center gap-2 px-2 pb-2">
        <Users className="size-3.5 text-accent" />
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{title}</h3>
      </div>
      <div className="max-h-72 space-y-0.5 overflow-y-auto">{children}</div>
    </div>
  );
}
