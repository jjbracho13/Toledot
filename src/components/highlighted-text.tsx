import { Fragment } from "react";
import { splitHighlighted } from "@/lib/highlight";

/** Muestra un texto resaltando los términos de la búsqueda (sin acentos). */
export function HighlightedText({
  text,
  query,
  className,
}: {
  text: string;
  query: string;
  className?: string;
}) {
  const parts = splitHighlighted(text, query);
  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.highlight ? (
          <mark
            key={index}
            className="rounded-sm bg-accent-soft px-0.5 text-fg decoration-accent/60 underline-offset-2"
          >
            {part.text}
          </mark>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </span>
  );
}
