import Image from "next/image";
import Link from "next/link";
import { PROJECTS, GITHUB_PROFILE, EMAIL } from "@/content/projects";
import { aboutPhoto } from "@/content/photography";
import { getAlbums, getPreviews } from "@/lib/photos";
import { Arrow, CameraSketch, ProjectSketch } from "@/components/Marks";
import LocalTime from "@/components/LocalTime";
import PhotoDeck from "@/components/PhotoDeck";
import AlbumCard from "@/components/AlbumCard";
import { LazyPhotoPile } from "@/components/motion/LazyScene";
import { HeroMotion, HeroPause } from "@/components/motion/HeroMotion";
import FloatingLetters from "@/components/motion/FloatingLetters";
import Magnetic from "@/components/motion/Magnetic";
import styles from "./page.module.css";

function Hero() {
  const prints = getPreviews("print");
  return (
    <HeroMotion className={styles.hero}>
      <div className={`wrap ${styles.intro}`}>
        <div>
          <div className={styles.location} data-quiet>
            <LocalTime />
            <HeroPause />
          </div>
          <h1 id="name" aria-label="Edmund Lim" className={styles.name}>
            <FloatingLetters text="Edmund" />
            <br />
            <FloatingLetters text="Lim" /><span className="text-accent" aria-hidden="true">.</span>
            <CameraSketch />
          </h1>
          <p className={styles.lede} data-quiet>
            I’m a student photographer and developer. I shoot school events and build small tools.
          </p>
          <div className={styles.links} data-quiet>
            {prints.length > 0 && (
              <Magnetic strength={0.12}>
                <Link className="button primary" href="/photos">
                  View photos <Arrow />
                </Link>
              </Magnetic>
            )}
            <a className="text-link" href="#projects">
              Projects <Arrow direction="down" size={19} />
            </a>
          </div>
        </div>
        <PhotoDeck prints={prints} />
      </div>
    </HeroMotion>
  );
}

function Photography() {
  const albums = getPreviews("cover");
  if (!albums.length) return null;
  const prints = getAlbums().flatMap(({ slug, title, photos }) =>
    photos.slice(0, 4).map(({ src, width, height }) => ({
      src, width, height, album: slug, title,
    }))
  );
  return (
    <>
      <section className={`wrap ${styles.section}`} aria-labelledby="photography">
        <div className="section-head">
          <h2 id="photography" className="section-title">Photography</h2>
          <Link href="/photos" className="text-link">All albums <Arrow direction="out" /></Link>
        </div>
        <div className={styles.albums}>
          {albums.slice(0, 3).map((album) => <AlbumCard key={album.slug} album={album} fromHome />)}
        </div>
      </section>
      <LazyPhotoPile prints={prints.slice(0, 14)} />
    </>
  );
}

function Projects() {
  return (
    <section id="projects" className={`wrap ${styles.section}`}>
      <div className="section-head">
        <h2 className="section-title">Projects</h2>
        <a href={GITHUB_PROFILE} className="text-link" target="_blank" rel="noopener noreferrer">
          GitHub <Arrow direction="out" />
        </a>
      </div>
      <ul className={styles.projects}>
        {PROJECTS.map(({ slug, year, name, stack, tagline, live, github }) => (
          <li key={slug}>
            <div className={styles.projectTitle}>
              <ProjectSketch slug={slug} />
              <div>
                <h3>{name}</h3>
                <p className="meta">{year} · {stack.join(", ")}</p>
              </div>
            </div>
            <p>{tagline}</p>
            <div className={styles.projectLinks}>
              {live && (
                <a className="text-link" href={live} aria-label={`Live site for ${name}`} target="_blank" rel="noopener noreferrer">
                  Live <Arrow direction="out" size={17} />
                </a>
              )}
              {github && (
                <a className="text-link" href={github} aria-label={`Code for ${name} on GitHub`} target="_blank" rel="noopener noreferrer">
                  Code <Arrow direction="out" size={17} />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function About() {
  const photo = getAlbums().flatMap((album) => album.photos)
    .find((photo) => photo.src === aboutPhoto);
  return (
    <section id="about" className={`wrap ${styles.section} ${styles.about}`}>
      <div>
        <h2 className="section-title">About me</h2>
        <p>
          I’m in the media club at the School of Science and Technology, Singapore.
          On match days, you’ll usually find me on the touchline with a Canon.
        </p>
        <p>
          I started building tools for things I do every day, like checking
          my class timetable and changing slides during a presentation.
          At home, I tinker with my Linux server.
        </p>
        <div className={styles.links}>
          <a href={`mailto:${EMAIL}`} className="text-link">{EMAIL} <Arrow direction="out" /></a>
          <a href={GITHUB_PROFILE} className="text-link">GitHub <Arrow direction="out" /></a>
        </div>
      </div>
      {photo && (
        <Image
          alt={photo.alt || "Singapore at dawn"}
          src={photo.src}
          width={photo.width}
          height={photo.height}
          placeholder="blur"
          blurDataURL={photo.blurDataURL}
          sizes="(min-width: 720px) 30vw, 80vw"
        />
      )}
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Photography />
      <Projects />
      <About />
    </>
  );
}
