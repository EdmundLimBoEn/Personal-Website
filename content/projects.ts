export type Project = {
  slug: string;
  name: string;
  tagline: string;
  stack: string[];
  year: string;
  live?: string;
  github?: string;
};

export const GITHUB_PROFILE = "https://github.com/EdmundLimBoEn";
export const EMAIL = "me@edmundlim.systems";

export const PROJECTS: Project[] = [
  {
    slug: "s2-05-timetable",
    name: "S2-05 Timetable",
    tagline:
      "My class uses this to check our current lesson, exam countdowns and announcements, even offline.",
    stack: ["JavaScript", "Express", "PWA"],
    year: "2026",
    live: "https://timetable.edmundlim.systems",
    github: "https://github.com/EdmundLimBoEn/s2-05-timetable",
  },
  {
    slug: "stage-wand",
    name: "Stage Wand",
    tagline:
      "A presentation remote and trackpad for Mac, Windows and Linux. Use your phone’s volume buttons to change slides.",
    stack: ["Swift", "Go", "Kotlin"],
    year: "2026",
    github: "https://github.com/EdmundLimBoEn/stage-wand",
  },
  {
    slug: "notepad",
    name: "Notepad",
    tagline:
      "A reminder board that syncs between the web and my iPhone. I can see what’s next on my Lock Screen.",
    stack: ["Swift", "React", "Supabase"],
    year: "2026",
    live: "https://notepads.dev",
    github: "https://github.com/EdmundLimBoEn/lazy-mans-reminders",
  },
  {
    slug: "tava-attendance",
    name: "TAVA Attendance",
    tagline:
      "An attendance register for a tuition centre in Bukit Batok. Students tap in on a tablet and tutors take attendance on their phones.",
    stack: ["Next.js", "Swift", "Supabase"],
    year: "2026",
    github: "https://github.com/thegoodcompany-sst/TAVAttendance",
  },
  {
    slug: "tdigi",
    name: "TDIGI",
    tagline:
      "A desktop app for listening to amateur radio. It decodes several signals at once from a live receiver or a recording.",
    stack: ["Rust", "Tauri"],
    year: "2026",
    github: "https://github.com/EdmundLimBoEn/tdigi",
  },
];
