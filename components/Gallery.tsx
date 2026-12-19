"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { lockSmoothScroll } from "@/components/motion/scrollLock";
import type { Photo } from "@/lib/photos";
import useSwipe from "./useSwipe";
import { Arrow } from "./Marks";
import styles from "./Gallery.module.css";

export default function Gallery({
  photos,
  albumTitle,
}: {
  photos: (Photo & { album?: string })[];
  albumTitle: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const isOpen = open !== null;
  const single = photos.length === 1;
  const sizes = single ? "90vw" : "(min-width: 1024px) 46vw, (min-width: 640px) 60vw, 90vw";

  const step = useCallback(
    (dir: 1 | -1) => {
      setOpen((cur) =>
        cur === null ? cur : (cur + dir + photos.length) % photos.length
      );
    },
    [photos.length]
  );
  const swipe = useSwipe(step);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current!;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    const unlockSmoothScroll = lockSmoothScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      dialog.close();
      document.body.style.overflow = previousOverflow;
      unlockSmoothScroll();
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [isOpen, step]);

  return (
    <>
      <div className={styles.grid}>
        {photos.map((photo, i) => (
          <button
            key={photo.src}
            onClick={() => setOpen(i)}
            data-cursor="photo"
            style={{ "--ratio": photo.width / photo.height } as React.CSSProperties}
            aria-label={`Open photo ${i + 1} of ${photos.length}${photo.alt ? ". " + photo.alt : ""}`}
          >
            <Image
              src={photo.src}
              alt={photo.alt ?? `Photograph ${i + 1} from ${albumTitle}`}
              width={photo.width}
              height={photo.height}
              placeholder="blur"
              blurDataURL={photo.blurDataURL}
              sizes={i === 0 ? sizes : `auto, ${sizes}`}
              loading={i === 0 ? "eager" : "lazy"}
            />
          </button>
        ))}
      </div>

      {open !== null && (
        <dialog
          ref={dialogRef}
          onCancel={() => setOpen(null)}
          className={`lightbox-enter ${styles.viewer}`}
          aria-label={`${albumTitle} · photo viewer`}
        >
          <div className={styles.top}>
            <span aria-live="polite" aria-atomic="true">
              {photos[open].album ?? albumTitle}
              <span className={styles.number}>
                {String(open + 1).padStart(2, "0")}/{String(photos.length).padStart(2, "0")}
              </span>
            </span>
            <button onClick={() => setOpen(null)} aria-label="Close photo" title="Close (Esc)">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M5 5L19 19M19 5L5 19" />
              </svg>
            </button>
          </div>

          <div className={styles.frame} {...swipe}>
            <Image
              key={photos[open].src}
              src={photos[open].src}
              alt={photos[open].alt ?? `Photograph ${open + 1} from ${albumTitle}`}
              fill
              draggable={false}
              placeholder="blur"
              blurDataURL={photos[open].blurDataURL}
              sizes="100vw"
              loading="eager"
              className="object-contain"
            />
          </div>

          <div className={styles.bottom}>
            {!single && (
              <button aria-label="Previous photo" onClick={() => step(-1)}>
                <Arrow direction="left" size={24} />
              </button>
            )}
            <span>{photos[open].exif}</span>
            {!single && (
              <button aria-label="Next photo" onClick={() => step(1)}>
                <Arrow size={24} />
              </button>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
