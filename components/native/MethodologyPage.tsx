import type { NativeRouteProps } from "./registry";
import { CopySection, PageFaq, PageShell, type PageFaq as FaqItem, type PageSection } from "./page-bits";

export function MethodologyPage({ content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as PageSection[];
  const ctas = (content.ctas ?? []) as { label: string; href: string; primary?: boolean }[];
  return (
    <PageShell config={config} content={content}>
      {sections.map((section, index) => (
        <CopySection key={section.id} section={section} band={index % 2 === 0} />
      ))}
      <PageFaq items={(content.faq ?? []) as FaqItem[]} title="Method questions" />
      {ctas.length > 0 ? (
        <p className="ss-back">
          {ctas.map((cta) => (
            <a key={cta.href + cta.label} href={cta.href}>{cta.label}</a>
          ))}
        </p>
      ) : null}
    </PageShell>
  );
}
