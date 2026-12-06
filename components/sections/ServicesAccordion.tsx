"use client";

import { useId, useState, type ReactNode } from "react";

import { Link } from "@/i18n/navigation";

export type AccordionService = {
  key: string;
  name: string;
  body: string;
  duration: string;
  image: string;
  alt: string;
};

/**
 * Home Services: an accordion of the six services on one side and a framed
 * real screenshot of the open one on the other (swaps with a cross-fade).
 * One item is always open; panels open with a height animation (none under
 * reduced motion) and closed ones are inert. On mobile the screenshot sits
 * inside the open item. "See it working" jumps to the /services showcase.
 */
export function ServicesAccordion({
  items,
  linkLabel,
}: {
  items: AccordionService[];
  linkLabel: string;
}) {
  const [open, setOpen] = useState(0);
  const id = useId();

  const shell = (children: ReactNode, extra = "") => (
    <div className={`rounded-[1.75rem] border border-cobalt/15 bg-cobalt/[0.04] p-2.5 ${extra}`}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-paper">{children}</div>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
      <ul className="border-t border-ink/10">
        {items.map((s, i) => {
          const isOpen = i === open;
          return (
            <li key={s.key} className="border-b border-ink/10">
              <h3>
                <button
                  type="button"
                  id={`${id}-h-${i}`}
                  aria-expanded={isOpen}
                  aria-controls={`${id}-p-${i}`}
                  onClick={() => setOpen(i)}
                  className={`flex w-full items-center justify-between gap-4 rounded-sm py-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt text-start text-xl transition-colors md:text-2xl ${
                    isOpen ? "text-ink" : "text-ink/55 hover:text-ink"
                  }`}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {s.name}
                  <span
                    aria-hidden="true"
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-base transition-all duration-300 ${
                      isOpen ? "rotate-45 bg-cobalt text-on-cobalt" : "border border-ink/20 text-ink/60"
                    }`}
                  >
                    +
                  </span>
                </button>
              </h3>
              <div
                id={`${id}-p-${i}`}
                role="region"
                aria-labelledby={`${id}-h-${i}`}
                inert={!isOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none ${
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="pb-6">
                    <p className="max-w-[46ch] text-[0.9375rem] leading-relaxed text-ink/75">{s.body}</p>
                    <p className="mt-2 text-sm text-ink/60">{s.duration}</p>
                    <Link
                      href={{ pathname: "/services", hash: "work" }}
                      className="mt-4 inline-flex items-center gap-2 rounded-sm text-[0.9375rem] font-semibold text-cobalt hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt"
                    >
                      {linkLabel}
                      <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
                    </Link>
                    {shell(
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.image} alt={s.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />,
                      "mt-6 lg:hidden",
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="hidden lg:block">
        {shell(
          items.map((s, j) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.key}
              src={s.image}
              alt={j === open ? s.alt : ""}
              aria-hidden={j !== open}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${
                j === open ? "opacity-100" : "opacity-0"
              }`}
            />
          )),
          "soft-shadow",
        )}
      </div>
    </div>
  );
}
