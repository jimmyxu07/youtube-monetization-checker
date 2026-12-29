import { PageFaq, PageHead, PageShell, Sections, type PageFaq as FaqItem, type PageSection } from "./page-bits";
import type { NativeRouteProps } from "./registry";

export function CompareVideotrendsPage({ content, config }: NativeRouteProps) {
  return (
    <PageShell config={config}>
      <PageHead title={content.h1} text={content.heroText} />
      <Sections sections={(content.sections ?? []) as PageSection[]} toolHref="/" />
      <PageFaq items={(content.faq ?? []) as FaqItem[]} />
    </PageShell>
  );
}
