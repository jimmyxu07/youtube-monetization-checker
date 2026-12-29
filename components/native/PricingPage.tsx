import { Section } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageFaq, PageShell, Sections, renderCopy, type PageFaq as FaqItem, type PageSection } from "./page-bits";
import type { NativeRouteProps } from "./registry";

export function PricingPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  const sections = (content.sections ?? []) as PageSection[];
  const plans = sections.find((section) => section.id === "plans");
  const rest = sections.filter((section) => section.id !== "plans");
  return (
    <PageShell config={config}>
      <Section id="plans" title={content.h1} level={1}>
        {content.heroText ? <p>{renderCopy(content.heroText)}</p> : null}
        {plans?.body ? <p>{renderCopy(plans.body)}</p> : null}
        <ul className="plan-list">
          {(plans?.items ?? []).map((item) => (
            <li key={item.title}>
              <strong>{item.title}</strong>
              <span>{renderCopy(item.body ?? "")}</span>
            </li>
          ))}
        </ul>
        <p>{strings.salesClosed}</p>
        <p><a href="/">{strings.backToCheck}</a></p>
      </Section>
      <Sections sections={rest} toolHref="/" />
      <PageFaq items={(content.faq ?? []) as FaqItem[]} />
    </PageShell>
  );
}
