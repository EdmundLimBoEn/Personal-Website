import Link from "next/link";
import { Arrow } from "@/components/Marks";

export default function NotFound() {
  return (
    <div className="wrap reading">
      <p className="meta mb-5">404</p>
      <h1 className="page-title">Page not found<span className="text-accent">.</span></h1>
      <div className="mt-10 flex flex-wrap gap-6">
        <Link href="/" className="button primary"><Arrow direction="left" /> Home</Link>
        <Link href="/photos" className="text-link">All albums <Arrow /></Link>
      </div>
    </div>
  );
}
