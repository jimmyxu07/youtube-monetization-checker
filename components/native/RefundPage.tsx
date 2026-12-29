import type { NativeRouteProps } from "./registry";
import { CopySection, PageFaq, PageShell, renderCopy, type PageFaq as FaqItem, type PageSection } from "./page-bits";

export function RefundPage({ content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as PageSection[];
  return (
    <PageShell config={config} content={content}>
      {sections.map((section, index) => (
        <CopySection key={section.id} section={section} band={index % 2 === 0} />
      ))}
      <PageFaq items={(content.faq ?? []) as FaqItem[]} />
      <p className="ss-back">
        <a href="/contact/">Write about a charge</a>
      </p>
    </PageShell>
  );
}
