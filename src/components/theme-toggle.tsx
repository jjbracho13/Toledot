"use client";

import { useEffect, useState } from "react";
import { Moon, Scroll, Sun } from "lucide-react";

type Theme = "light" | "sepia" | "dark";

const ORDER: Theme[] = ["light", "sepia", "dark"];
const LABELS: Record<Theme, { label: string; next: string }> = {
  light: { label: "Tema claro", next: "Cambiar a tema pergamino" },
  sepia: { label: "Tema pergamino", next: "Cambiar a tema oscuro" },
  dark: { label: "Tema oscuro", next: "Cambiar a tema claro" },
};

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem("toledot-theme");
    if (stored === "dark" || stored === "sepia" || stored === "light") return stored;
  } catch {
    /* almacenamiento no disponible */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("sepia", theme === "sepia");
  root.dataset.theme = theme;
  try {
    localStorage.setItem("toledot-theme", theme);
  } catch {
    /* almacenamiento no disponible */
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const root = document.documentElement;
    const current: Theme = root.classList.contains("dark")
      ? "dark"
      : root.classList.contains("sepia")
        ? "sepia"
        : "light";
    setTheme(current);
  }, []);

  function cycle() {
    const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
    setTheme(next);
    applyTheme(next);
  }

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={mounted ? `${LABELS[theme].label}. ${LABELS[theme].next}` : "Cambiar tema de color"}
      title={mounted ? LABELS[theme].label : "Tema"}
      className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
    >
      {mounted && theme === "dark" ? (
        <Moon className="size-4" />
      ) : mounted && theme === "sepia" ? (
        <Scroll className="size-4" />
      ) : (
        <Sun className="size-4" />
      )}
    </button>
  );
}
