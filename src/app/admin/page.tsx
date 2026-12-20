import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, sql } from "drizzle-orm";
import { Database, ShieldCheck, Trash2, UserCog, Users } from "lucide-react";
import { db, notes, users } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { adminDeleteUserAction, adminSetRoleAction } from "@/lib/actions";
import { Breadcrumbs, PageHeader, Stat, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administración",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const current = await getSessionUser();
  if (!current) redirect("/entrar?next=/admin");
  if (current.role !== "admin") {
    return (
      <>
        <PageHeader
          eyebrow="Administración"
          title="Acceso restringido"
          description="Esta sección solo está disponible para cuentas con rol de administrador."
        />
        <section className="container-page py-10">
          <Link href="/mi-espacio" className="text-sm font-semibold text-accent hover:underline">
            Volver a mi espacio
          </Link>
        </section>
      </>
    );
  }

  const [userRows, publicNoteCount, collectionCount, planCount, noteCount] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
        notesCount: sql<number>`(select count(*) from ${notes} n where n.user_id = ${users.id})::int`,
      })
      .from(users)
      .orderBy(desc(users.createdAt)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notes)
      .where(sql`${notes.isPublic} = true`),
    db.execute(sql`select count(*)::int as count from collections`),
    db.execute(sql`select count(*)::int as count from plan_progress`),
    db.select({ count: sql<number>`count(*)::int` }).from(notes),
  ]);

  const collectionTotal = Number((collectionCount as unknown as { count: number }[])[0]?.count ?? 0);
  const planTotal = Number((planCount as unknown as { count: number }[])[0]?.count ?? 0);

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { href: "/mi-espacio", label: "Mi espacio" },
              { label: "Administración" },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow="Panel de administración"
        title="Cuentas y actividad"
        description="Gestiona las cuentas registradas en Toledot y revisa la actividad de la comunidad. La primera cuenta registrada recibe el rol de administrador; también puedes designar administradores con la variable de entorno ADMIN_EMAILS."
      />

      <section className="container-page py-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Stat label="Cuentas" value={userRows.length} hint="Usuarios registrados" icon={<Users className="size-4" />} />
          <Stat label="Notas" value={noteCount[0]?.count ?? 0} hint="Notas personales" icon={<Database className="size-4" />} />
          <Stat label="Notas públicas" value={publicNoteCount[0]?.count ?? 0} hint="Visibles en fichas" icon={<ShieldCheck className="size-4" />} />
          <Stat label="Colecciones" value={collectionTotal} hint="Privadas y públicas" icon={<UserCog className="size-4" />} />
          <Stat label="Pasos de planes" value={planTotal} hint="Marcados como leídos" icon={<UserCog className="size-4" />} />
        </div>

        <div className="card mt-8 overflow-x-auto">
          <table className="w-full min-w-[42rem] text-left text-sm">
            <thead className="border-b border-line/70 text-[11px] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Usuario</th>
                <th className="px-4 py-3 font-semibold">Rol</th>
                <th className="px-4 py-3 font-semibold">Notas</th>
                <th className="px-4 py-3 font-semibold">Registro</th>
                <th className="px-4 py-3 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {userRows.map((row) => (
                <tr key={row.id} className="border-b border-line/50 last:border-0">
                  <td className="px-4 py-3">
                    <span className="block font-medium">
                      {row.name}
                      {row.id === current.id && (
                        <span className="ml-1.5 text-[10px] font-normal text-muted">(tú)</span>
                      )}
                    </span>
                    <span className="block text-xs text-muted">{row.email}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Tag tone={row.role === "admin" ? "accent" : "neutral"}>
                      {row.role === "admin" ? "Administrador" : "Usuario"}
                    </Tag>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-muted">{row.notesCount}</td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(row.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <form action={adminSetRoleAction} className="flex items-center gap-1.5">
                        <input type="hidden" name="userId" value={row.id} />
                        <select
                          name="role"
                          defaultValue={row.role}
                          aria-label={`Rol de ${row.name}`}
                          className="h-8 rounded-lg border border-line bg-surface px-2 text-xs"
                        >
                          <option value="user">Usuario</option>
                          <option value="admin">Administrador</option>
                        </select>
                        <button
                          type="submit"
                          className="h-8 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
                        >
                          Guardar
                        </button>
                      </form>
                      {row.id !== current.id && (
                        <form action={adminDeleteUserAction.bind(null, row.id)}>
                          <button
                            type="submit"
                            aria-label={`Eliminar cuenta de ${row.name}`}
                            className="grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:border-brick/40 hover:text-brick"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          Eliminar una cuenta borra en cascada sus favoritos, notas, colecciones y progreso de
          planes. Esta acción no se puede deshacer.
        </p>
      </section>
    </>
  );
}
