import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FolderHeart, Globe2, Lock, Plus, Users } from "lucide-react";
import { desc, eq, ne, sql } from "drizzle-orm";
import { db, collectionItems, collections, users } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { createCollectionAction } from "@/lib/actions";
import { Breadcrumbs, EmptyState, PageHeader, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Colecciones de estudio",
  description:
    "Crea colecciones personales de personajes bíblicos para tu estudio, o compártelas públicamente con la comunidad de Toledot.",
};

export default async function CollectionsPage() {
  const user = await getSessionUser();

  const [own, publicOnes] = await Promise.all([
    user
      ? db
          .select({
            id: collections.id,
            name: collections.name,
            description: collections.description,
            isPublic: collections.isPublic,
            createdAt: collections.createdAt,
            itemCount: sql<number>`(select count(*) from ${collectionItems} ci where ci.collection_id = ${collections.id})::int`,
          })
          .from(collections)
          .where(eq(collections.userId, user.id))
          .orderBy(desc(collections.createdAt))
      : Promise.resolve([]),
    db
      .select({
        id: collections.id,
        name: collections.name,
        description: collections.description,
        createdAt: collections.createdAt,
        authorName: users.name,
        itemCount: sql<number>`(select count(*) from ${collectionItems} ci where ci.collection_id = ${collections.id})::int`,
      })
      .from(collections)
      .innerJoin(users, eq(collections.userId, users.id))
      .where(
        user
          ? sql`${collections.isPublic} = true AND ${collections.userId} <> ${user.id}`
          : eq(collections.isPublic, true),
      )
      .orderBy(desc(collections.createdAt))
      .limit(12),
  ]);

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { label: "Colecciones" },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow="Estudio personal"
        title="Colecciones de personajes"
        description="Agrupa personajes por temas, estudios o series de sermones. Tus colecciones son privadas por defecto; si quieres, puedes hacerlas públicas para que otros las consulten."
      />

      <section className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <FolderHeart className="size-5 text-accent" />
            Tus colecciones
          </h2>
          <div className="mt-4">
            {!user ? (
              <EmptyState
                title="Inicia sesión para crear colecciones"
                description="Con una cuenta gratuita puedes crear colecciones, guardar favoritos, escribir notas y seguir planes de estudio."
                action={
                  <Link
                    href="/entrar?next=/colecciones"
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
                  >
                    Entrar o crear cuenta
                  </Link>
                }
              />
            ) : own.length === 0 ? (
              <EmptyState
                title="Aún no tienes colecciones"
                description="Crea la primera con el formulario de la derecha y añade personajes desde sus fichas."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {own.map((collection) => (
                  <Link
                    key={collection.id}
                    href={`/colecciones/${collection.id}`}
                    className="group card flex flex-col p-5 transition hover:border-accent/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold group-hover:text-accent">
                        {collection.name}
                      </h3>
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
                    </div>
                    {collection.description && (
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                        {collection.description}
                      </p>
                    )}
                    <span className="mt-4 text-xs text-muted">
                      {collection.itemCount} {collection.itemCount === 1 ? "personaje" : "personajes"}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-12">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
              <Users className="size-5 text-accent" />
              Colecciones públicas de la comunidad
            </h2>
            <p className="mt-1 text-sm text-muted">
              Selecciones compartidas por otros lectores de Toledot.
            </p>
            <div className="mt-4">
              {publicOnes.length === 0 ? (
                <div className="card p-6 text-sm text-muted">
                  Todavía no hay colecciones públicas. Cuando marques una tuya como pública,
                  aparecerá aquí.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {publicOnes.map((collection) => (
                    <Link
                      key={collection.id}
                      href={`/colecciones/${collection.id}`}
                      className="group card flex flex-col p-5 transition hover:border-accent/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-xl font-semibold group-hover:text-accent">
                          {collection.name}
                        </h3>
                        <Tag tone="accent">
                          <Globe2 className="size-3" />
                          Pública
                        </Tag>
                      </div>
                      {collection.description && (
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                          {collection.description}
                        </p>
                      )}
                      <span className="mt-4 flex items-center justify-between text-xs text-muted">
                        <span>
                          Por {collection.authorName} · {collection.itemCount}{" "}
                          {collection.itemCount === 1 ? "personaje" : "personajes"}
                        </span>
                        <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5 group-hover:text-accent" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          {user ? (
            <form action={createCollectionAction} className="card space-y-3 p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Plus className="size-4 text-accent" />
                Nueva colección
              </h2>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                  Nombre
                </span>
                <input
                  type="text"
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Mujeres de la Biblia"
                  className="mt-1 h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/60"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                  Descripción (opcional)
                </span>
                <textarea
                  name="description"
                  rows={3}
                  maxLength={400}
                  placeholder="Para un estudio sobre…"
                  className="mt-1 w-full rounded-lg border border-line bg-bg/60 px-3 py-2 text-sm outline-none focus:border-accent/60"
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="isPublic" className="size-4 accent-[var(--accent)]" />
                Hacerla pública
              </label>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <Plus className="size-4" />
                Crear colección
              </button>
              <p className="text-[11px] leading-relaxed text-muted">
                Después podrás añadir personajes desde la ficha de cada uno o desde la propia
                colección.
              </p>
            </form>
          ) : (
            <div className="card p-5 text-sm leading-relaxed text-muted">
              <p className="font-medium text-fg">¿Cómo funcionan las colecciones?</p>
              <p className="mt-2">
                Son listas temáticas de personajes bíblicos. Puedes tenerlas privadas para tu
                estudio o compartirlas con la comunidad de Toledot.
              </p>
            </div>
          )}
        </aside>
      </section>
    </>
  );
}
