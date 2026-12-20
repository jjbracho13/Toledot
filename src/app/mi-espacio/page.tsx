import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import {
  ArrowRight,
  BookMarked,
  CalendarDays,
  FolderHeart,
  Globe2,
  GraduationCap,
  Heart,
  Lock,
  LogOut,
  NotebookPen,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { db, collectionItems, collections, favorites, notes, people, planProgress } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { deleteNoteAction, logoutAction, toggleNotePublicAction } from "@/lib/actions";
import { studyPlans } from "@/data/study-plans";
import { PersonCard } from "@/components/person-card";
import { AccountForms } from "@/components/account-forms";
import { EmptyState, PageHeader, Stat, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi espacio" };

export default async function MySpacePage() {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/mi-espacio");

  const [favoriteRows, noteRows, collectionRows, progressRows] = await Promise.all([
    db
      .select({ person: people, savedAt: favorites.createdAt })
      .from(favorites)
      .innerJoin(people, eq(favorites.personId, people.id))
      .where(eq(favorites.userId, user.id))
      .orderBy(desc(favorites.createdAt)),
    db
      .select({ note: notes, person: people })
      .from(notes)
      .innerJoin(people, eq(notes.personId, people.id))
      .where(eq(notes.userId, user.id))
      .orderBy(desc(notes.createdAt)),
    db
      .select({
        id: collections.id,
        name: collections.name,
        description: collections.description,
        isPublic: collections.isPublic,
        itemCount: sql<number>`(select count(*) from ${collectionItems} ci where ci.collection_id = ${collections.id})::int`,
      })
      .from(collections)
      .where(eq(collections.userId, user.id))
      .orderBy(desc(collections.createdAt))
      .limit(6),
    db.select().from(planProgress).where(eq(planProgress.userId, user.id)),
  ]);

  const planSummaries = studyPlans.map((plan) => {
    const done = new Set(
      progressRows.filter((row) => row.planId === plan.id).map((row) => row.stepIndex),
    ).size;
    return { plan, done, percent: Math.round((done / plan.steps.length) * 100) };
  });
  const startedPlans = planSummaries.filter((item) => item.done > 0);
  const publicNotes = noteRows.filter((row) => row.note.isPublic).length;

  return (
    <>
      <PageHeader
        eyebrow="Tu cuenta"
        title={`Hola, ${user.name}`}
        description="Este es tu espacio privado de estudio. Aquí viven tus personajes favoritos, tus notas, tus colecciones y tu progreso en los planes."
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
            <UserRound className="size-3.5 text-accent" />
            {user.email}
          </span>
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent transition hover:border-accent/60"
            >
              <ShieldCheck className="size-3.5" />
              Administración
            </Link>
          )}
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted transition hover:border-brick/30 hover:text-brick"
            >
              <LogOut className="size-3.5" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </PageHeader>

      <section className="container-page py-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Favoritos"
            value={favoriteRows.length}
            hint="Personajes guardados"
            icon={<Heart className="size-4" />}
          />
          <Stat
            label="Notas"
            value={noteRows.length}
            hint={`${publicNotes} ${publicNotes === 1 ? "pública" : "públicas"}`}
            icon={<NotebookPen className="size-4" />}
          />
          <Stat
            label="Colecciones"
            value={collectionRows.length}
            hint="Listas temáticas propias"
            icon={<FolderHeart className="size-4" />}
          />
          <Stat
            label="Pasos de planes"
            value={progressRows.length}
            hint={`${startedPlans.length} ${startedPlans.length === 1 ? "plan iniciado" : "planes iniciados"}`}
            icon={<GraduationCap className="size-4" />}
          />
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
                <FolderHeart className="size-5 text-accent" />
                Tus colecciones
              </h2>
              <Link href="/colecciones" className="text-xs font-semibold text-accent hover:underline">
                Gestionar →
              </Link>
            </div>
            <div className="mt-4 space-y-2">
              {collectionRows.length === 0 ? (
                <div className="card p-5 text-sm text-muted">
                  Aún no tienes colecciones.{" "}
                  <Link href="/colecciones" className="font-semibold text-accent hover:underline">
                    Crea la primera
                  </Link>{" "}
                  para agrupar personajes por temas.
                </div>
              ) : (
                collectionRows.map((collection) => (
                  <Link
                    key={collection.id}
                    href={`/colecciones/${collection.id}`}
                    className="group card flex items-center justify-between gap-3 p-4 transition hover:border-accent/40"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium group-hover:text-accent">
                        {collection.name}
                      </span>
                      <span className="block text-xs text-muted">
                        {collection.itemCount} {collection.itemCount === 1 ? "personaje" : "personajes"}
                      </span>
                    </span>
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
                  </Link>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
                <GraduationCap className="size-5 text-accent" />
                Tus planes de estudio
              </h2>
              <Link href="/planes" className="text-xs font-semibold text-accent hover:underline">
                Ver planes →
              </Link>
            </div>
            <div className="mt-4 space-y-2">
              {startedPlans.length === 0 ? (
                <div className="card p-5 text-sm text-muted">
                  Todavía no has marcado pasos en ningún plan.{" "}
                  <Link href="/planes" className="font-semibold text-accent hover:underline">
                    Explora los planes
                  </Link>{" "}
                  de siete días.
                </div>
              ) : (
                startedPlans.map(({ plan, done, percent }) => (
                  <Link
                    key={plan.id}
                    href={`/planes/${plan.id}`}
                    className="group card block p-4 transition hover:border-accent/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium group-hover:text-accent">{plan.name}</span>
                      <span className="text-xs font-semibold text-accent">{percent}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="mt-1.5 block text-[11px] text-muted">
                      {done} de {plan.steps.length} pasos completados
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="mt-12">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <Heart className="size-5 text-brick" />
            Tus personajes favoritos
          </h2>
          <p className="mt-1 text-sm text-muted">
            Los personajes que guardaste para volver a ellos.
          </p>
          <div className="mt-4">
            {favoriteRows.length === 0 ? (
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
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {favoriteRows.map((row) => (
                  <PersonCard key={row.person.id} person={row.person} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-12">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <NotebookPen className="size-5 text-accent" />
            Tus notas
          </h2>
          <p className="mt-1 text-sm text-muted">
            Observaciones que escribiste en las fichas. Puedes hacer una nota pública para que
            otros lectores la vean en la ficha del personaje; tu nombre aparecerá como autor.
          </p>
          <div className="mt-4">
            {noteRows.length === 0 ? (
              <EmptyState
                title="Aún no has escrito notas"
                description="Entra en la ficha de un personaje y usa el editor de notas para empezar."
                action={
                  <Link
                    href="/personajes"
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
                  >
                    Elegir un personaje
                  </Link>
                }
              />
            ) : (
              <ul className="space-y-3">
                {noteRows.map(({ note, person }) => (
                  <li key={note.id} className="card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        href={`/persona/${person.id}`}
                        className="font-display text-lg font-semibold hover:text-accent"
                      >
                        {person.name}
                      </Link>
                      <div className="flex items-center gap-2">
                        <Tag tone={note.isPublic ? "olive" : "neutral"}>
                          {note.isPublic ? (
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
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                          <CalendarDays className="size-3.5" />
                          {new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(
                            note.createdAt,
                          )}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fg/90">
                      {note.content}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2">
                      <Link
                        href={`/persona/${person.id}`}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        Abrir ficha de {person.name}
                      </Link>
                      <div className="flex items-center gap-2">
                        <form action={toggleNotePublicAction.bind(null, note.id)}>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-muted transition hover:bg-accent-soft hover:text-accent"
                          >
                            {note.isPublic ? <Lock className="size-3.5" /> : <Globe2 className="size-3.5" />}
                            {note.isPublic ? "Hacer privada" : "Hacer pública"}
                          </button>
                        </form>
                        <form action={deleteNoteAction.bind(null, note.id)}>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted transition hover:bg-brick/10 hover:text-brick"
                          >
                            <Trash2 className="size-3.5" />
                            Eliminar
                          </button>
                        </form>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-12">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <Settings className="size-5 text-accent" />
            Ajustes de la cuenta
          </h2>
          <p className="mt-1 text-sm text-muted">
            Actualiza tu nombre, correo o contraseña. Los cambios se aplican de inmediato.
          </p>
          <div className="mt-4">
            <AccountForms name={user.name} email={user.email} />
          </div>
        </div>
      </section>
    </>
  );
}
