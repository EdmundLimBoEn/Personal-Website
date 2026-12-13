"use client";

import { useState } from "react";
import type { Photo } from "@/lib/photos";
import Gallery from "./Gallery";
import styles from "@/app/photos/photos.module.css";

export default function Archive({ count, photos, children }: {
  count: number;
  photos: (Photo & { album: string })[];
  children: React.ReactNode;
}) {
  const [all, setAll] = useState(false);
  return (
    <>
      <div className={styles.switcher} role="group" aria-label="Browse photos">
        <button type="button" aria-pressed={!all} onClick={() => setAll(false)}>
          Albums <span>{count}</span>
        </button>
        <button type="button" aria-pressed={all} onClick={() => setAll(true)}>
          All photos <span>{photos.length}</span>
        </button>
      </div>
      {all ? <Gallery photos={photos} albumTitle="All photos" /> : children}
    </>
  );
}
