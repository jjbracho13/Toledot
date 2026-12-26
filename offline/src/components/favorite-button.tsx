import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFavorites } from "../lib/store";

/** Botón de favorito local: guarda el personaje en este teléfono. */
export function FavoriteButton({ personId }: { personId: string }) {
  const { favorites, toggle } = useFavorites();
  const favorite = favorites.includes(personId);

  return (
    <button
      type="button"
      onClick={() => toggle(personId)}
      aria-pressed={favorite}
      className={cn(
        "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
        favorite
          ? "border-brick/30 bg-brick/10 text-brick"
          : "border-line bg-surface text-muted hover:border-accent/40 hover:text-accent",
      )}
    >
      <Heart className={cn("size-4", favorite && "fill-brick")} />
      {favorite ? "Guardado en tu espacio" : "Guardar personaje"}
    </button>
  );
}
