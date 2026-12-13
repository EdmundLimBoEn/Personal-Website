# edmundlim.systems

Edmund Lim’s photography and development portfolio.

The homepage pairs a stack of prints with selected albums and projects. Visitors
can browse by album or open all photos in one gallery. A 2D particle field reacts
to taps and pointer movement. The pause button by the clock and the system’s
reduced motion setting both stop the homepage animations. The footer’s Extra
effects switch enables the interactive darkroom on supported devices. Pages are generated
at build time, with no database or CMS.

Next.js (App Router) · TypeScript · Tailwind 4 · Bun · Vercel

## Develop

```bash
bun install
bun run dev
```

## Verify changes

```bash
bun run typecheck
bun run test
bun run build
bun run test:browser
```

See [browser test setup](tests/README.md) for Chromium options.

## Adding photos

The site never reads the NAS at runtime. It renders only from `content/photos.json`,
which is generated from a curated set of originals. **Each import replaces the
whole catalogue.** Make sure every album you want to keep is present in
`photos-src/` before running it.

1. Drop picks into `photos-src/<Album Name>/*.jpg` — the folder name becomes the
   album title. `photos-src/` is gitignored (originals stay local).
2. Run `bun run photos`. The importer creates WebP files in `public/photos/<album-slug>/`
   up to 2560px on the long edge. It strips embedded metadata and keeps only
   the year and camera or exposure details for display.
3. Add alt text in `content/photography.ts` for each new photo. The order of the
   `selections` entries sets album order. Set `print` and `cover` to the generated
   filename without `.webp` to choose the homepage print and album cover. The
   first print also appears on the homepage share card.
4. Review the diff and the photographs before publishing. Commit only the web
   copies in `public/photos/`, the manifest and the selections.

Imports reject empty or colliding album/image slugs before writing output. Missing
originals or conversion failures leave the published catalogue intact. Replacements
are staged and validated before publication. To intentionally remove all published
photos and empty the catalogue, run `bun run photos:clear`.

Imports and `bun run build` share an exclusive `.photos.lock` and recover any
unfinished `.photos-transaction.json` before starting. A competing import or build
fails immediately; the build holds the lock until Next.js closes. Use this build
command rather than invoking `next build` directly. Publication records its staging location before
moving images; recovery restores the previous images if the manifest was not
replaced, or keeps the new publication if it was. Recovery can be retried if interrupted.

After a crash, confirm that **no import, build, or recovery process is running**,
then run `bun run photos:recover --stale-lock`. This repairs publication before
removing the stale lock. Do not manually delete the lock, transaction journal, or
`.photos-stage-*` directories. If recovery fails, retain these files and resolve the
reported filesystem problem before retrying. For failures from older importers
without a journal, restore the matching images from `previous-photos` in the retained
staging directory (or restore both tracked images and manifest from the same Git
revision) before clearing the old lock.

A post-publication cleanup warning explicitly means publication **succeeded**; the
import exits successfully and reports the retained staging location. Run
`bun run photos:recover` to retry cleanup, not another import. Subsequent imports
and builds refuse to proceed while cleanup remains pending. Pre-commit errors
still fail the import. This protocol covers process interruption; it does not promise
filesystem durability across hardware failure or power loss.

Folders named `close ups` (any spelling) are refused by a hard-coded denylist and
will never be published.

## Projects list

Edit `content/projects.ts` to change the project order, descriptions, stacks and
links. The sketches in `components/Marks.tsx` use the same project slugs.

## Deploy

```bash
bunx vercel          # preview
bunx vercel --prod   # production
```

The portfolio lives at `edmundlim.systems`. The timetable stays at
`timetable.edmundlim.systems`.
