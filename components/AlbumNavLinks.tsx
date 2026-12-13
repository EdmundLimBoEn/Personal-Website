"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Arrow } from "./Marks";

function HomeLink() {
  const fromHome = useSearchParams().get("from") === "home";
  return fromHome && (
    <Link href="/" className="text-link">
      <Arrow direction="left" size={18} /> Home
    </Link>
  );
}

export default function AlbumNavLinks() {
  return (
    <nav className="flex items-center gap-6" aria-label="Photo navigation">
      <Suspense><HomeLink /></Suspense>
      <Link href="/photos" className="text-link">
        <svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
          <path d="M1 1H6V6H1ZM10 1H15V6H10ZM1 10H6V15H1ZM10 10H15V15H10Z" />
        </svg>
        All albums
      </Link>
    </nav>
  );
}
