import { Section } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import { ContactForm } from "./ContactForm";
import { PageFaq, PageShell, Sections, renderCopy, type PageFaq as FaqItem, type PageSection } from "./page-bits";
import type { NativeRouteProps } from "./registry";

export function ContactPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  return (
    <PageShell config={config}>
      <Section id="write" title={content.h1} level={1}>
        {content.heroText ? <p>{renderCopy(content.heroText)}</p> : null}
        <ContactForm strings={strings} />
      </Section>
      <Sections sections={(content.sections ?? []) as PageSection[]} toolHref="/" />
      <PageFaq items={(content.faq ?? []) as FaqItem[]} />
    </PageShell>
  );
}
