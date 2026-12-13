import manifest from "@/content/photos.json";
import { descriptions, selections } from "@/content/photography";

export type Photo = {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  exif?: string;
  alt?: string;
};

export type Album = {
  slug: string;
  title: string;
  year?: string;
  photos: Photo[];
};

export type AlbumPreview = Omit<Album, "photos"> & {
  photo: Photo;
  count: number;
};

const order = new Map(Object.keys(selections).map((slug, index) => [slug, index]));
const albums: Album[] = (manifest as { albums: Album[] }).albums
  .filter((album) => album.photos.length)
  .map((album) => ({
    ...album,
    photos: album.photos.map((photo) => ({
      ...photo,
      alt: descriptions[photo.src],
    })),
  }))
  .sort((a, b) => (order.get(a.slug) ?? order.size) - (order.get(b.slug) ?? order.size));

export function getAlbums(): Album[] {
  return albums;
}

export function getAlbum(slug: string): Album | undefined {
  return getAlbums().find((a) => a.slug === slug);
}

export function getPreviews(kind: "print" | "cover"): AlbumPreview[] {
  return getAlbums().map(({ slug, title, year, photos }) => {
    const pick = selections[slug]?.[kind];
    const photo = photos.find((p) => p.src === `/photos/${slug}/${pick}.webp`) ?? photos[0];
    return {
      slug,
      title: year && title.endsWith(` ${year}`) ? title.slice(0, -year.length - 1) : title,
      year,
      photo,
      count: photos.length,
    };
  });
}
