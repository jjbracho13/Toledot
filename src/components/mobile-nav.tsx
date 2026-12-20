"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, UserRound, LogOut } from "lucide-react";
import { logoutAction } from "@/lib/actions";
import { useFocusTrap } from "./use-focus-trap";

type NavLink = { href: string; label: string };

export function MobileNav({
  user,
  links,
}: {
  user: { name: string } | null;
  links: NavLink[];
}) {
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useFocusTrap(open, drawerRef, () => setOpen(false));

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="xl:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menú"
        aria-expanded={open}
        aria-controls="menu-movil"
        className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
      >
        <Menu className="size-5" />
      </button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menú de navegación">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <div
            ref={drawerRef}
            id="menu-movil"
            className="absolute inset-y-0 right-0 w-80 max-w-[85vw] overflow-y-auto border-l border-line bg-bg p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-lg font-semibold">Menú</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar menú"
                className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-5" />
              </button>
            </div>

            <nav className="mt-6 flex flex-col gap-1">
              {links.map((link) => {
                const active =
                  pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-xl px-3 py-3 text-base font-medium transition hover:bg-surface-2 ${
                      active ? "bg-surface-2 text-accent" : "text-fg"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/mi-espacio"
                aria-current={pathname.startsWith("/mi-espacio") ? "page" : undefined}
                className={`rounded-xl px-3 py-3 text-base font-medium transition hover:bg-surface-2 ${
                  pathname.startsWith("/mi-espacio") ? "bg-surface-2 text-accent" : "text-fg"
                }`}
              >
                Mi espacio
              </Link>
            </nav>

            <div className="mt-6 border-t border-line pt-5">
              {user ? (
                <div className="space-y-3">
                  <p className="flex items-center gap-2 text-sm text-muted">
                    <UserRound className="size-4 text-accent" />
                    {user.name}
                  </p>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted hover:text-brick"
                    >
                      <LogOut className="size-4" />
                      Cerrar sesión
                    </button>
                  </form>
                </div>
              ) : (
                <Link
                  href="/entrar"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white"
                >
                  <UserRound className="size-4" />
                  Entrar o crear cuenta
                </Link>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
