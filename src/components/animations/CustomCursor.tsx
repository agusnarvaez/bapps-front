"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const HOVER_SELECTOR =
  "a, button, [role='button'], input, textarea, select, [data-cursor-hover]";

// The pointer itself is a native CSS cursor (.custom-cursor in globals.css):
// the OS moves it, so it never freezes when the page is busy. JS only draws
// the decorative ring that trails behind.
export default function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || reduced || !window.matchMedia?.("(pointer: fine)").matches) return;

    const root = document.documentElement;
    const target = { x: 0, y: 0 };
    const trail = { x: 0, y: 0 };
    let scale = 1;
    let hovering = false;
    let visible = false;
    let raf = 0;
    let last = 0;

    const animate = (now: number) => {
      // Time-based easing: same feel at 60, 120 or 240 Hz, and it catches up
      // after a dropped frame (0.85 per 60 Hz frame).
      const k = 1 - Math.pow(0.85, (last ? now - last : 16.7) / 16.7);
      last = now;
      const targetScale = hovering ? 1.55 : 1;
      trail.x += (target.x - trail.x) * k;
      trail.y += (target.y - trail.y) * k;
      scale += (targetScale - scale) * k;
      ring.style.transform = `translate3d(${trail.x}px, ${trail.y}px, 0) scale(${scale})`;

      const settled =
        Math.abs(target.x - trail.x) < 0.1 &&
        Math.abs(target.y - trail.y) < 0.1 &&
        Math.abs(targetScale - scale) < 0.005;
      raf = settled ? 0 : requestAnimationFrame(animate);
    };
    const start = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(animate);
    };

    const onMouseMove = (e: MouseEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!visible) {
        visible = true;
        trail.x = target.x;
        trail.y = target.y;
        ring.style.opacity = "0.5";
      }
      start();
    };
    const onMouseOver = (e: MouseEvent) => {
      const next = !!(e.target as Element).closest(HOVER_SELECTOR);
      if (next === hovering) return;
      hovering = next;
      ring.style.borderColor = hovering
        ? "var(--bapps-yellow)"
        : "var(--bapps-purple)";
      start();
    };
    const onMouseLeave = () => {
      visible = false;
      ring.style.opacity = "0";
    };

    root.classList.add("custom-cursor");
    document.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseover", onMouseOver, { passive: true });
    root.addEventListener("mouseleave", onMouseLeave);

    return () => {
      root.classList.remove("custom-cursor");
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseover", onMouseOver);
      root.removeEventListener("mouseleave", onMouseLeave);
      cancelAnimationFrame(raf);
      ring.style.opacity = "0";
    };
  }, [reduced]);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed -top-[18px] -left-[18px] z-[9998] h-9 w-9 rounded-full border border-bapps-purple opacity-0 transition-[opacity,border-color] duration-300 will-change-transform"
    />
  );
}
