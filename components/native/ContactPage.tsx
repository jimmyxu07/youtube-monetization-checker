import { Section } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import { ContactForm } from "./ContactForm";
import type { NativeRouteProps } from "./registry";
import { CopySection, PageShell, renderCopy, type PageSection } from "./page-bits";

export function ContactPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  const sections = (content.sections ?? []) as PageSection[];
  const include = sections.find((section) => section.id === "what-to-write");
  return (
    <PageShell config={config}>
      <header className="page-head">
        <h1>{content.h1}</h1>
        {content.heroText ? <p className="ss-lede">{renderCopy(content.heroText)}</p> : null}
      </header>
      {sections.map((section, index) =>
        section.id === "what-to-write" ? (
          <Section
            key={section.id}
            id={section.id}
            title={section.title}
            aside={
              include ? (
                <div className="include-card">
                  {include.body ? <p>{renderCopy(include.body)}</p> : null}
                </div>
              ) : undefined
            }
          >
            <ContactForm strings={strings} />
          </Section>
        ) : (
          <CopySection key={section.id} section={section} band={index % 2 === 0} />
        ),
      )}
    </PageShell>
  );
}
