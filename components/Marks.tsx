export function Monogram() {
  return (
    <svg width="59" height="33" viewBox="0 0 59 33" fill="currentColor" aria-hidden="true">
      <path d="M1 1h23v6.4H8.4v5.5h13.7V19H8.4v6.4H24V32H1zm26 0h7.4v24.3h13V32H27z" />
      <circle cx="54" cy="28" r="4.3" fill="var(--accent)" />
    </svg>
  );
}

export function Arrow({ direction = "right", size = 20 }: {
  direction?: "up" | "down" | "left" | "right" | "out";
  size?: number;
}) {
  const angle = { up: -90, down: 90, left: 180, right: 0, out: -45 }[direction];
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path transform={`rotate(${angle} 12 12)`} d="M3.5 12h17m-7.25-7.25L20.5 12l-7.25 7.25" />
    </svg>
  );
}

export function Globe() {
  return (
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.55">
      <circle cx="12" cy="12" r="10" />
      <ellipse cx="12" cy="12" rx="4.8" ry="10" />
      <path d="M2.5 9h19m-19 6h19" />
    </svg>
  );
}

export function CameraSketch() {
  return (
    <svg viewBox="0 0 170 132" fill="none" stroke="currentColor" strokeWidth="4.3"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g transform="rotate(-12 80 74)">
        <path d="M18 56Q12 53 13 66l2 38q1 9 9 9l104 2q10 0 10-9l2-45q1-8-9-8l-24-1-7-14q-2-3-8-3l-31-1q-5 1-6 6l-4 13q-17-1-33 1Z" />
        <path d="M23 53v-8l16-.5 1 8m-25 16 35 1m54-1 34 1M67 46l22 .4" />
        <path d="M80 54c-17-1-31 10-31 26 0 16 12 29 30 29 17 0 30-11 30-28 0-15-13-27-29-27Z" />
        <path d="M77 64c-14 1-20 12-17 23 3 10 13 15 24 12 11-3 16-14 13-23-3-9-11-14-20-12Zm-9 18q0-7 8-10m48-10 4 .2" />
        <path d="m21 106 9-10m-2 11 8-9m-1 9 6-7" strokeWidth="3" />
      </g>
      <path d="m105 22 3-15m10 19 13-15m-4 24 21-6" />
    </svg>
  );
}

export function Curl() {
  return (
    <svg width="74" height="56" viewBox="0 0 74 56" fill="none" stroke="currentColor"
      strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 50C28 57 49 25 36 22c-12-3-17 18 3 18 15 0 26-17 28-35M54 14Q63 9 67 4l4 15" />
    </svg>
  );
}

const sketches: Record<string, string> = {
  "s2-05-timetable": "M6 11h35l1 30H5L6 11Zm0 9 34-1M14 6v10M33 6l.5 9M16 30l5 5 11-10",
  "stage-wand": "M10 6h17q3 0 3 3l-1 32q0 2-3 2L9 42q-2 0-2-3L8 9q0-3 2-3Zm5 5h7m-6 26h5m-3-18 6 5-6 5m18-14 6-5m-5 12h8m-9 8 6 4",
  notepad: "M8 8 40 7l1 25-10 10L7 43 8 8Zm23 34 1-10h9M15 4v8M24 4v8M33 4v8M14 20l19-.5M14 26h14m-14 6h9",
  "tava-attendance": "M28 8h9l1 34-31 1 1-35h8m1-3h11v7H16l1-7Zm0 17c0-6 9-6 9 0s-9 6-9 0Zm-3 13q1-6 8-6t8 6m0-11 4 4 10-12",
  tdigi: "M3 25h6l3-10 5 19 4-28 6 36 5-27 4 16 3-7 6-1M5 10l5-5m29 34 4-4",
};

export function ProjectSketch({ slug }: { slug: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={sketches[slug] ?? "m14 13-11 11 11 11m20-22 11 11-11 11M29 6 19 42"} />
    </svg>
  );
}
