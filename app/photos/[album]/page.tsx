import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Gallery from "@/components/Gallery";
import AlbumNavLinks from "@/components/AlbumNavLinks";
import { Arrow } from "@/components/Marks";
import { getAlbum, getAlbums, getPreviews } from "@/lib/photos";
import styles from "../photos.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAlbums().map((a) => ({ album: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ album: string }>;
}): Promise<Metadata> {
  const { album: slug } = await params;
  const cover = getPreviews("cover").find((item) => item.slug === slug);
  if (!cover) return {};
  const { count, year, photo } = cover;
  const title = year ? `${cover.title} · ${year}` : cover.title;
  const url = `/photos/${slug}`;
  const description = `${count} ${count === 1 ? "photograph" : "photographs"} from ${cover.title} by Edmund Lim.`;
  const share = {
    title: `${title} · Edmund Lim`,
    description,
    images: [{ url: photo.src, width: photo.width, height: photo.height, alt: photo.alt ?? title }],
  };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...share, url, siteName: "Edmund Lim", type: "website" },
    twitter: { ...share, card: "summary_large_image", creator: "@edmundlimboen" },
  };
}

export default async function AlbumPage({
  params,
}: {
  params: Promise<{ album: string }>;
}) {
  const { album: slug } = await params;
  const album = getAlbum(slug);
  if (!album) notFound();
  const previews = getPreviews("cover");
  const index = previews.findIndex((item) => item.slug === slug);
  const { title, count, year } = previews[index];
  const next = previews[(index + 1) % previews.length];

  return (
    <div className={`wrap ${styles.page} ${styles.album}`}>
      <AlbumNavLinks />
      <h1 className="page-title">{title}</h1>
      <p className="meta">
        {year && <>{year}<span>·</span></>}
        {count} {count === 1 ? "photo" : "photos"}
      </p>
      <Gallery photos={album.photos} albumTitle={album.title} />
      {previews.length > 1 && (
        <Link className={styles.next} href={`/photos/${next.slug}`}>
          <span>Next album</span>
          <span>{next.title} <Arrow size={32} /></span>
        </Link>
      )}
    </div>
  );
}
