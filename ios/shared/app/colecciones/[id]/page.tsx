import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft, Globe2, Lock, Plus, Trash2 } from "lucide-react";
import { db, collectionItems, collections, people, users } from "@/db";
import { getGraph } from "@/lib/queries";
import { getSessionUser } from "@/lib/auth";
import {
  addPersonToCollectionAction,
  deleteCollectionAction,
  removeFromCollectionAction,
  toggleCollectionPublicAction,
} from "@/lib/actions";
import { PersonCard } from "@/components/person-card";
import { Breadcrumbs, EmptyState, PageHeader, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [collection] = await db
    .select({ name: collections.name, description: collections.description })
    .from(collections)
    .where(eq(collections.id, id))
    .limit(1);
  if (!collection) return { title: "Colección no encontrada" };
  return {
    title: collection.name,
    description: collection.description ?? `Colección de estudio «${collection.name}» en Toledot.`,
  };
}

export default async function CollectionDetailPage({ params }: Props) {
  const { id } = await params;
  const user = await getSessionUser();

  const [collection] = await db
    .select({
      id: collections.id,
      name: collections.name,
      description: collections.description,
      isPublic: collections.isPublic,
      userId: collections.userId,
      createdAt: collections.createdAt,
      authorName: users.name,
    })
    .from(collections)
    .innerJoin(users, eq(collections.userId, users.id))
    .where(eq(collections.id, id))
    .limit(1);

  if (!collection) notFound();
  const isOwner = user?.id === collection.userId;
  if (!collection.isPublic && !isOwner) notFound();

  const [items, graph] = await Promise.all([
    db
      .select({ person: people, sortOrder: collectionItems.sortOrder, note: collectionItems.note })
      .from(collectionItems)
      .innerJoin(people, eq(collectionItems.personId, people.id))
      .where(eq(collectionItems.collectionId, id))
      .orderBy(asc(collectionItems.sortOrder)),
    getGraph(),
  ]);

  const existing = new Set(items.map((item) => item.person.id));
  const options = [...graph.rows]
    .filter((person) => !existing.has(person.id))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { href: "/colecciones", label: "Colecciones" },
              { label: collection.name },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow={`Colección de ${collection.authorName}`}
        title={collection.name}
        description={collection.description ?? undefined}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={collection.isPublic ? "olive" : "neutral"}>
            {collection.isPublic ? (
              <>
                <Globe2 className="size-3" />
                Pública
              </>
            ) : (
              <>
                <Lock className="size-3" />
                Privada
              </>
            )}
          </Tag>
          <span className="text-xs text-muted">
            {items.length} {items.length === 1 ? "personaje" : "personajes"}
          </span>
          <Link href="/colecciones" className="text-xs font-semibold text-accent hover:underline">
            <ArrowLeft className="mr-1 inline size-3.5" />
            Todas las colecciones
          </Link>
        </div>
      </PageHeader>

      <section className="container-page py-8">
        {isOwner && (
          <div className="card mb-8 grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-end">
            <form action={addPersonToCollectionAction.bind(null, collection.id)} className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                  Añadir personaje
                </span>
                <select
                  name="personId"
                  required
                  className="mt-1 h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/60"
                >
                  <option value="">Elige un personaje…</option>
                  {options.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} — {person.title ?? "Personaje bíblico"}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <Plus className="size-4" />
                Añadir
              </button>
            </form>
            <div className="flex flex-wrap gap-2 md:justify-end">
              <form action={toggleCollectionPublicAction.bind(null, collection.id)}>
                <button
                  type="submit"
                  className="h-10 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
                >
                  {collection.isPublic ? "Hacer privada" : "Hacer pública"}
                </button>
              </form>
              <form action={deleteCollectionAction.bind(null, collection.id)}>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-muted transition hover:border-brick/40 hover:text-brick"
                >
                  <Trash2 className="size-3.5" />
                  Eliminar colección
                </button>
              </form>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <EmptyState
            title="Esta colección está vacía"
            description={
              isOwner
                ? "Añade tu primer personaje con el selector de arriba o desde la ficha de cualquier personaje."
                : "El autor todavía no ha añadido personajes."
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(({ person }) => (
              <div key={person.id} className="relative">
                <PersonCard person={person} />
                {isOwner && (
                  <form
                    action={removeFromCollectionAction.bind(null, collection.id, person.id)}
                    className="absolute right-3 top-3 z-10"
                  >
                    <button
                      type="submit"
                      aria-label={`Quitar a ${person.name} de la colección`}
                      className="grid size-8 place-items-center rounded-full border border-line bg-surface text-muted shadow-sm transition hover:border-brick/40 hover:text-brick"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
