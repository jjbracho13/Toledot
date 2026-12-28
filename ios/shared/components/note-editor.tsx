"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, NotebookPen } from "lucide-react";
import { saveNoteAction } from "@/lib/actions";

export function NoteEditor({
  personId,
  isLoggedIn,
}: {
  personId: string;
  isLoggedIn: boolean;
}) {
  const [content, setContent] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  if (!isLoggedIn) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface/50 p-4 text-sm text-muted">
        <NotebookPen className="mb-2 size-4 text-accent" />
        <Link
          href={`/entrar?next=${encodeURIComponent(pathname)}`}
          className="font-semibold text-accent hover:underline"
        >
          Inicia sesión
        </Link>{" "}
        para guardar tus propias notas y observaciones sobre este personaje.
      </div>
    );
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("content", content);
    setMessage(null);
    startTransition(async () => {
      const result = await saveNoteAction(personId, formData);
      if (result.error) {
        setFailed(true);
        setMessage(result.error);
        return;
      }
      setFailed(false);
      setMessage(result.success ?? "Nota guardada.");
      setContent("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        rows={4}
        maxLength={5000}
        placeholder="Escribe una observación personal, una pregunta o una conexión con otro pasaje…"
        className="w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-fg outline-none transition placeholder:text-muted/70 focus:border-accent/50"
      />
      <div className="flex items-center justify-between gap-3">
        <p className={`text-xs ${failed ? "text-brick" : "text-muted"}`}>
          {message ?? `${content.length}/5000 caracteres`}
        </p>
        <button
          type="submit"
          disabled={pending || content.trim().length < 2}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <NotebookPen className="size-4" />}
          Guardar nota
        </button>
      </div>
    </form>
  );
}
