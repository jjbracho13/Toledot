"use client";

import { useState } from "react";
import { Check, Link2, Printer, Share2 } from "lucide-react";

export function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url: window.location.href });
        return;
      } catch {
        /* cancelado por el usuario */
      }
    }
    await copy();
  }

  return (
    <div className="no-print flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-2 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
      >
        {copied ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
        {copied ? "Enlace copiado" : "Copiar enlace"}
      </button>
      <button
        type="button"
        onClick={share}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-2 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
      >
        <Share2 className="size-3.5" />
        Compartir
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-2 text-xs font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
      >
        <Printer className="size-3.5" />
        Imprimir / PDF
      </button>
    </div>
  );
}
