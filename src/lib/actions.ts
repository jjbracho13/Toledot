"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import {
  collectionItems,
  collections,
  db,
  favorites,
  notes,
  planProgress,
  users,
} from "@/db";
import {
  createSession,
  destroySession,
  getSessionUser,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

async function authRateLimit(bucket: string, limit: number, windowMs: number): Promise<string | null> {
  try {
    const ip = clientIp(await headers());
    const result = rateLimit(`${bucket}:${ip}`, limit, windowMs);
    if (!result.allowed) {
      return `Demasiados intentos. Espera ${result.retryAfter} segundos antes de volver a intentarlo.`;
    }
  } catch {
    /* fuera de una petición (p. ej. pruebas): no limitar */
  }
  return null;
}

export type ActionState = { error?: string; success?: string };

const registerSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
  email: z.string().trim().toLowerCase().email("Correo electrónico no válido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(200),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo electrónico no válido"),
  password: z.string().min(1, "Introduce tu contraseña"),
});

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const blocked = await authRateLimit("register", 20, 60 * 60_000);
  if (blocked) return { error: blocked };
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  const { name, email, password } = parsed.data;

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) return { error: "Ya existe una cuenta con este correo electrónico." };

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users);
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const role = count === 0 || adminEmails.includes(email) ? "admin" : "user";

  const passwordHash = await hashPassword(password);
  const id = randomUUID();
  await db.insert(users).values({ id, name, email, passwordHash, role });
  await createSession({ id, name, email, role });
  redirect("/mi-espacio");
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const blocked = await authRateLimit("login", 30, 10 * 60_000);
  if (blocked) return { error: blocked };
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);

  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "Correo o contraseña incorrectos." };
  }

  await createSession({ id: user.id, email: user.email, name: user.name, role: user.role });
  const next = formData.get("next");
  redirect(typeof next === "string" && next.startsWith("/") ? next : "/mi-espacio");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function toggleFavoriteAction(
  personId: string,
  pathname: string,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Inicia sesión para guardar personajes." };

  const [existing] = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.personId, personId)))
    .limit(1);

  if (existing) {
    await db
      .delete(favorites)
      .where(and(eq(favorites.userId, user.id), eq(favorites.personId, personId)));
  } else {
    await db.insert(favorites).values({ userId: user.id, personId });
  }

  revalidatePath(pathname);
  revalidatePath("/mi-espacio");
  return { success: existing ? "Eliminado de tu espacio" : "Guardado en tu espacio" };
}

export async function saveNoteAction(
  personId: string,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Inicia sesión para escribir notas." };

  const content = String(formData.get("content") ?? "").trim();
  if (content.length < 2) return { error: "La nota está vacía." };
  if (content.length > 5000) return { error: "La nota es demasiado larga (máx. 5000)." };

  await db.insert(notes).values({
    id: randomUUID(),
    userId: user.id,
    personId,
    content,
  });
  revalidatePath(`/persona/${personId}`);
  revalidatePath("/mi-espacio");
  return { success: "Nota guardada." };
}

export async function deleteNoteAction(noteId: string): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  await db.delete(notes).where(and(eq(notes.id, noteId), eq(notes.userId, user.id)));
  revalidatePath("/mi-espacio");
}


/* ------------------------------------------------------------------ */
/*  Cuenta y administración                                           */
/* ------------------------------------------------------------------ */

export type FormState = { error?: string; success?: string };

async function requireUserId(): Promise<string> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar");
  return user.id;
}

const profileSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
  email: z.string().trim().toLowerCase().email("Correo electrónico no válido"),
});

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { error: "Inicia sesión para actualizar tu perfil." };
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  const { name, email } = parsed.data;
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing && existing.id !== user.id) {
    return { error: "Ese correo ya pertenece a otra cuenta." };
  }
  await db.update(users).set({ name, email }).where(eq(users.id, user.id));
  revalidatePath("/mi-espacio");
  revalidatePath("/", "layout");
  return { success: "Perfil actualizado." };
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Introduce tu contraseña actual"),
    next: z.string().min(8, "La nueva contraseña debe tener al menos 8 caracteres").max(200),
    confirm: z.string(),
  })
  .refine((data) => data.next === data.confirm, {
    message: "La confirmación no coincide con la nueva contraseña",
    path: ["confirm"],
  });

export async function changePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { error: "Inicia sesión para cambiar tu contraseña." };
  const parsed = passwordSchema.safeParse({
    current: formData.get("current"),
    next: formData.get("next"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  if (!row || !(await verifyPassword(parsed.data.current, row.passwordHash))) {
    return { error: "La contraseña actual no es correcta." };
  }
  const passwordHash = await hashPassword(parsed.data.next);
  await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
  return { success: "Contraseña actualizada." };
}

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    throw new Error("No tienes permisos de administración.");
  }
  return user;
}

export async function adminSetRoleAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!userId || !["user", "admin"].includes(role)) return;
  await db.update(users).set({ role }).where(eq(users.id, userId));
  revalidatePath("/admin");
}

