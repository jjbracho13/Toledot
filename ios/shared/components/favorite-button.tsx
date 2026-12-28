"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { toggleFavoriteAction } from "@/lib/actions";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  personId,
  initial,
  isLoggedIn,
}: {
  personId: string;
  initial: boolean;
  isLoggedIn: boolean;
}) {
  const [favorite, setFavorite] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const pathname = usePathname();

  if (!isLoggedIn) {
    return (
      <Link
        href={`/entrar?next=${encodeURIComponent(pathname)}`}
        className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
      >
        <Heart className="size-4" />
        Guardar personaje
      </Link>
    );
  }

  function toggle() {
    setError(null);
    startTransition(async () => {
      const result = await toggleFavoriteAction(personId, pathname);
      if (result.error) {
        setError(result.error);
        return;
      }
      setFavorite((value) => !value);
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={favorite}
        className={cn(
          "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
          favorite
            ? "border-brick/30 bg-brick/10 text-brick"
            : "border-line bg-surface text-muted hover:border-accent/40 hover:text-accent",
        )}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Heart className={cn("size-4", favorite && "fill-brick")} />
        )}
        {favorite ? "Guardado en tu espacio" : "Guardar personaje"}
      </button>
      {error && <p className="text-xs text-brick">{error}</p>}
    </div>
  );
}
