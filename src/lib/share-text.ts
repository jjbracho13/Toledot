import { BIBLE_VERSION } from "./bible-meta";
import type { RedLetterRange } from "./red-letter";

export type PassageVerse = {
  verse: number;
  text: string;
  /** Rangos de palabras de Jesús dentro del texto (para compartir en rojo). */
  red?: readonly RedLetterRange[];
};

export type SharePassage = {
  bookName: string;
  chapter: number;
  verses: readonly PassageVerse[];
};

/** ¿El pasaje contiene palabras de Jesús que deban conservar el rojo? */
export function passageHasRedLetter(passage: SharePassage): boolean {
  return passage.verses.some((verse) => (verse.red?.length ?? 0) > 0);
}

/** Comprime una lista de versículos: 1,2,3,5 -> "1-3,5". */
export function formatVerseList(verses: readonly number[]): string {
  const sorted = [...new Set(verses)]
    .filter((verse) => Number.isInteger(verse) && verse >= 1)
    .sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  const parts: string[] = [];
  let start = sorted[0];
  let previous = sorted[0];
  for (let index = 1; index < sorted.length; index++) {
    const current = sorted[index];
    if (current === previous + 1) {
      previous = current;
      continue;
    }
    parts.push(start === previous ? `${start}` : `${start}-${previous}`);
    start = current;
    previous = current;
  }
  parts.push(start === previous ? `${start}` : `${start}-${previous}`);
  return parts.join(",");
}

/** Texto listo para copiar o compartir por WhatsApp. */
export function formatPassageText({
  bookName,
  chapter,
  verses,
  version = BIBLE_VERSION,
}: {
  bookName: string;
  chapter: number;
  verses: readonly PassageVerse[];
  version?: string;
}): string {
  if (verses.length === 0) return "";
  const reference = `${bookName} ${chapter}:${formatVerseList(verses.map((row) => row.verse))}`;
  const header = `${reference} (${version})`;
  if (verses.length === 1) {
    return `${header}\n\n«${verses[0].text}»`;
  }
  const body = verses.map((row) => `${row.verse}. ${row.text}`).join("\n");
  return `${header}\n\n${body}`;
}

/** Enlace de WhatsApp con el texto codificado. */
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Copia texto al portapapeles con respaldo para WebView/navegadores antiguos. */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* usar el respaldo */
  }
  try {
    if (typeof document === "undefined") return false;
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}
