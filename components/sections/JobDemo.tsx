"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import { buttonStyles } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

const JOBS = ["reply", "quote", "report"] as const;
type Job = (typeof JOBS)[number];

const WORKING_MS = 1100;

const ICONS = {
  example: (
    <>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <circle cx="12" cy="12" r="4" />
    </>
  ),
  inbox: (
    <>
      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </>
  ),
  draft: (
    <>
      <rect width="8" height="8" x="3" y="3" rx="2" />
      <path d="M7 11v4a2 2 0 0 0 2 2h4" />
      <rect width="8" height="8" x="13" y="13" rx="2" />
    </>
  ),
};

function Icon({ name, className }: { name: keyof typeof ICONS; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {ICONS[name]}
    </svg>
  );
}

/** One glass card: a tinted glow, an inset "app window", then title and text. */
function Card({
  tint,
  title,
  text,
  children,
}: {
  tint: "cobalt" | "amber";
  title: string;
  text: string;
  children: ReactNode;
}) {
  const cobalt = tint === "cobalt";
  return (
    <div className="relative flex flex-col overflow-hidden rounded-3xl bg-canvas/[0.04] p-4 ring-1 ring-canvas/10 md:p-6">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-transparent ${
          cobalt ? "from-cobalt-light/10" : "from-amber/10"
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 h-72 w-72 rounded-full blur-3xl ${
          cobalt ? "-start-24 bg-cobalt-light/15" : "-end-24 bg-amber/10"
        }`}
      />
      <div className="relative flex grow flex-col rounded-2xl bg-gradient-to-b from-canvas/[0.06] to-canvas/[0.02] p-4 ring-1 ring-canvas/10 backdrop-blur">
        {children}
      </div>
      <h3 className="relative mt-5 text-xl font-semibold text-canvas md:text-2xl">{title}</h3>
      <p className="relative mt-1.5 text-sm text-canvas/70">{text}</p>
    </div>
  );
}

const row = "rounded-xl bg-canvas/[0.04] px-4 py-3 text-sm text-canvas/90 ring-1 ring-canvas/10";

/**
 * "Watch it do a job": the visitor picks a task and sees what comes in, then
 * the assistant's draft appearing and waiting for approval. Everything is
 * written in advance (no model call) and labelled as an illustrative example.
 * Dark glass cards on an ink panel, so it stays dark in both themes.
 */
export function JobDemo() {
  const t = useTranslations("jobDemo");
  const [job, setJob] = useState<Job>("reply");
  const [done, setDone] = useState(false);
  const [approved, setApproved] = useState(false);
  const [seen, setSeen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  // Don't start "working" until the visitor can actually watch it.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || done) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setDone(true), reduced ? 0 : WORKING_MS);
    return () => clearTimeout(timer);
  }, [seen, done, job]);

  const pick = (next: Job) => {
    if (next === job) return;
    setJob(next);
    setDone(false);
    setApproved(false);
  };

  const incoming = t.raw(`jobs.${job}.incoming`) as string[];
  const result = t.raw(`jobs.${job}.result`) as string[];

  return (
    <section className="px-3 py-6 sm:px-5 md:py-10">
      <div className="surface-ink mx-auto max-w-[90rem] rounded-[2rem] bg-[#0a0a0a] px-4 py-10 text-canvas sm:rounded-[2.5rem] sm:px-6 md:py-14">
        <Reveal className="mx-auto max-w-6xl">
          <div className="flex justify-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-canvas/10 bg-canvas/5 px-3 py-1.5 text-sm text-cobalt-light backdrop-blur">
              <Icon name="example" className="h-4 w-4" />
              {t("note")}
            </p>
          </div>
          <h2 className="text-section mt-6 text-center text-canvas">{t("title")}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-center text-base text-canvas/70 md:text-lg">{t("intro")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {JOBS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === job}
                onClick={() => pick(key)}
                className={`rounded-full px-4 py-2 text-sm ring-1 transition-colors duration-200 ${
                  key === job
                    ? "bg-canvas text-[#0a0a0a] ring-canvas"
                    : "text-canvas/70 ring-canvas/15 hover:bg-canvas/10 hover:text-canvas"
                }`}
              >
                {t(`jobs.${key}.tab`)}
              </button>
            ))}
          </div>

          <div ref={stage} className="mt-8 grid grid-cols-1 gap-6 md:gap-8 lg:grid-cols-2">
            <Card tint="cobalt" title={t("inLabel")} text={t("inText")}>
              <div className="mb-3 flex items-center gap-2 text-sm text-canvas/80">
                <Icon name="inbox" className="h-4 w-4 text-cobalt-light" />
                <span className="font-medium">{t(`jobs.${job}.from`)}</span>
              </div>
              <ul key={job} className="space-y-3">
                {incoming.map((line, i) => (
                  <li key={line} className={`rise-in ${row}`} style={{ animationDelay: `${i * 120}ms` }}>
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-4 text-xs text-canvas/50">{t(`jobs.${job}.channel`)}</p>
            </Card>

            <Card tint="amber" title={t("outLabel")} text={t("outText")}>
              {/* min-h keeps the cards from jumping while the draft is "written" */}
              <div aria-live="polite" className="flex min-h-[19rem] grow flex-col">
                <div className="mb-3 flex items-center gap-2 text-sm text-canvas/80">
                  <Icon name="draft" className="h-4 w-4 text-amber" />
                  <span className="font-medium">{done ? t(`jobs.${job}.resultTitle`) : t("working")}</span>
                </div>

                {done ? (
                  <div key={job} className="flex grow flex-col">
                    <ul className="space-y-3">
                      {result.map((line, i) => (
                        <li key={line} className={`rise-in ${row}`} style={{ animationDelay: `${i * 220}ms` }}>
                          {line}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs text-canvas/50">{t(`jobs.${job}.source`)}</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setApproved(true)}
                        disabled={approved}
                        className={buttonStyles("onDark")}
                      >
                        {approved ? `✓ ${t("approved")}` : t("approve")}
                      </button>
                      <p className="text-xs text-canvas/60">{approved ? t(`jobs.${job}.after`) : t("waiting")}</p>
                    </div>
                  </div>
                ) : (
                  <div aria-hidden="true" className="animate-pulse space-y-3">
                    {["w-3/4", "w-full", "w-2/3"].map((width) => (
                      <div key={width} className="rounded-xl bg-canvas/[0.04] px-4 py-4 ring-1 ring-canvas/10">
                        <div className={`h-2 rounded-full bg-canvas/10 ${width}`} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
