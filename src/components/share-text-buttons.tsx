"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, MessageCircle } from "lucide-react";
import { copyTextToClipboard, passageHasRedLetter, whatsappShareUrl, type SharePassage } from "@/lib/share-text";
import {
  blobToBase64,
  downloadImageBlob,
  renderPassageImage,
  shareImageFilename,
} from "@/lib/share-image";

const MAX_WHATSAPP_DIRECT_LENGTH = 3500;

type ShareStatus =
  | "idle"
  | "copied"
  | "error"
  | "long-copied"
  | "generating"
  | "shared"
  | "downloaded"
  | "downloaded-copied";

type NativeShareBridge = {
  shareImage?: (base64: string, filename: string, text: string) => boolean | void;
};

type IosShareBridge = {
  messageHandlers?: {
    toledotShareImage?: { postMessage: (payload: Record<string, string>) => void };
  };
};

export function ShareTextButtons({
  text,
  passage,
  copyLabel = "Copiar texto",
  whatsappLabel = "Compartir por WhatsApp",
  compact = false,
  iconOnly = false,
  className = "",
}: {
  text: string;
  /** Pasaje estructurado; si incluye palabras de Jesús, WhatsApp comparte una imagen con rojo. */
  passage?: SharePassage;
  copyLabel?: string;
  whatsappLabel?: string;
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}) {
  const [status, setStatus] = useState<ShareStatus>("idle");
  const timerRef = useRef<number | null>(null);
  const busyRef = useRef(false);
  const hasRedLetter = passage ? passageHasRedLetter(passage) : false;

  useEffect(
    () => () => {
      if (timerRef.current != null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  function showStatus(value: ShareStatus, duration = 2400) {
    setStatus(value);
    if (timerRef.current != null) window.clearTimeout(timerRef.current);
    if (duration > 0) {
      timerRef.current = window.setTimeout(() => setStatus("idle"), duration);
    }
  }

  async function copy() {
    const ok = await copyTextToClipboard(text);
    showStatus(ok ? "copied" : "error");
  }

  async function shareRedLetterImage() {
    if (!passage || busyRef.current) return;
    busyRef.current = true;
    showStatus("generating", 0);
    try {
      const blob = await renderPassageImage(passage);
      const filename = shareImageFilename(passage);

      const androidBridge = (window as unknown as { ToledotAndroid?: NativeShareBridge })
        .ToledotAndroid;
      if (androidBridge?.shareImage) {
        const started = androidBridge.shareImage(await blobToBase64(blob), filename, text);
        if (started !== false) {
          showStatus("shared");
          return;
        }
      }

      const iosBridge = (window as unknown as { webkit?: IosShareBridge }).webkit;
      const iosHandler = iosBridge?.messageHandlers?.toledotShareImage;
      if (iosHandler?.postMessage) {
        iosHandler.postMessage({ base64: await blobToBase64(blob), filename, text });
        showStatus("shared");
        return;
      }

      const file = new File([blob], filename, { type: "image/png" });
      const shareData: ShareData = {
        files: [file],
        text,
        title: filename.replace(/\.png$/i, ""),
      };
      if (
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share(shareData);
          showStatus("shared");
        } catch (error) {
          if ((error as DOMException | undefined)?.name === "AbortError") {
            showStatus("idle", 0);
          } else {
            throw error;
          }
        }
        return;
      }

      // Escritorio sin Web Share API: descarga la imagen y copia el texto.
      downloadImageBlob(blob, filename);
      const copied = await copyTextToClipboard(text);
      showStatus(copied ? "downloaded-copied" : "downloaded", 4200);
    } catch {
      showStatus("error");
    } finally {
      busyRef.current = false;
    }
  }

  async function onWhatsAppClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (hasRedLetter) {
      event.preventDefault();
      await shareRedLetterImage();
      return;
    }
    if (text.length <= MAX_WHATSAPP_DIRECT_LENGTH) return;
    event.preventDefault();
    const ok = await copyTextToClipboard(text);
    showStatus(ok ? "long-copied" : "error");
    window.open("https://wa.me/", "_blank", "noopener,noreferrer");
  }

  const sizeClass = iconOnly
    ? "p-1"
    : compact
      ? "gap-1 px-2 py-1 text-[11px]"
      : "gap-1.5 px-2.5 py-2 text-xs";
  const buttonClass = `inline-flex items-center rounded-lg border border-line bg-surface font-semibold text-muted transition hover:border-accent/40 hover:text-accent ${sizeClass}`;
  const copied = status === "copied" || status === "long-copied";
  const copyText =
    status === "copied"
      ? "Copiado"
      : status === "long-copied"
        ? "Copiado: pégalo en WhatsApp"
        : status === "error"
          ? "No se pudo copiar"
          : copyLabel;
  const whatsappText =
    status === "generating"
      ? "Creando imagen…"
      : status === "shared"
        ? "Imagen lista"
        : status === "downloaded" || status === "downloaded-copied"
          ? "Imagen descargada"
          : compact
            ? "WhatsApp"
            : whatsappLabel;

  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={copy}
        className={buttonClass}
        aria-label={copyLabel}
        title={iconOnly ? copyText : copyLabel}
      >
        {copied && status !== "long-copied" ? (
          <Check className="size-3.5 shrink-0" />
        ) : (
          <Copy className="size-3.5 shrink-0" />
        )}
        {!iconOnly && <span>{copyText}</span>}
      </button>
      <a
        href={whatsappShareUrl(text)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onWhatsAppClick}
        className={buttonClass}
        aria-label={whatsappLabel}
        title={
          iconOnly
            ? status === "generating"
              ? "Creando imagen con letras rojas…"
              : status === "downloaded" || status === "downloaded-copied"
                ? "Imagen descargada: adjúntala en WhatsApp"
                : whatsappLabel
            : whatsappLabel
        }
      >
        {status === "generating" ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
        ) : (
          <MessageCircle className="size-3.5 shrink-0" />
        )}
        {!iconOnly && <span>{whatsappText}</span>}
      </a>
      <span role="status" aria-live="polite" className="sr-only">
        {status === "copied" ? "Texto copiado al portapapeles." : ""}
        {status === "long-copied" ? "Texto copiado al portapapeles; pégalo en WhatsApp." : ""}
        {status === "generating" ? "Creando imagen con las palabras de Jesús en rojo." : ""}
        {status === "shared" ? "Imagen lista para compartir por WhatsApp." : ""}
        {status === "downloaded"
          ? "Imagen descargada; adjúntala en WhatsApp."
          : ""}
        {status === "downloaded-copied"
          ? "Imagen descargada y texto copiado; adjúntalos en WhatsApp."
          : ""}
        {status === "error" ? "No se pudo completar la acción." : ""}
      </span>
    </span>
  );
}
