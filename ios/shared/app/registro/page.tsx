import Link from "next/link";
import { redirect } from "next/navigation";
import { BookMarked, Check, HeartHandshake, NotebookPen } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";
import { Breadcrumbs } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Crear cuenta" };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/mi-espacio");

  return (
    <section className="container-page py-10 md:py-16">
      <div className="mb-6">
        <Breadcrumbs items={[{ href: "/", label: "Inicio" }, { label: "Crear cuenta" }]} />
      </div>

      <div className="grid items-center gap-10 md:grid-cols-2">
        <div className="hidden md:block">
          <p className="ornament">Cuenta gratuita</p>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-balance">
            Convierte la genealogía en tu propio cuaderno de estudio.
          </h1>
          <ul className="mt-6 space-y-3 text-sm text-muted">
            {[
              "Marca personajes favoritos para consultarlos al instante.",
              "Escribe notas privadas en cada ficha.",
              "Organiza tu estudio de los linajes mesiánicos.",
              "Accede desde cualquier dispositivo con la misma cuenta.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
                  <Check className="size-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-8 grid grid-cols-3 gap-2 text-center">
            {[
              { icon: HeartHandshake, label: "Favoritos" },
              { icon: NotebookPen, label: "Notas" },
              { icon: BookMarked, label: "Estudio" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-line bg-surface/60 p-3">
                <item.icon className="mx-auto size-5 text-accent" />
                <p className="mt-1.5 text-[11px] font-semibold text-muted">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card mx-auto w-full max-w-md p-6 md:p-8">
          <h2 className="font-display text-2xl font-semibold">Crear cuenta</h2>
          <p className="mt-1 text-sm text-muted">
            Gratis, sin publicidad. Solo necesitas un correo y una contraseña.
          </p>
          <div className="mt-6">
            <AuthForm mode="register" />
          </div>
          <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
            Tus notas son privadas. No compartimos tus datos.{" "}
            <Link href="/" className="underline hover:text-accent">
              Volver al inicio
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
