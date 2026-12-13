"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { EMAIL } from "@/content/projects";
import { Arrow, Monogram } from "./Marks";

const links = [
  { title: "Home", href: "/" },
  { title: "Photos", href: "/photos" },
  { title: "Projects", href: "/#projects" },
  { title: "About", href: "/#about" },
];

export default function Navigation() {
  const pathname = usePathname();
  const [section, setSection] = useState("/");
  const active = pathname === "/" ? section : pathname.startsWith("/photos") ? "/photos" : null;

  useEffect(() => {
    if (pathname !== "/") return;
    const projects = document.getElementById("projects");
    const about = document.getElementById("about");
    const update = () => {
      const threshold = innerHeight * 0.36;
      if (about && (about.getBoundingClientRect().top <= threshold ||
        window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2)) {
        setSection("/#about");
      } else if (projects && projects.getBoundingClientRect().top <= threshold) {
        setSection("/#projects");
      } else {
        setSection("/");
      }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  return (
    <header className="site-header">
      <a href="#main" className="skip-link">Skip to content</a>
      <nav className="wrap site-nav" aria-label="Main">
        <Link className="brand" href="/" aria-label="Edmund Lim home">
          <Monogram />
        </Link>
        <div className="nav-links">
          {links.map(({ title, href }) => (
            <Link key={href} href={href} aria-current={active === href ? "location" : undefined}>
              {title}
            </Link>
          ))}
        </div>
        <a className="contact button" href={`mailto:${EMAIL}`} aria-label="Get in touch">
          <span>Get in touch</span>
          <Arrow direction="out" size={19} />
          <svg className="mail" width="18" height="18" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
            <rect x="1.5" y="4" width="19" height="14" rx="2" />
            <path d="m2 5 9 7 9-7" />
          </svg>
        </a>
      </nav>
    </header>
  );
}
