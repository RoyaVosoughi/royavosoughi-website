import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

import { ButtonLink } from "@/components/ui/Button";
import { isSupabaseConfigured } from "@/lib/supabase";
import { gmailComposeUrl, site } from "@/lib/site";
import { ContactForm } from "./ContactForm";

const glass =
  "rounded-2xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur";

function Icon({ children, className = "h-6 w-6" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

const mailIcon = (
  <>
    <rect width="20" height="14" x="2" y="5" rx="2" />
    <path d="M4 7l8 6 8-6" />
  </>
);

function IconTile({ children }: { children: ReactNode }) {
  return (
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10 text-canvas">
      <Icon>{children}</Icon>
    </span>
  );
}

const socialClass =
  "grid h-11 w-11 place-items-center rounded-lg bg-white/10 text-fog transition-colors hover:bg-white/15 hover:text-canvas";

/** The consultation form. Rendered as its own page at /[locale]/contact.
 *  Always dark, in both themes: glass cards on the home hero's panel. */
export async function Contact() {
  const t = await getTranslations("contact");

  return (
    <section id="contact" className="px-3 pt-2 pb-6 sm:px-5">
      {/* Same panel as the home hero. overflow-clip, not hidden: hidden would
          stop the side cards from sticking. */}
      <div className="surface-ink relative mx-auto max-w-[90rem] overflow-clip rounded-[2rem] bg-[#0a0a0a] py-16 text-canvas [color-scheme:dark] sm:rounded-[2.5rem] md:py-24 [&_:focus-visible]:outline-cobalt-light">
        <div aria-hidden="true" className="hero-stars pointer-events-none absolute inset-0 opacity-60" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[60rem]"
          style={{
            background:
              "radial-gradient(45% 35% at 50% 48%, color-mix(in srgb, var(--color-cobalt-light) 16%, transparent) 0%, transparent 70%)",
          }}
        />

      <div className="relative mx-auto w-full max-w-5xl px-5 sm:px-6">
        <header className="mx-auto max-w-3xl text-center">
          <p className="label-eyebrow inline-flex items-center gap-2.5 rounded-full border border-canvas/15 bg-canvas/[0.06] px-4 py-2 text-canvas/75">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-cobalt-light" />
            {t("eyebrow")}
          </p>
          <h1 className="hero-display mt-8" style={{ fontSize: "clamp(2.25rem, 5.5vw, 4.25rem)" }}>
            <span className="hero-muted">
              {t.rich("title", {
                em: (chunks) => <em className="text-canvas not-italic [font-weight:inherit]">{chunks}</em>,
              })}
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-[52ch] text-base text-fog md:text-lg">{t("intro")}</p>
        </header>

        <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-8">
          {/* First on phones, second column on desktop, so booking
              isn't buried under a long form on small screens. */}
          <div className="lg:order-2">
            <div className="space-y-6 lg:sticky lg:top-32">
              <div className={`${glass} p-6`}>
                <div className="mb-5 flex items-center gap-4">
                  <IconTile>
                    <path d="M8 2v4M16 2v4M3 10h18" />
                    <rect width="18" height="18" x="3" y="4" rx="2" />
                  </IconTile>
                  <h2 className="font-body! text-lg font-semibold! text-canvas">{t("bookTitle")}</h2>
                </div>
                <div className="grid">
                  <ButtonLink href={site.bookingUrl} variant="onDark" target="_blank" rel="noreferrer noopener">
                    {t("bookCta")}
                  </ButtonLink>
                </div>
              </div>

              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noreferrer noopener"
                className={`${glass} flex items-center gap-4 p-6 transition-colors hover:bg-white/10`}
              >
                <IconTile>{mailIcon}</IconTile>
                <span className="min-w-0">
                  <span className="block text-lg font-semibold text-canvas">{t("emailLabel")}</span>
                  <span dir="ltr" className="block break-all text-sm text-fog">{site.email}</span>
                </span>
              </a>

              <div className={`${glass} p-6`}>
                <h2 className="font-body! text-lg font-semibold! text-canvas">{t("responseLabel")}</h2>
                <p className="mt-2 text-fog">{t("responseValue")}</p>
                <div className="mt-5 flex gap-3">
                  <a href={site.social.instagram} target="_blank" rel="noreferrer noopener" aria-label="Instagram" className={socialClass}>
                    <Icon className="h-5 w-5">
                      <rect width="20" height="20" x="2" y="2" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <path d="M17.5 6.5h.01" />
                    </Icon>
                  </a>
                  <a href={site.social.linkedin} target="_blank" rel="noreferrer noopener" aria-label="LinkedIn" className={socialClass}>
                    <Icon className="h-5 w-5">
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
                      <rect width="4" height="12" x="2" y="9" />
                      <circle cx="4" cy="4" r="2" />
                    </Icon>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className={`${glass} p-6 md:p-8`}>
            <ContactForm configured={isSupabaseConfigured()} email={site.email} />
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
