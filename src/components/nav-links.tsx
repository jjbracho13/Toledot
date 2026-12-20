"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLink = { href: string; label: string };

/** Enlaces de la barra superior con `aria-current` en la sección activa. */
export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <nav className="ml-2 hidden items-center gap-0.5 xl:flex" aria-label="Navegación principal">
      {links.map((link) => {
        const active =
          pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`${
              link.href === "/colecciones" || link.href === "/estadisticas"
                ? "hidden 2xl:inline-flex"
                : "inline-flex"
            } rounded-lg px-2 py-2 text-[13px] font-medium transition hover:bg-surface-2 hover:text-fg ${
              active ? "bg-surface-2 text-fg" : "text-muted"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
