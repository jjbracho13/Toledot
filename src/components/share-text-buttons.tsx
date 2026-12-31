"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { copyTextToClipboard, whatsappShareUrl } from "@/lib/share-text";

const MAX_WHATSAPP_DIRECT_LENGTH = 3500;

export function ShareTextButtons({
  text,
  copyLabel = "Copiar texto",
  whatsappLabel = "Compartir por WhatsApp",
  compact = false,
  iconOnly = false,
  className = "",
}: {
  text: string;
  copyLabel?: string;
  whatsappLabel?: string;
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "error" | "long-copied">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current != null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  function showStatus(value: "copied" | "error" | "long-copied") {
    setStatus(value);
    if (timerRef.current != null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStatus("idle"), 2400);
  }

  async function copy() {
    const ok = await copyTextToClipboard(text);
    showStatus(ok ? "copied" : "error");
  }

  async function onWhatsAppClick(event: React.MouseEvent<HTMLAnchorElement>) {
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
        title={whatsappLabel}
      >
        <MessageCircle className="size-3.5 shrink-0" />
        {!iconOnly && <span>{compact ? "WhatsApp" : whatsappLabel}</span>}
      </a>
      <span role="status" aria-live="polite" className="sr-only">
        {status === "copied" ? "Texto copiado al portapapeles." : ""}
        {status === "long-copied" ? "Texto copiado al portapapeles; pégalo en WhatsApp." : ""}
        {status === "error" ? "No se pudo copiar el texto." : ""}
      </span>
    </span>
  );
}
