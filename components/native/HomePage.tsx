import { HeroTool } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageFaq, PageShell, Sections, type PageFaq as FaqItem, type PageSection } from "./page-bits";
import { PublicCheckTool } from "./PublicCheckTool";
import type { NativeRouteProps } from "./registry";

export function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  return (
    <PageShell config={config}>
      <HeroTool id="check" title={content.h1}>
        <PublicCheckTool strings={strings} />
      </HeroTool>
      <Sections sections={(content.sections ?? []) as PageSection[]} toolHref="#check" />
      <PageFaq items={(content.faq ?? []) as FaqItem[]} />
    </PageShell>
  );
}
