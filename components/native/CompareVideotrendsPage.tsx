import type { NativeRouteProps } from "./registry";
import { CopySection, PageFaq, PageShell, renderCopy, type PageFaq as FaqItem, type PageSection } from "./page-bits";

export function CompareVideotrendsPage({ content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as PageSection[];
  return (
    <PageShell config={config}>
      <header className="page-head">
        <h1>{content.h1}</h1>
        {content.heroText ? <p className="ss-lede">{renderCopy(content.heroText)}</p> : null}
      </header>
      {sections.map((section, index) => (
        <CopySection key={section.id} section={section} band={index % 2 === 0} />
      ))}
      <PageFaq items={(content.faq ?? []) as FaqItem[]} title="Compare questions" />
      <p className="ss-back">
        <a href="/">Check a public video</a>
      </p>
    </PageShell>
  );
}
