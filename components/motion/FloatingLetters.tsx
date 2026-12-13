"use client";

import { useEffect, useRef } from "react";
import { useHeroMotion } from "./HeroMotion";
import { useMotionMode } from "./MotionMode";

export default function FloatingLetters({ text, className = "" }: { text: string; className?: string }) {
  const { active } = useHeroMotion();
  const { full } = useMotionMode();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !active || !window.matchMedia("(pointer: fine)").matches) return;
    const letters = Array.from(root.children, el => ({
      el: el as HTMLElement, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
    }));
    let frame = 0;
    let last = 0;

    function tick(time: number) {
      const dt = Math.min((time - last) / 1000, 1 / 30);
      last = time;
      const drag = Math.exp(-10 * dt);
      let moving = full;
      letters.forEach((letter, i) => {
        const tx = letter.tx + (full ? Math.sin(time * 0.0011 + i * 1.7) * 2.5 : 0);
        const ty = letter.ty + (full ? Math.cos(time * 0.0009 + i * 2.3) * 3.5 : 0);
        letter.vx = (letter.vx + (tx - letter.x) * 220 * dt) * drag;
        letter.vy = (letter.vy + (ty - letter.y) * 220 * dt) * drag;
        letter.x += letter.vx * dt;
        letter.y += letter.vy * dt;
        moving ||= Math.abs(tx - letter.x) + Math.abs(ty - letter.y) > 0.05 ||
          Math.abs(letter.vx) + Math.abs(letter.vy) > 0.3;
        letter.el.style.transform = `translate3d(${letter.x.toFixed(2)}px, ${letter.y.toFixed(2)}px, 0)`;
      });
      frame = moving ? requestAnimationFrame(tick) : 0;
    }

    function wake() {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    function reset() {
      for (const letter of letters) letter.tx = letter.ty = 0;
      wake();
    }

    const move = (event: PointerEvent) => {
      const bounds = root.getBoundingClientRect();
      const radius = bounds.height * 1.15;
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (x < -radius || x > bounds.width + radius || y < -radius || y > bounds.height + radius) {
        if (letters.some(l => l.tx || l.ty)) reset();
        return;
      }
      for (const letter of letters) {
        const dx = letter.el.offsetLeft + letter.el.offsetWidth / 2 - x;
        const dy = bounds.height / 2 - y;
        const d = Math.hypot(dx, dy);
        const offset = (full ? 0.23 : 0.095) * Math.max(0, radius - d) / Math.max(8, d);
        letter.tx = dx * offset;
        letter.ty = dy * offset;
      }
      wake();
    };

    if (full) wake();
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      cancelAnimationFrame(frame);
      for (const { el } of letters) el.style.transform = "";
    };
  }, [active, full]);

  return (
    <span ref={ref} className={`relative inline-block ${className}`} aria-hidden="true">
      {text.split("").map((ch, i) => (
        <span key={i} className="inline-block">{ch === " " ? " " : ch}</span>
      ))}
    </span>
  );
}
