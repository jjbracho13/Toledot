import { BIBLE_ATTRIBUTION, BIBLE_NAME } from "./bible-meta";
import { splitRedLetter, type RedLetterRange } from "./red-letter";
import { formatVerseList, type SharePassage } from "./share-text";

/**
 * Genera una imagen PNG del pasaje con las palabras de Jesús en rojo.
 * WhatsApp no admite color en el texto, así que el botón de compartir
 * envía esta imagen para conservar las letras rojas tal como en el lector.
 */

const IMAGE_WIDTH = 1080;
const PADDING = 72;
const MAX_IMAGE_HEIGHT = 12000;
const COLORS = {
  background: "#f7f2e8",
  border: "#d9ccb4",
  text: "#241d14",
  muted: "#6d6150",
  accent: "#95671c",
  jesus: "#a11a1a",
} as const;

type RunKind = "normal" | "red" | "accent";
type DrawRun = { text: string; kind: RunKind };
type LineToken = { text: string; kind: RunKind; width: number };
type WrappedLine = { tokens: LineToken[]; width: number };

const SANS_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const SERIF_FONT = 'Georgia, "Times New Roman", Times, serif';

function colorFor(kind: RunKind): string {
  if (kind === "red") return COLORS.jesus;
  if (kind === "accent") return COLORS.accent;
  return COLORS.text;
}

function passageRuns(text: string, red?: readonly RedLetterRange[]): DrawRun[] {
  return splitRedLetter(text, red).map((part) => ({
    text: part.text,
    kind: part.red ? "red" : "normal",
  }));
}

function wrapRuns(
  ctx: CanvasRenderingContext2D,
  runs: readonly DrawRun[],
  maxWidth: number,
): WrappedLine[] {
  const lines: WrappedLine[] = [];
  let current: LineToken[] = [];
  let currentWidth = 0;

  for (const run of runs) {
    const pieces = run.text.match(/\S+\s*|\s+/g) ?? [];
    for (const piece of pieces) {
      const tokenWidth = ctx.measureText(piece.trimEnd()).width;
      if (current.length > 0 && currentWidth + tokenWidth > maxWidth) {
        lines.push({ tokens: current, width: currentWidth });
        current = [];
        currentWidth = 0;
        if (!piece.trim()) continue;
      }
      current.push({ text: piece, kind: run.kind, width: ctx.measureText(piece).width });
      currentWidth += tokenWidth;
    }
  }
  if (current.length > 0) lines.push({ tokens: current, width: currentWidth });
  return lines;
}

function wrapPlainText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): WrappedLine[] {
  return wrapRuns(ctx, [{ text, kind: "normal" }], maxWidth);
}

function passageTitle(passage: SharePassage): string {
  const reference = `${passage.bookName} ${passage.chapter}`;
  const verses = passage.verses.map((verse) => verse.verse);
  return verses.length > 0 ? `${reference}:${formatVerseList(verses)}` : reference;
}

type Layout = {
  height: number;
  title: string;
  bodySize: number;
  bodyLineHeight: number;
  titleFont: string;
  subtitleFont: string;
  bodyFont: string;
  footerFont: string;
  bodyLines: Array<{ line: WrappedLine; newVerse: boolean }>;
  footerLines: WrappedLine[];
  bodyStartY: number;
  footerStartY: number;
};

