import type { NativeRouteProps } from "./registry";
import { CopySection, PageFaq, PageShell, renderCopy, type PageFaq as FaqItem, type PageSection } from "./page-bits";

export function CookiesPage({ content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as PageSection[];
  return (
    <PageShell config={config} content={content}>
      {sections.map((section, index) => (
        <CopySection key={section.id} section={section} band={index % 2 === 1} />
      ))}
      <PageFaq items={(content.faq ?? []) as FaqItem[]} />
    </PageShell>
  );
}
