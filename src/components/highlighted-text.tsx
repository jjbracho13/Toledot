import { Fragment } from "react";
import { splitHighlighted } from "@/lib/highlight";
import { splitRedLetter, type RedLetterRange } from "@/lib/red-letter";

/**
 * Muestra un texto resaltando los términos de la búsqueda (sin acentos) y,
 * cuando se indica, las palabras de Jesús en letras rojas.
 */
export function HighlightedText({
  text,
  query,
  className,
  redLetter,
}: {
  text: string;
  query: string;
  className?: string;
  redLetter?: readonly (readonly [number, number])[];
}) {
  const redParts = splitRedLetter(text, redLetter as RedLetterRange[] | undefined);
  return (
    <span className={className}>
      {redParts.map((part, partIndex) => {
        const pieces = splitHighlighted(part.text, query).map((piece, index) =>
          piece.highlight ? (
            <mark
              key={index}
              className={`rounded-sm bg-accent-soft px-0.5 decoration-accent/60 underline-offset-2 ${
                part.red ? "text-inherit" : "text-fg"
              }`}
            >
              {piece.text}
            </mark>
          ) : (
            <Fragment key={index}>{piece.text}</Fragment>
          ),
        );
        return part.red ? (
          <span key={`red-${partIndex}`} className="jesus-words">
            {pieces}
          </span>
        ) : (
          <Fragment key={partIndex}>{pieces}</Fragment>
        );
      })}
    </span>
  );
}