function computeLayout(
  ctx: CanvasRenderingContext2D,
  passage: SharePassage,
  bodySize: number,
): Layout {
  const contentWidth = IMAGE_WIDTH - PADDING * 2;
  const title = passageTitle(passage);
  const titleFont = `700 52px ${SANS_FONT}`;
  const subtitleFont = `500 28px ${SANS_FONT}`;
  const bodyFont = `400 ${bodySize}px ${SERIF_FONT}`;
  const footerFont = `400 24px ${SANS_FONT}`;
  const bodyLineHeight = Math.round(bodySize * 1.48);
  const subtitleLineHeight = 40;
  const footerLineHeight = 36;
  const multiVerse = passage.verses.length > 1;

  let y = PADDING;
  y += 64; // título
  y += subtitleLineHeight; // versión
  y += 24;
  y += 1;
  y += 34;
  const bodyStartY = y;

  const bodyLines: Array<{ line: WrappedLine; newVerse: boolean }> = [];
  passage.verses.forEach((row, verseIndex) => {
    ctx.font = bodyFont;
    const runs = passageRuns(row.text, row.red);
    if (multiVerse) runs.unshift({ text: `${row.verse}. `, kind: "accent" });
    const wrapped = wrapRuns(ctx, runs, contentWidth);
    wrapped.forEach((line, lineIndex) => {
      bodyLines.push({ line, newVerse: verseIndex > 0 && lineIndex === 0 });
    });
  });

  y = bodyStartY;
  for (const row of bodyLines) {
    if (row.newVerse) y += 14;
    y += bodyLineHeight;
  }
  y += 32;
  ctx.font = footerFont;
  const footerLines = wrapPlainText(ctx, BIBLE_ATTRIBUTION, contentWidth);
  y += 1;
  y += 24;
  y += footerLines.length * footerLineHeight;
  y += PADDING - 16;

  return {
    height: Math.max(560, Math.ceil(y)),
    title,
    bodySize,
    bodyLineHeight,
    titleFont,
    subtitleFont,
    bodyFont,
    footerFont,
    bodyLines,
    footerLines,
    bodyStartY,
    footerStartY: y - (PADDING - 16) - footerLines.length * footerLineHeight,
  };
}

function drawPassageCanvas(passage: SharePassage): HTMLCanvasElement {
  const measureCanvas = document.createElement("canvas");
  const measureCtx = measureCanvas.getContext("2d");
  if (!measureCtx) throw new Error("No se pudo preparar el lienzo");

  let bodySize = 40;
  let layout = computeLayout(measureCtx, passage, bodySize);
  while (layout.height > MAX_IMAGE_HEIGHT && bodySize > 24) {
    bodySize -= 2;
    layout = computeLayout(measureCtx, passage, bodySize);
  }

  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = layout.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo dibujar la imagen");

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(PADDING, PADDING - 18, 88, 6);

  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  // Cabecera: referencia y versión.
  ctx.font = layout.titleFont;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(layout.title, PADDING, PADDING);

  ctx.font = layout.subtitleFont;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(BIBLE_NAME, PADDING, PADDING + 64);

  // Separador.
  const dividerY = layout.bodyStartY - 34;
  ctx.fillStyle = COLORS.border;
  ctx.fillRect(PADDING, dividerY, IMAGE_WIDTH - PADDING * 2, 2);

  // Cuerpo del pasaje con palabras de Jesús en rojo.
  let y = layout.bodyStartY;
  ctx.font = layout.bodyFont;
  for (const row of layout.bodyLines) {
    if (row.newVerse) y += 14;
    let x = PADDING;
    for (const token of row.line.tokens) {
      ctx.fillStyle = colorFor(token.kind);
      ctx.fillText(token.text, x, y);
      x += token.width;
    }
    y += layout.bodyLineHeight;
  }

  // Atribución.
  ctx.fillStyle = COLORS.border;
  ctx.fillRect(PADDING, layout.footerStartY - 24, IMAGE_WIDTH - PADDING * 2, 2);
  ctx.font = layout.footerFont;
  ctx.fillStyle = COLORS.muted;
  let footerY = layout.footerStartY;
  for (const line of layout.footerLines) {
    let x = PADDING;
    for (const token of line.tokens) {
      ctx.fillText(token.text, x, footerY);
      x += token.width;
    }
    footerY += 36;
  }

  return canvas;
}

/** Genera el PNG del pasaje (con rojo en las palabras de Jesús). */
export async function renderPassageImage(passage: SharePassage): Promise<Blob> {
  const canvas = drawPassageCanvas(passage);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo generar la imagen"));
    }, "image/png");
  });
}

/** Nombre de archivo legible para la imagen compartida. */
export function shareImageFilename(passage: SharePassage): string {
  const slug = `${passage.bookName}-${passage.chapter}-${passage.verses
    .map((verse) => verse.verse)
    .join("-")}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "toledot-pasaje"}.png`;
}

/** Convierte un Blob en base64 sin el prefijo data:. */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("No se pudo leer la imagen"));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

/** Descarga la imagen en navegadores sin Web Share API (escritorio). */
export function downloadImageBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
