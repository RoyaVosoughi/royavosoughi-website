/**
 * Portfolio entries.
 *
 * Per the brand guide: every project is published with its source code and
 * documentation, so each entry needs a real repo before it can ship. A demo
 * URL is optional. With nothing published, the section and its links hide.
 *
 * `draft: true` entries are visible in `npm run dev` only. They never render
 * in production, so nothing unfinished or invented reaches a visitor.
 * To publish: fill in every field, set draft to false.
 */

export type ProjectCopy = {
  /** What it is, in one line */
  title: string;
  /** The problem it solves, in the client's language — not the tech stack */
  problem: string;
  /** The guide's required "what I learned" line */
  learned: string;
};

export type Project = {
  slug: string;
  draft: boolean;
  year: string;
  /** Shown as monospace chips. Not translated — tech names are tech names. */
  tags: string[];
  links: {
    demo?: string;
    github?: string;
  };
  en: ProjectCopy;
  fa: ProjectCopy;
  it: ProjectCopy;
};

export const projects: Project[] = [
  {
    slug: "royavosoughi-website",
    draft: false,
    year: "2026",
    tags: ["Next.js", "TypeScript", "Supabase", "ElevenLabs"],
    links: {
      github: "https://github.com/RoyaVosoughi/royavosoughi-website",
    },
    en: {
      title: "This website and its AI assistant",
      problem:
        "Visitors have questions at any hour. This multilingual site answers them with a chat and voice assistant. You are on it now, so try it.",
      learned:
        "A Persian site is more than a translation: right-to-left layout and typography need their own design work.",
    },
    fa: {
      title: "همین وب‌سایت و دستیار هوشمندش",
      problem:
        "بازدیدکننده‌ها هر ساعتی ممکن است سؤال داشته باشند. این سایت چندزبانه با دستیار متنی و صوتی جوابشان را می‌دهد. همین حالا داخلش هستید، امتحانش کنید.",
      learned:
        "سایت فارسی فقط ترجمه نیست: چیدمان راست‌به‌چپ و تایپوگرافی، طراحی جداگانه می‌خواهند.",
    },
    it: {
      title: "Questo sito e il suo assistente IA",
      problem:
        "I visitatori possono avere domande a qualsiasi ora. Questo sito multilingue risponde con un assistente via chat e voce. Ci si trova dentro proprio ora: lo provi.",
      learned:
        "Un sito persiano è più di una traduzione: l'impaginazione da destra a sinistra e la tipografia richiedono un lavoro di progettazione a sé.",
    },
  },
  {
    slug: "content-production-studio",
    draft: false,
    year: "2026",
    tags: ["TypeScript", "Next.js", "Whisper", "FFmpeg"],
    links: {
      github: "https://github.com/RoyaVosoughi/content-production-studio",
    },
    en: {
      title: "Content production studio",
      problem:
        "Keeping every social network active takes hours each week. This studio turns one idea into posts, carousels and edited videos in your voice, and publishes nothing without your approval.",
      learned:
        "AI can draft quickly, but the final say should stay with a person: each approval is tied to the exact version you saw.",
    },
    fa: {
      title: "استودیوی تولید محتوا",
      problem:
        "فعال نگه داشتن همه‌ی شبکه‌های اجتماعی هر هفته ساعت‌ها وقت می‌برد. این استودیو از یک ایده، پست، کاروسل و ویدیوی تدوین‌شده با لحن خودتان می‌سازد و بدون تأیید شما چیزی منتشر نمی‌کند.",
      learned:
        "هوش مصنوعی سریع پیش‌نویس می‌نویسد، اما حرف آخر باید با آدم بماند: هر تأیید به همان نسخه‌ای که دیده‌اید گره خورده است.",
    },
    it: {
      title: "Studio di produzione di contenuti",
      problem:
        "Tenere attivi tutti i social richiede ogni settimana ore di lavoro. Questo studio trasforma un'idea in post, caroselli e video montati con la sua voce, e non pubblica nulla senza la sua approvazione.",
      learned:
        "L'IA scrive bozze in fretta, ma l'ultima parola deve restare a una persona: ogni approvazione è legata alla versione esatta che ha visto.",
    },
  },
];

/** Drafts are for local review only. */
export function visibleProjects(): Project[] {
  if (process.env.NODE_ENV === "development") return projects;
  return projects.filter((project) => !project.draft);
}
