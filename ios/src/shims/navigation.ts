/**
 * Sustituto mínimo de `next/navigation` para el bundle offline.
 * Redirige las llamadas del router de Next a nuestro enrutador por hash.
 */
type NavigateOptions = { replace?: boolean; scroll?: boolean };

const routeEvent = "toledot:navigate";

function go(to: string, options?: NavigateOptions): void {
  let target = String(to ?? "/").trim();
  if (target.startsWith("#")) target = target.slice(1);
  if (!target.startsWith("/")) target = `/${target}`;
  const hash = `#${target}`;
  if (options?.replace) {
    window.history.replaceState(null, "", hash);
    window.dispatchEvent(new CustomEvent(routeEvent));
  } else if (window.location.hash === hash) {
    window.dispatchEvent(new CustomEvent(routeEvent));
  } else {
    window.location.hash = hash;
  }
  if (options?.scroll !== false && !options?.replace) {
    window.scrollTo({ top: 0, behavior: "auto" });
  }
}

export function useRouter() {
  return {
    push: (to: string, options?: NavigateOptions) => go(to, options),
    replace: (to: string, options?: NavigateOptions) => go(to, { ...options, replace: true }),
    back: () => window.history.back(),
    forward: () => window.history.forward(),
    refresh: () => window.dispatchEvent(new CustomEvent(routeEvent)),
    prefetch: () => undefined,
  };
}

export function usePathname(): string {
  const raw = (window.location.hash || "#/").slice(1);
  return raw.split("?")[0] || "/";
}

export function useSearchParams(): URLSearchParams {
  const raw = (window.location.hash || "#/").slice(1);
  const index = raw.indexOf("?");
  return new URLSearchParams(index >= 0 ? raw.slice(index + 1).split("#")[0] : "");
}

export function notFound(): never {
  throw new Error("NOT_FOUND");
}

export { routeEvent };
