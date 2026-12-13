# Human-only follow-ups

## Portfolio redesign

- [ ] Review the desktop and mobile layouts, projects and 44 photos before
  publishing. The draft treats “1” as A1, the Pontianak riverboat sunset.
  Twelve Bangkok photos use 756-pixel Lightroom previews and may look soft
  in the full-screen viewer.

## Site audit follow-ups

- [ ] **Enable Web Analytics** for this project in the Vercel dashboard
  (Project → Analytics → enable). The `@vercel/analytics` `<Analytics />` component is already
  wired in `app/layout.tsx`, but it only collects data once Analytics is turned on for the
  project. It is a no-op locally / in dev.
- [ ] After deployment, check the browser console for CSP violations. Turn on
  **Extra effects** in the footer, check the homepage scene and Darkroom gravity
  control, then switch effects off again.
- [ ] **Submit `sitemap.xml`** in Google Search Console
  (`https://edmundlim.systems/sitemap.xml`) and request indexing.
- [ ] **Validate the share card**: run the homepage URL through the Facebook Sharing Debugger
  and an X/Twitter card preview to confirm the generated OG image renders (1200×630).
- [ ] *(Optional, registrar-level)* **Enable DNSSEC** at Name.com for `edmundlim.systems`
  (DNS settings → DS records). Cannot be done in code.
