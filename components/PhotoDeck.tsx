"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { AlbumPreview } from "@/lib/photos";
import { Arrow, Curl } from "./Marks";
import { useHeroMotion } from "./motion/HeroMotion";
import { photoArrowStep } from "./photoKeys";
import useSwipe from "./useSwipe";
import styles from "./PhotoDeck.module.css";

export default function PhotoDeck({ prints }: { prints: AlbumPreview[] }) {
  const { active } = useHeroMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>();
  const count = prints.length;
  useEffect(() => {
    if (!active) setDirection(undefined);
  }, [active]);

  function step(delta: 1 | -1) {
    if (active) setDirection(delta);
    setIndex((i) => (i + count + delta) % count);
  }
  const swipe = useSwipe(step, true);
  if (!count) return null;

  const current = prints[index];
  const visible = Array.from({ length: Math.min(count, 3) }, (_, i) => prints[(i + index) % count]);

  return (
    <div
      className={styles.deck}
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured albums"
      onKeyDown={(event) => {
        const delta = photoArrowStep(event.nativeEvent);
        if (count < 2 || !delta) return;
        event.preventDefault();
        step(delta);
      }}
    >
      <Link
        className={styles.stack}
        data-flip={direction}
        data-cursor={count > 1 ? "drag" : "photo"}
        onAnimationEnd={() => setDirection(undefined)}
        onPointerDownCapture={() => setDirection(undefined)}
        href={`/photos/${current.slug}?from=home`}
        aria-label={`Open ${current.title}${current.year ? `, ${current.year}` : ""} album`}
        draggable={false}
        {...(count > 1 ? swipe : {})}
      >
        {visible.map(({ slug, title, year, photo }, depth) => (
          <span className={styles.print} key={slug} data-depth={depth} aria-hidden={depth !== 0}>
            <span className={styles.image}>
              <Image
                src={photo.src}
                alt={photo.alt || `Photograph from ${title}`}
                draggable={false}
                fill
                sizes="(min-width: 1480px) 540px, (min-width: 720px) 38vw, 80vw"
                placeholder="blur"
                blurDataURL={photo.blurDataURL}
                loading={depth === 0 ? "eager" : "lazy"}
                fetchPriority={depth === 0 ? "high" : "low"}
                className="object-cover"
              />
            </span>
            <span className={styles.caption}>
              {depth === 0 && <span>{title}{year && `, ${year}`}</span>}
              <Arrow direction="out" size={23} />
            </span>
          </span>
        ))}
      </Link>

      {count > 1 && (
        <div className={styles.controls} data-quiet>
          <button type="button" className="circle" aria-label="Previous album" onClick={() => step(-1)}>
            <Arrow direction="left" />
          </button>
          <span className={styles.position} aria-live="polite" aria-atomic="true">
            <span className="sr-only">{current.title}, album </span>
            {String(index + 1).padStart(2, "0")}
            <span aria-hidden="true"> / </span>
            <span className="sr-only"> of </span>
            {String(count).padStart(2, "0")}
          </span>
          <button type="button" className="circle" aria-label="Next album" onClick={() => step(1)}>
            <Arrow />
          </button>
          <span className={styles.hint} aria-hidden="true">
            <span>Drag to flip</span>
            <Curl />
          </span>
        </div>
      )}
    </div>
  );
}
