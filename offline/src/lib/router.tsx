import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type RouteState = {
  /** Ruta sin query ni ancla, siempre empezando por `/`. */
  path: string;
  /** Parámetros de la query que va después del `?` dentro del hash. */
  query: URLSearchParams;
  /** Ancla interna (por ejemplo `v16` en `#/biblia/juan/3?v=16#v16`). */
  anchor: string | null;
  /** Hash completo tal como lo usa el navegador (empieza por `#`). */
  hash: string;
  /** Ruta + query + ancla sin el `#` inicial. */
  full: string;
};

export function parseLocation(rawHash: string): RouteState {
  let raw = rawHash.replace(/^#/, "");
  if (!raw) raw = "/";

  let anchor: string | null = null;
  const anchorIndex = raw.indexOf("#");
  if (anchorIndex >= 0) {
    anchor = raw.slice(anchorIndex + 1) || null;
    raw = raw.slice(0, anchorIndex);
  }

  const queryIndex = raw.indexOf("?");
  let path = queryIndex >= 0 ? raw.slice(0, queryIndex) : raw;
  const queryString = queryIndex >= 0 ? raw.slice(queryIndex + 1) : "";
  if (!path.startsWith("/")) path = `/${path}`;
  if (path.length > 1) path = path.replace(/\/+$/, "");

  const query = new URLSearchParams(queryString);
  const full = `${path}${queryString ? `?${queryString}` : ""}${anchor ? `#${anchor}` : ""}`;
  return { path, query, anchor, hash: `#${full}`, full };
}

export function decodeSegment(value: string | undefined): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

type NavigateOptions = { replace?: boolean };
type RouterValue = {
  route: RouteState;
  navigate: (to: string, options?: NavigateOptions) => void;
};

const RouterContext = createContext<RouterValue | null>(null);

function normalizeTarget(to: string): string {
  let target = String(to ?? "/").trim();
  if (target.startsWith("#")) target = target.slice(1);
  if (!target.startsWith("/")) target = `/${target}`;
  return target;
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<RouteState>(() => parseLocation(window.location.hash));

  useEffect(() => {
    const sync = () => setRoute(parseLocation(window.location.hash));
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    window.addEventListener("toledot:navigate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("toledot:navigate", sync);
    };
  }, []);

  const navigate = useCallback((to: string, options?: NavigateOptions) => {
    const target = normalizeTarget(to);
    const hash = `#${target}`;
    if (options?.replace) {
      window.history.replaceState(null, "", hash);
      setRoute(parseLocation(hash));
    } else if (window.location.hash === hash) {
      setRoute(parseLocation(hash));
    } else {
      window.location.hash = hash;
    }
  }, []);

  const value = useMemo(() => ({ route, navigate }), [route, navigate]);

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter() {
  const value = useContext(RouterContext);
  if (!value) throw new Error("useRouter debe usarse dentro de RouterProvider");
  return value;
}

/** Construye una ruta con parámetros, omitiendo valores vacíos. */
export function buildPath(pathname: string, params: Record<string, string | number | undefined | null>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `${pathname}?${text}` : pathname;
}
