"use client";

import { createContext, useContext, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { catchError } from "next/error";

const SmoothScroll = dynamic(() => import("./SmoothScroll"), { ssr: false });
const Cursor = dynamic(() => import("./Cursor"), { ssr: false });
const EffectBoundary = catchError(() => null);

const MotionModeContext = createContext<{ full: boolean; toggle: () => void }>({
  full: false,
  toggle: () => {},
});

export function useMotionMode() {
  return useContext(MotionModeContext);
}

/** Site-wide FX switch. Calm by default; "full" unlocks the showpiece motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [full, setFull] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      setFull(localStorage.getItem("motion-fx") === "1");
    } catch {
      // Persistence may be disabled; keep the in-memory default.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("motion-fx", full ? "1" : "0");
    } catch {
      // The FX switch still works when storage is unavailable.
    }
  }, [full, loaded]);

  const toggle = () => setFull((f) => !f);

  return (
    <MotionModeContext.Provider value={{ full, toggle }}>
      {children}
    </MotionModeContext.Provider>
  );
}

export function MotionEffects() {
  const { full } = useMotionMode();
  return full && (
    <>
      <EffectBoundary><SmoothScroll /></EffectBoundary>
      <EffectBoundary><Cursor /></EffectBoundary>
    </>
  );
}

export function FxToggle() {
  const { full, toggle } = useMotionMode();
  return (
    <button
      onClick={toggle}
      aria-pressed={full}
      title="Toggle motion effects"
      className="fx-toggle"
    >
      Extra effects <span aria-hidden="true" />
    </button>
  );
}
