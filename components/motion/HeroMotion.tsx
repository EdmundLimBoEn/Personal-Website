"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { LazyHeroScene } from "./LazyScene";
import { animateParticles } from "./particles";
import { useMotionOK } from "./useMotionOK";

const HeroContext = createContext({
  active: false,
  allowed: false,
  paused: false,
  toggle: () => {},
});

export function useHeroMotion() {
  return useContext(HeroContext);
}

export function HeroMotion({ className, children }: { className: string; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const allowed = useMotionOK();
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const active = allowed && !paused && visible;

  useEffect(() => {
    try {
      setPaused(localStorage.getItem("hero-paused") === "1");
    } catch {
      // The pause button also works without storage.
    }
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    if (root.current) observer.observe(root.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (active && root.current && canvas.current) {
      return animateParticles(root.current, canvas.current);
    }
  }, [active]);

  function toggle() {
    setPaused(!paused);
    try {
      localStorage.setItem("hero-paused", paused ? "0" : "1");
    } catch {
      // Keep the in-memory preference.
    }
  }

  return (
    <HeroContext.Provider value={{ active, allowed, paused, toggle }}>
      <section ref={root} className={className} aria-labelledby="name" data-playing={active}>
        {active && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <canvas ref={canvas} className="absolute inset-0 size-full" />
            <LazyHeroScene />
          </div>
        )}
        {children}
      </section>
    </HeroContext.Provider>
  );
}

export function HeroPause() {
  const { allowed, paused, toggle } = useHeroMotion();
  if (!allowed) return null;
  const label = paused ? "Play homepage animation" : "Pause homepage animation";
  return (
    <button type="button" onClick={toggle} title={label} aria-label={label}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
        {paused ? <path d="M10 7.4v9.2l7-4.6z" /> : <path d="M9 8h2v8H9zm4 0h2v8h-2z" />}
      </svg>
    </button>
  );
}
