import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { Section, SectionHeading } from "@/components/ui/Section";

// Course and issuer names are proper names, so they stay in English in both locales.
const certificates = [
  {
    title: "Certified AI Consultant",
    issuer: "Careerpreneur Academy",
    date: "2026-10-13",
    image: "/certificates/ai-consultant.png",
    verifyUrl: null,
  },
  {
    title: "Building toward Computer Use with Anthropic",
    issuer: "DeepLearning.AI × Anthropic",
    date: "2026-11-29",
    image: null,
    verifyUrl:
      "https://www.deeplearning.ai/accomplishments/821efebd-deed-4798-afce-95de2ce6f256",
  },
];

const linkClass =
  "font-medium text-cobalt underline underline-offset-4 hover:no-underline";

export async function Certificates({ locale }: { locale: string }) {
  const t = await getTranslations("aboutPage.certificates");
  const formatDate = new Intl.DateTimeFormat(
    locale === "fa" ? "fa-IR-u-ca-gregory" : locale === "it" ? "it-IT" : "en-GB",
    { month: "long", year: "numeric", timeZone: "UTC" },
  );

  return (
    <Section id="certificates" tone="mint">
      <SectionHeading eyebrow={t("eyebrow")} title={t("title")} />

      <ul className="mt-12 grid max-w-3xl gap-6 md:grid-cols-2">
        {certificates.map((c) => (
          <li
            key={c.title}
            className="flex flex-col overflow-hidden rounded-3xl bg-canvas"
          >
            {/* White frame: the certificates themselves are white in both themes. */}
            <div className="relative aspect-[4/3] bg-white">
              {c.image ? (
                <Image
                  src={c.image}
                  alt={`${c.title} — ${c.issuer}`}
                  fill
                  sizes="(min-width: 768px) 372px, 100vw"
                  className="object-contain p-3"
                />
              ) : (
                <p
                  dir="ltr"
                  className="flex h-full items-center justify-center p-8 text-center text-2xl font-semibold text-[#1E1E1E]"
                >
                  {c.title}
                </p>
              )}
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="text-lg font-semibold text-ink">
                <bdi>{c.title}</bdi>
              </h3>
              <p className="mt-2 text-sm text-ink/70">
                <bdi>{c.issuer}</bdi> · {formatDate.format(new Date(c.date))}
              </p>
              <p className="mt-auto flex gap-5 pt-5 text-sm">
                {c.image && (
                  <a href={c.image} target="_blank" className={linkClass}>
                    {t("view")}
                  </a>
                )}
                {c.verifyUrl && (
                  <a
                    href={c.verifyUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={linkClass}
                  >
                    {t("verify")}
                  </a>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
