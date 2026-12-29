import type { NativeRouteProps } from "./registry";
import { CopySection, PageFaq, PageShell, renderCopy, type PageFaq as FaqItem, type PageSection } from "./page-bits";

export function PricingPage({ content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as PageSection[];
  return (
    <PageShell config={config}>
      <header className="page-head">
        <h1>{content.h1}</h1>
        {content.heroText ? <p className="ss-lede">{renderCopy(content.heroText)}</p> : null}
      </header>
      {sections.map((section, index) =>
        section.id === "plans" ? (
          <section key={section.id} id={section.id} className="ss-section ss-lines">
            {section.title ? <h2>{section.title}</h2> : null}
            {section.body ? <p>{renderCopy(section.body)}</p> : null}
            {section.items?.length ? (
              <ul className="plan-board">
                {section.items.map((item) => (
                  <li key={item.title} className={item.title === "Watch" ? "plan-card is-lead" : "plan-card"}>
                    <h3>{item.title}</h3>
                    {item.body ? <p>{renderCopy(item.body)}</p> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="ss-back">
              <a href="/">Run a free check</a>
            </p>
          </section>
        ) : (
          <CopySection key={section.id} section={section} band={index % 2 === 1} />
        ),
      )}
      <PageFaq items={(content.faq ?? []) as FaqItem[]} title="Plan questions" />
    </PageShell>
  );
}
