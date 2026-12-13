import type { Metadata } from "next";
import { DM_Sans, Caveat, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import { GITHUB_PROFILE, EMAIL } from "@/content/projects";
import { MotionProvider, MotionEffects, FxToggle } from "@/components/motion/MotionMode";
import Navigation from "@/components/Navigation";
import { Arrow } from "@/components/Marks";
import "./globals.css";

const SITE_URL = "https://edmundlim.systems";

const sans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  axes: ["opsz"],
});
const handwriting = Caveat({
  variable: "--font-handwriting",
  subsets: ["latin"],
  weight: ["500", "600"],
});
const mono = IBM_Plex_Mono({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Edmund Lim · Photographer & developer",
    template: "%s · Edmund Lim",
  },
  description:
    "Photos and small tools by Edmund Lim, a student and media club photographer in Singapore.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Edmund Lim",
    description: "Photography and small tools by a student in Singapore.",
    url: SITE_URL,
    siteName: "Edmund Lim",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Edmund Lim",
    description: "Photography and small tools by a student in Singapore.",
    creator: "@edmundlimboen",
    site: "@edmundlimboen",
  },
};

// Person + ProfilePage structured data. Also satisfies the audit's "contact schema markup"
// finding via the ContactPoint email. sameAs links the canonical off-site identities.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "Edmund Lim",
      url: SITE_URL,
      jobTitle: "Photographer & Developer",
      description:
        "Student and media club photographer in Singapore who builds small tools.",
      knowsAbout: ["Event photography", "Web development", "Software engineering"],
      email: `mailto:${EMAIL}`,
      sameAs: [GITHUB_PROFILE, "https://x.com/edmundlimboen"],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "personal",
        email: EMAIL,
      },
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profilepage`,
      url: SITE_URL,
      name: "Edmund Lim · Photographer & developer",
      mainEntity: { "@id": `${SITE_URL}/#person` },
    },
  ],
};

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <span>© {new Date().getFullYear()} Edmund Lim</span>
        <nav aria-label="Footer">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/accessibility">Accessibility</Link>
        </nav>
        <FxToggle />
        <a href="#top" className="back-top">Back to top <Arrow direction="up" size={17} /></a>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${handwriting.variable} ${mono.variable} antialiased`}
      data-scroll-behavior="smooth"
    >
      <body id="top">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <MotionProvider>
          <MotionEffects />
          <Navigation />
          <main id="main">{children}</main>
          <Footer />
        </MotionProvider>
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
