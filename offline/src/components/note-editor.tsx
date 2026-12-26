import { useState, type FormEvent } from "react";
import { NotebookPen } from "lucide-react";
import { useNotes } from "../lib/store";

/** Editor de notas personales guardadas solo en este dispositivo. */
export function NoteEditor({ personId }: { personId: string }) {
  const { addNote } = useNotes();
  const [content, setContent] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const created = addNote(personId, content);
    if (!created) {
      setMessage("Escribe al menos un par de caracteres.");
      return;
    }
    setContent("");
    setMessage("Nota guardada en este teléfono.");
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
        <p className="text-xs text-muted">{message ?? `${content.length}/5000 caracteres`}</p>
        <button
          type="submit"
          disabled={content.trim().length < 2}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <NotebookPen className="size-4" />
          Guardar nota
        </button>
      </div>
    </form>
  );
}
