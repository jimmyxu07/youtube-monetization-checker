import type { ReactNode } from "react";
import { Faq, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { SiteConfig } from "@/lib/site-config";

export type PageItem = { title?: string; body?: string; label?: string; value?: string };
export type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: PageItem[];
  steps?: { title?: string; body?: string }[];
  table?: { caption?: string; columns?: string[]; headers?: string[]; rows?: { cells: string[] }[] };
};
export type PageFaq = { question?: string; q?: string; answer?: string; a?: string };

/** Turn frozen markdown links and bold into real elements. */
export function renderCopy(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, index) => {
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const href = link[2];
      const external = /^https?:\/\//.test(href);
      return (
        <a key={index} href={href} {...(external ? { rel: "noopener noreferrer", target: "_blank" } : {})}>
          {link[1]}
        </a>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export function Sections({ sections, toolHref }: { sections: PageSection[]; toolHref?: string }) {
  return (
    <>
      {sections.map((section, index) => {
        const last = index === sections.length - 1;
        const columns = section.table?.columns ?? section.table?.headers ?? [];
        return (
          <Section key={section.id} id={section.id} title={section.title} level={2}>
            {section.body ? <p>{renderCopy(section.body)}</p> : null}
            {section.items?.length ? (
              <ul className="page-items">
                {section.items.map((item) => (
                  <li key={item.title ?? item.label}>
                    {item.title || item.label ? <strong>{renderCopy(item.title || item.label || "")}</strong> : null}
                    {item.body || item.value ? <span>{renderCopy(item.body || item.value || "")}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {section.steps?.length ? (
              <ol className="page-steps">
                {section.steps.map((step) => (
                  <li key={step.title}>
                    {step.title ? <strong>{renderCopy(step.title)}</strong> : null}{" "}
                    {step.body ? renderCopy(step.body) : null}
                  </li>
                ))}
              </ol>
            ) : null}
            {section.table ? (
              <div className="ss-scroll">
                <table>
                  {section.table.caption ? <caption>{section.table.caption}</caption> : null}
                  <thead>
                    <tr>
                      {columns.map((column) => (
                        <th key={column} scope="col">{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(section.table.rows ?? []).map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.cells.map((cell, cellIndex) => (
                          <td key={cellIndex}>{renderCopy(String(cell ?? ""))}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {last && toolHref ? (
              <p className="page-back"><a href={toolHref}>Check a public video</a></p>
            ) : null}
          </Section>
        );
      })}
    </>
  );
}

export function PageFaq({ items }: { items: PageFaq[] }) {
  const entries = items
    .map((item) => ({ question: item.question ?? item.q ?? "", answer: renderCopy(item.answer ?? item.a ?? "") }))
    .filter((item) => item.question && item.answer);
  if (!entries.length) return null;
  return (
    <section className="page-section page-faq">
      <h2>Questions</h2>
      <Faq items={entries} />
    </section>
  );
}

export function PageShell({ config, children }: { config: SiteConfig; children: ReactNode }) {
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} />
      <main id="main" className="page-main">{children}</main>
      <SiteFooter config={config} />
    </>
  );
}

export function PageHead({ title, text }: { title: string; text?: string }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      {text ? <p>{renderCopy(text)}</p> : null}
    </header>
  );
}
