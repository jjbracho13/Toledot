import Link from "next/link";
import { redirect } from "next/navigation";
import { Quote } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";
import { Breadcrumbs } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrar" };

type SearchParams = Promise<{ next?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getSessionUser();
  if (user) redirect("/mi-espacio");
  const { next } = await searchParams;

  return (
    <section className="container-page py-10 md:py-16">
      <div className="mb-6">
        <Breadcrumbs items={[{ href: "/", label: "Inicio" }, { label: "Entrar" }]} />
      </div>

      <div className="grid items-center gap-10 md:grid-cols-2">
        <div className="hidden md:block">
          <p className="ornament">Tu estudio personal</p>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-balance">
            Vuelve a tus personajes, tus notas y tus hallazgos.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
            Tu cuenta guarda favoritos y observaciones privadas. Todo tu estudio de las
            genealogías, siempre a mano.
          </p>
          <blockquote className="mt-8 rounded-2xl border border-accent/20 bg-accent-soft/40 p-5">
            <Quote className="size-5 text-accent" />
            <p className="mt-2 font-display text-lg italic leading-relaxed">
              «Estas son las generaciones de los hijos de Noé: Sem, Cam y Jafet…»
            </p>
            <footer className="mt-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Génesis 10:1
            </footer>
          </blockquote>
        </div>

        <div className="card mx-auto w-full max-w-md p-6 md:p-8">
          <h2 className="font-display text-2xl font-semibold">Entrar</h2>
          <p className="mt-1 text-sm text-muted">
            Accede para guardar personajes y escribir tus notas.
          </p>
          <div className="mt-6">
            <AuthForm mode="login" next={next} />
          </div>
          <p className="mt-4 text-center text-[11px] text-muted">
            Al continuar aceptas que tus notas y favoritos se guarden en tu cuenta.{" "}
            <Link href="/" className="underline hover:text-accent">
              Volver al inicio
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
