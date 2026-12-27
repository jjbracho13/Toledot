"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], summary, label, select, input, textarea, [data-cursor="hover"]';

/**
 * Halo elegante que sigue al cursor en equipos con ratón. Crece sobre enlaces,
 * botones, tarjetas y campos, y desaparece en pantallas táctiles o si el
 * usuario pidió reducir el movimiento. No bloquea clics ni cambia el cursor
 * nativo.
 */
export function ElegantCursor() {
  const haloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const halo = haloRef.current;
    if (!halo) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ease = reduceMotion ? 1 : 0.32;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;
    let running = false;
    let visible = false;

    const render = () => {
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;
      halo.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      if (Math.abs(targetX - currentX) > 0.15 || Math.abs(targetY - currentY) > 0.15) {
        frame = window.requestAnimationFrame(render);
      } else {
        running = false;
      }
    };

    const schedule = () => {
      if (running) return;
      running = true;
      frame = window.requestAnimationFrame(render);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        hide();
        return;
      }
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
        halo.classList.add("is-visible");
      }
      const target = event.target instanceof Element ? event.target : null;
      const interactive = target?.closest(INTERACTIVE_SELECTOR);
      halo.classList.toggle("is-hover", Boolean(interactive));
      schedule();
    };

    const hide = () => {
      visible = false;
      halo.classList.remove("is-visible", "is-hover", "is-pressed");
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") halo.classList.add("is-pressed");
    };
    const onPointerUp = () => halo.classList.remove("is-pressed");
    const onLeave = () => hide();

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return <div ref={haloRef} className="cursor-halo" aria-hidden="true" />;
}
