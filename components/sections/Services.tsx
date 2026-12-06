import { getLocale, getTranslations } from "next-intl/server";

import { Section, SectionHeading } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { serviceKeys } from "@/lib/service-options";

import { ServicesAccordion } from "./ServicesAccordion";

/**
 * Home-page teaser: the six services as a Craftify-style accordion, with a
 * framed real screenshot of the open service beside it. The full cards and
 * the request form live on /services (ServicesDetail).
 */
const shots = {
  consulting: { file: "proposal-sample", alt: "proposal", localized: true },
  automation: { file: "email-automation", alt: "emailReport" },
  agent: { file: "chatbot-demo-poster", alt: "chatbot" },
  multiAgent: { file: "multi-agent-studio", alt: "studio" },
  crm: { file: "crm-leads", alt: "crmLeads" },
  adminPanel: { file: "admin-dashboard", alt: "dashboard" },
} as const;

export async function Services() {
  const t = await getTranslations("services");
  const locale = await getLocale();

  return (
    <Section id="services" tone="light">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <Reveal>
          <SectionHeading eyebrow={t("eyebrow")} title={t("title")} intro={t("homeIntro")} />
        </Reveal>
        <Reveal delayMs={80} className="shrink-0">
          <ButtonLink href={`/${locale}/services`} variant="secondary">
            {t("teaserLink")}
          </ButtonLink>
        </Reveal>
      </div>

      <Reveal delayMs={120} className="mt-14">
        <ServicesAccordion
          linkLabel={t("seeWorking")}
          items={serviceKeys.map((key) => ({
            key,
            name: t(`items.${key}.name`),
            body: t(`items.${key}.deliverable`),
            duration: t(`items.${key}.duration`),
            image: `/services/cards/${shots[key].file}${"localized" in shots[key] && locale === "en" ? "-en" : ""}.jpg`,
            alt: t(`showcase.items.${shots[key].alt}.alt`),
          }))}
        />
      </Reveal>
    </Section>
  );
}
