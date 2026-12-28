import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";

type LinkHref =
  | string
  | {
      pathname?: string;
      query?: Record<string, string | number | undefined | null>;
      hash?: string;
    };

function toHref(href: LinkHref): string {
  if (typeof href === "string") {
    if (href.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(href)) return href;
    return `#${href.startsWith("/") ? href : `/${href}`}`;
  }
  const pathname = href.pathname ?? "/";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(href.query ?? {})) {
    if (value !== undefined && value !== null) params.set(key, String(value));
  }
  const query = params.toString();
  return `#${pathname}${query ? `?${query}` : ""}${href.hash ? `#${href.hash}` : ""}`;
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: LinkHref;
  children?: ReactNode;
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
};

/** Enlace interno offline: traduce las rutas de Next (`/persona/x`) a hash (`#/persona/x`). */
const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, children, prefetch: _prefetch, replace: _replace, scroll: _scroll, ...rest },
  ref,
) {
  return (
    <a ref={ref} href={toHref(href)} {...rest}>
      {children}
    </a>
  );
});

export default Link;