export async function adminDeleteUserAction(userId: string): Promise<void> {
  const admin = await requireAdmin();
  if (admin.id === userId) return;
  await db.delete(users).where(eq(users.id, userId));
  revalidatePath("/admin");
}

/* ------------------------------------------------------------------ */
/*  Notas públicas                                                    */
/* ------------------------------------------------------------------ */

export async function toggleNotePublicAction(noteId: string): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const [note] = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, user.id)))
    .limit(1);
  if (!note) return;
  await db
    .update(notes)
    .set({ isPublic: !note.isPublic, updatedAt: new Date() })
    .where(and(eq(notes.id, noteId), eq(notes.userId, user.id)));
  revalidatePath("/mi-espacio");
  revalidatePath(`/persona/${note.personId}`);
}

/* ------------------------------------------------------------------ */
/*  Colecciones de estudio                                            */
/* ------------------------------------------------------------------ */

const collectionSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
  description: z.string().trim().max(400).optional(),
  isPublic: z.boolean().optional(),
});

export async function createCollectionAction(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  const parsed = collectionSchema.safeParse({
    name: formData.get("name"),
    description: String(formData.get("description") ?? "").trim() || undefined,
    isPublic: formData.get("isPublic") === "on",
  });
  if (!parsed.success) return;
  const id = randomUUID();
  await db.insert(collections).values({
    id,
    userId,
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    isPublic: parsed.data.isPublic ?? false,
  });
  revalidatePath("/colecciones");
  redirect(`/colecciones/${id}`);
}

export async function addPersonToCollectionAction(
  collectionId: string,
  formData: FormData,
): Promise<void> {
  const userId = await requireUserId();
  const personId = String(formData.get("personId") ?? "");
  if (!personId) return;
  const [collection] = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .limit(1);
  if (!collection) return;
  const [{ max }] = await db
    .select({ max: sql<number>`coalesce(max(${collectionItems.sortOrder}), -1)::int` })
    .from(collectionItems)
    .where(eq(collectionItems.collectionId, collectionId));
  await db
    .insert(collectionItems)
    .values({ collectionId, personId, sortOrder: Number(max) + 1 })
    .onConflictDoNothing();
  revalidatePath(`/colecciones/${collectionId}`);
  revalidatePath(`/persona/${personId}`);
}

export async function addToCollectionAction(
  personId: string,
  formData: FormData,
): Promise<void> {
  const userId = await requireUserId();
  const collectionId = String(formData.get("collectionId") ?? "");
  if (!collectionId) return;
  const [collection] = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .limit(1);
  if (!collection) return;
  const [{ max }] = await db
    .select({ max: sql<number>`coalesce(max(${collectionItems.sortOrder}), -1)::int` })
    .from(collectionItems)
    .where(eq(collectionItems.collectionId, collectionId));
  await db
    .insert(collectionItems)
    .values({
      collectionId,
      personId,
      sortOrder: Number(max) + 1,
    })
    .onConflictDoNothing();
  revalidatePath(`/colecciones/${collectionId}`);
  revalidatePath(`/persona/${personId}`);
}

export async function removeFromCollectionAction(
  collectionId: string,
  personId: string,
): Promise<void> {
  const userId = await requireUserId();
  const [collection] = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .limit(1);
  if (!collection) return;
  await db
    .delete(collectionItems)
    .where(
      and(
        eq(collectionItems.collectionId, collectionId),
        eq(collectionItems.personId, personId),
      ),
    );
  revalidatePath(`/colecciones/${collectionId}`);
}

export async function deleteCollectionAction(collectionId: string): Promise<void> {
  const userId = await requireUserId();
  await db
    .delete(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));
  revalidatePath("/colecciones");
  redirect("/colecciones");
}

export async function toggleCollectionPublicAction(collectionId: string): Promise<void> {
  const userId = await requireUserId();
  const [collection] = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .limit(1);
  if (!collection) return;
  await db
    .update(collections)
    .set({ isPublic: !collection.isPublic })
    .where(eq(collections.id, collectionId));
  revalidatePath(`/colecciones/${collectionId}`);
  revalidatePath("/colecciones");
}

/* ------------------------------------------------------------------ */
/*  Planes de estudio                                                 */
/* ------------------------------------------------------------------ */

export async function togglePlanStepAction(
  planId: string,
  stepIndex: number,
): Promise<void> {
  const userId = await requireUserId();
  const [existing] = await db
    .select()
    .from(planProgress)
    .where(
      and(
        eq(planProgress.userId, userId),
        eq(planProgress.planId, planId),
        eq(planProgress.stepIndex, stepIndex),
      ),
    )
    .limit(1);
  if (existing) {
    await db
      .delete(planProgress)
      .where(
        and(
          eq(planProgress.userId, userId),
          eq(planProgress.planId, planId),
          eq(planProgress.stepIndex, stepIndex),
        ),
      );
  } else {
    await db.insert(planProgress).values({ userId, planId, stepIndex });
  }
  revalidatePath("/planes");
  revalidatePath(`/planes/${planId}`);
  revalidatePath("/mi-espacio");
}
