import { mailtoHref } from "@/lib/mailto";
import { EmptyState } from "@/components/admin/EmptyState";
import { getAdminLocale, getAdminTranslator } from "@/lib/admin/i18n/server";
import { requireAdminPage } from "@/lib/admin/page-auth";
import { getContactMessages } from "@/lib/admin/queries";
import { contactSelects, type ContactSelect } from "@/lib/contact-options";
import { isSupabaseServiceConfigured } from "@/lib/supabase-admin";
import en from "@/messages/en.json";
import fa from "@/messages/fa.json";

export const metadata = { title: "Form messages · Admin" };

// Always read fresh — a message sent a minute ago should be visible on reload.
export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  await requireAdminPage();
  const t = await getAdminTranslator("contactMessages");

  if (!isSupabaseServiceConfigured()) {
    return <EmptyState title={t("notConfiguredTitle")} body={t("notConfiguredBody")} />;
  }

  const locale = await getAdminLocale();
  const messages = await getContactMessages();
  // The public form's own wording, so answers read exactly as the visitor saw them.
  const form = (locale === "fa" ? fa : en).contact;
  const fields = Object.keys(contactSelects) as ContactSelect[];

  return (
    <div>
      <p className="label-eyebrow text-cobalt">{t("eyebrow")}</p>
      <h1 className="text-section mt-3 text-ink">{t("title")}</h1>
      <p className="mt-3 text-ink/70">{t("subtitle")}</p>

      <div className="mt-8 flex flex-col gap-4">
        {messages.length === 0 ? (
          <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
        ) : (
          messages.map((row) => {
            const answered = fields.filter((field) => row.answers[field]);
            return (
              <article key={row.id} className="rounded-3xl border-2 border-ink/10 bg-canvas p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-body! text-lg font-semibold! text-ink" dir="auto">
                    {row.name}
                    {row.company ? <span className="font-normal text-ink/70"> · {row.company}</span> : null}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-ink/70">
                    <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-cobalt">
                      {row.source === "quick-question" ? t("sourceQuestion") : t("sourceConsultation")}
                    </span>
                    <span className="tabular-nums">{new Date(row.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                <a className="mt-1 inline-block text-sm text-cobalt hover:underline" href={mailtoHref(row.email)} dir="ltr">
                  {row.email}
                </a>

                <p className="mt-4 whitespace-pre-wrap text-ink/85" dir="auto">
                  {row.message}
                </p>

                {answered.length > 0 ? (
                  <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-ink/10 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    {answered.map((field) => {
                      const value = row.answers[field]!;
                      const options: Record<string, string> = form[`${field}Options`];
                      return (
                        <div key={field}>
                          <dt className="text-ink/60">{form[`${field}Label`]}</dt>
                          <dd className="font-medium text-ink">{options[value] ?? value}</dd>
                        </div>
                      );
                    })}
                  </dl>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
