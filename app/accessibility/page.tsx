import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { EMAIL } from "@/content/projects";

export const metadata: Metadata = {
  title: "Accessibility",
  description:
    "Accessibility on edmundlim.systems, including reduced-motion support and how to report an issue.",
  alternates: { canonical: "/accessibility" },
};

export default function AccessibilityPage() {
  return (
    <LegalPage title="Accessibility" updated="December 2026">
      <p>
        I want this site to be usable by as many people as possible and aim to meet{" "}
        <strong>WCAG 2.1 AA</strong> where practical. I&apos;m still working on it.
      </p>

      <h2>Browsing photographs</h2>
      <ul>
        <li>
          On the homepage, use the previous and next buttons to flip through the prints.
          Select a print to open its album.
        </li>
        <li>
          Open a photograph to see it full screen. Use the left and right arrow keys,
          the on-screen buttons or a swipe to move between photographs.
        </li>
        <li>
          Press Escape or use the close button to return to the photograph you opened.
        </li>
      </ul>

      <h2>Motion and interaction</h2>
      <p>
        Use the pause button next to the Singapore clock to stop the drifting dots,
        moving letters and print animations. The site remembers your choice.
        You can reach every album through the Photos link without dragging anything.
      </p>
      <p>
        The <strong>Extra effects</strong> switch in the footer adds a custom cursor
        and an interactive darkroom on supported devices. Your device’s reduced
        motion setting turns off both the homepage animations and extra effects.
      </p>

      <h2>Report an issue</h2>
      <p>
        If you hit an accessibility barrier, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> and
        I&apos;ll do my best to fix it.
      </p>
    </LegalPage>
  );
}
