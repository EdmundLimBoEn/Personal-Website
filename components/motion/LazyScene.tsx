"use client";

import { useMotionOK } from "./useMotionOK";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useMotionMode } from "./MotionMode";

// Next 16: ssr:false dynamic imports must live in a client component.
const HeroScene = dynamic(() => import("../scenes/HeroScene"), { ssr: false });
const PhotoPile = dynamic(() => import("../scenes/PhotoPile"), { ssr: false });

export type PrintPhoto = {
  src: string;
  width: number;
  height: number;
  album: string;
  title: string;
};

let webGL: boolean | undefined;

function useSceneEnabled() {
  const ok = useMotionOK();
  const { full } = useMotionMode();
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    if (!ok || !full) return;
    if (webGL === undefined) {
      const gl = document.createElement("canvas").getContext("webgl2");
      webGL = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    }
    setSupported(webGL);
  }, [ok, full]);
  return ok && full && supported;
}

/** The optional WebGL layer unmounts once scrolled past. */
export function LazyHeroScene() {
  const enabled = useSceneEnabled();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      rootMargin: "20% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 z-[5]" aria-hidden="true">
      {enabled && visible && <HeroScene full />}
    </div>
  );
}

/** Physics photo-pile section; full-FX mode only, loads when scrolled near. */
export function LazyPhotoPile({ prints }: { prints: PrintPhoto[] }) {
  const enabled = useSceneEnabled();
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "150% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (prints.length === 0) return null;
  return <div ref={ref}>{enabled && near && <PhotoPile prints={prints} />}</div>;
}
