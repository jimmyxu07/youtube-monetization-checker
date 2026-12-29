import { Closing, HeroTool } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import { CopySection, PageFaq, PageShell, type PageFaq as FaqItem, type PageSection } from "./page-bits";
import { PublicCheckTool } from "./PublicCheckTool";
import type { NativeRouteProps } from "./registry";

export function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  const sections = (content.sections ?? []) as PageSection[];
  return (
    <PageShell config={config}>
      <HeroTool id="check" title={content.h1}>
        <PublicCheckTool strings={strings} />
      </HeroTool>
      {sections.map((section, index) => (
        <CopySection key={section.id} section={section} band={index % 2 === 1} />
      ))}
      <PageFaq items={(content.faq ?? []) as FaqItem[]} />
      <Closing
        id="again"
        title="Check another video"
        line="Paste the next public video link and read the three rows again."
        action={<a className="ss-button" href="#check">{strings.check}</a>}
      />
    </PageShell>
  );
}
