import type { ReactNode } from "react";
import { Faq, Section } from "@/components/Layout";
import { SiteEvents } from "@/components/SiteEvents";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { SiteConfig } from "@/lib/site-config";

export type PageItem = { title?: string; body?: string; label?: string; value?: string };
export type PageTable = {
  caption?: string;
  columns?: string[];
  headers?: string[];
  rows?: { cells: string[] }[];
  lastCheckedAt?: string;
};
export type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: PageItem[];
  steps?: { title?: string; body?: string }[];
  table?: PageTable;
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
    return part;
  });
}

export function DataTable({ table }: { table: PageTable }) {
  const columns = table.columns ?? table.headers ?? [];
  return (
    <figure className="ss-table-wrap">
      <div className="ss-scroll">
        <table>
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(table.rows ?? []).map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.cells.map((cell, cellIndex) => (
                  <td key={cellIndex}>{renderCopy(String(cell ?? ""))}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt ? (
        <figcaption>Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.</figcaption>
      ) : null}
    </figure>
  );
}

export function ItemList({ items }: { items: PageItem[] }) {
  if (!items.length) return null;
  return (
    <div className="ss-set">
      <ul className="ss-points">
        {items.map((item) => (
          <li key={item.title ?? item.label ?? item.body}>
            <div className="ss-point">
              {item.title || item.label ? <strong className="ss-point-title">{renderCopy(item.title || item.label || "")}</strong> : null}
              {item.body || item.value ? <span>{renderCopy(item.body || item.value || "")}</span> : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PageFaq({ items, title = "Questions" }: { items: PageFaq[]; title?: string }) {
  const entries = items
    .map((item) => ({ question: item.question ?? item.q ?? "", answer: renderCopy(item.answer ?? item.a ?? "") }))
    .filter((item) => item.question && item.answer);
  if (!entries.length) return null;
  return (
    <Section id="questions" title={title}>
      <Faq items={entries} />
    </Section>
  );
}

export function PageShell({
  config,
  content,
  children,
}: {
  config: SiteConfig;
  content?: { h1?: string; heroText?: string };
  children: ReactNode;
}) {
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteEvents />
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        {content?.h1 ? (
          <header className="page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="ss-lede">{renderCopy(content.heroText)}</p> : null}
          </header>
        ) : null}
        {children}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

/** A section mapped from content, in the array's order. */
export function CopySection({
  section,
  band,
  aside,
}: {
  section: PageSection;
  band?: boolean;
  aside?: ReactNode;
}) {
  return (
    <Section id={section.id} title={section.title} band={band} aside={aside}>
      {section.body ? <p>{renderCopy(section.body)}</p> : null}
      {section.items?.length ? <ItemList items={section.items} /> : null}
      {section.steps?.length ? (
        <div className="ss-set">
          <ol className="ss-points">
            {section.steps.map((step) => (
              <li key={step.title}>
                <div className="ss-point">
                  {step.title ? <strong className="ss-point-title">{renderCopy(step.title)}</strong> : null}
                  {step.body ? <span>{renderCopy(step.body)}</span> : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      {section.table ? <DataTable table={section.table} /> : null}
    </Section>
  );
}
