"use client";

import { ArrowLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

/** Ruta razonable a la que volver cuando no hay historial dentro de la app. */
function fallbackFor(pathname: string): string {
  if (pathname.startsWith("/persona/")) return "/personajes";
  if (pathname.startsWith("/biblia/")) {
    const segments = pathname.split("/").filter(Boolean);
    return segments.length >= 3 ? `/biblia/${segments[1]}` : "/biblia";
  }
  if (pathname.startsWith("/linaje/")) return "/linajes";
  if (pathname.startsWith("/planes/")) return "/planes";
  if (pathname.startsWith("/colecciones/")) return "/colecciones";
  return "/";
}

/**
 * Botón «Volver» de la cabecera. En la portada no aparece. Si hay historial
 * vuelve a la pantalla anterior; si se abrió la página directamente, sube a
 * su sección principal.
 */
export function BackButton({ className }: { className?: string }) {
  const router = useRouter();
  const pathname = usePathname();

  if (pathname === "/") return null;

  function goBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackFor(pathname));
    }
  }

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Volver a la página anterior"
      title="Volver"
      className={cn(
        "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line/80 bg-surface/70 px-2 text-xs font-semibold text-muted shadow-sm transition duration-200 hover:border-accent/40 hover:bg-surface hover:text-accent active:scale-95 sm:px-2.5",
        className,
      )}
    >
      <ArrowLeft className="size-4" />
      <span className="hidden sm:inline">Volver</span>
    </button>
  );
}
