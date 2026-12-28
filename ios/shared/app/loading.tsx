export default function Loading() {
  return (
    <div className="container-page py-14 md:py-20" aria-busy="true" aria-label="Cargando">
      <div className="h-3 w-32 animate-pulse rounded-full bg-surface-2" />
      <div className="mt-4 h-10 w-2/3 max-w-xl animate-pulse rounded-lg bg-surface-2" />
      <div className="mt-3 h-4 w-full max-w-2xl animate-pulse rounded bg-surface-2/80" />
      <div className="mt-1.5 h-4 w-4/5 max-w-xl animate-pulse rounded bg-surface-2/70" />

      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="card h-28 animate-pulse p-4">
            <div className="flex items-start gap-3">
              <div className="size-10 shrink-0 rounded-full bg-surface-2" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded bg-surface-2" />
                <div className="h-3 w-1/2 rounded bg-surface-2/80" />
                <div className="h-3 w-1/3 rounded bg-surface-2/60" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Cargando contenido…</span>
    </div>
  );
}
