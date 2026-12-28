/**
 * Limitador de peticiones en memoria (ventana fija) para protección básica
 * contra fuerza bruta y abuso de API. En un despliegue con varias instancias,
 * sustituir por Redis o el limitador del proxy inverso.
 */

type Bucket = { count: number; resetAt: number };

const globalStore = globalThis as unknown as {
  __toledotRate?: Map<string, Bucket>;
  __toledotRateTimer?: ReturnType<typeof setInterval>;
};
const store: Map<string, Bucket> = globalStore.__toledotRate ?? new Map();
globalStore.__toledotRate = store;

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
};

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfter: 0 };
  }
  existing.count += 1;
  if (existing.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, remaining: limit - existing.count, retryAfter: 0 };
}

/** Obtiene la IP del cliente a partir de las cabeceras del proxy. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "desconocida";
  return headers.get("x-real-ip")?.trim() || "local";
}

// Limpieza periódica para que el mapa no crezca indefinidamente.
if (!globalStore.__toledotRateTimer) {
  globalStore.__toledotRateTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of store) {
      if (bucket.resetAt <= now) store.delete(key);
    }
  }, 60_000);
  // No mantener vivo el proceso por el temporizador.
  globalStore.__toledotRateTimer.unref?.();
}
