import { Section } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import { ContactForm } from "./ContactForm";
import type { NativeRouteProps } from "./registry";
import { CopySection, ItemList, PageShell, renderCopy, type PageSection } from "./page-bits";

export function ContactPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  const sections = (content.sections ?? []) as PageSection[];
  const include = sections.find((section) => section.id === "what-to-write");
  return (
    <PageShell config={config} content={content}>
      {sections.map((section, index) =>
        section.id === "what-to-write" ? (
          <Section key={section.id} id={section.id} title={section.title}>
            {include?.body ? <p className="include-lead">{renderCopy(include.body)}</p> : null}
            <div className="write-pair">
              <ContactForm strings={strings} />
              {include?.items?.length ? <ItemList items={include.items} /> : null}
            </div>
          </Section>
        ) : (
          <CopySection key={section.id} section={section} band={index % 2 === 0} />
        ),
      )}
    </PageShell>
  );
}
