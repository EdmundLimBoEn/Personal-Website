import Image from "next/image";
import Link from "next/link";
import { Arrow } from "./Marks";
import type { AlbumPreview } from "@/lib/photos";
import styles from "./AlbumCard.module.css";

export default function AlbumCard({ album, fromHome = false }: {
  album: AlbumPreview;
  fromHome?: boolean;
}) {
  const { photo, title, slug, count, year } = album;
  return (
    <Link
      href={`/photos/${slug}${fromHome ? "?from=home" : ""}`}
      data-cursor="photo"
      className={styles.card}
    >
      <span className={styles.cover}>
        <Image
          src={photo.src}
          alt={photo.alt ?? ""}
          fill
          placeholder="blur"
          blurDataURL={photo.blurDataURL}
          sizes={fromHome
            ? "(min-width: 1480px) 412px, (min-width: 720px) 30vw, (min-width: 540px) 45vw, 90vw"
            : "(min-width: 1480px) 625px, (min-width: 680px) 45vw, 90vw"}
        />
      </span>
      <div className={styles.label}>
        {fromHome ? <h3>{title}</h3> : <h2>{title}</h2>}
        <Arrow direction="out" size={22} />
      </div>
      <span className="meta">
        {year && <>{year}<span>·</span></>}
        {count} {count === 1 ? "photo" : "photos"}
      </span>
    </Link>
  );
}
