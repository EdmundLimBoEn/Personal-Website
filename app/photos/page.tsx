import type { Metadata } from "next";
import AlbumCard from "@/components/AlbumCard";
import Archive from "@/components/Archive";
import { getAlbums, getPreviews } from "@/lib/photos";
import styles from "./photos.module.css";

export const metadata: Metadata = {
  title: "Photos",
  description: "Photo albums by Edmund Lim, a student and media club photographer in Singapore.",
  alternates: { canonical: "/photos" },
  openGraph: {
    title: "Photography · Edmund Lim",
    description: "Browse photographs by Edmund Lim, a student in Singapore.",
    url: "/photos",
    siteName: "Edmund Lim",
  },
};

export default function PhotosPage() {
  const albums = getPreviews("cover");
  const photos = getAlbums().flatMap(({ title, photos }) =>
    photos.map((photo) => ({ ...photo, album: title }))
  );
  return (
    <div className={`wrap ${styles.page}`}>
      <h1 className="page-title">Photography<span className="text-accent">.</span></h1>
      {albums.length ? (
        <Archive count={albums.length} photos={photos}>
          <div className={styles.albums}>
            {albums.map((album) => <AlbumCard album={album} key={album.slug} />)}
          </div>
        </Archive>
      ) : (
        <p className="mt-10 text-xl text-dim">No albums yet.</p>
      )}
    </div>
  );
}
