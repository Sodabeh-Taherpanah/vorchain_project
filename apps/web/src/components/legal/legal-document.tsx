import { useTranslations } from 'next-intl';
import { Fragment } from 'react';

import { Callout } from '@vorchain/ui/components/callout';
import { Container } from '@vorchain/ui/components/container';

interface LegalSection {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

/** Owner placeholder, e.g. `TODO(owner: Telefonnummer)`; `pnpm check:todo-owner` finds the same. */
const PLACEHOLDER = /(TODO\(owner:[^)]*\))/u;

/** Renders owner placeholders as visible `<mark>`s so none is overlooked before launch. */
function WithPlaceholders({ text }: { readonly text: string }) {
  return (
    <>
      {text.split(PLACEHOLDER).map((part, index) =>
        PLACEHOLDER.test(part) ? (
          <mark key={index} className="rounded bg-signal/20 px-1 text-foreground">
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * Long-form legal page (Impressum, Datenschutzerklärung): one `h1`, a draft notice, a table of
 * contents and anchored sections. Text lives in the message files under `namespace`, so both
 * locales stay in step (AGENTS.md §2.4).
 */
export function LegalDocument({ namespace }: { readonly namespace: 'legalNotice' | 'privacy' }) {
  const t = useTranslations(namespace);
  const sections = t.raw('sections') as readonly LegalSection[];
  return (
    <Container size="narrow" className="py-12 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {t('title')}
      </h1>
      <Callout tone="signal" className="mt-6">
        <WithPlaceholders text={t('draftNotice')} />
      </Callout>
      <nav aria-label={t('tocLabel')} className="mt-8">
        <p className="text-sm font-medium text-muted-foreground">{t('tocLabel')}</p>
        <ul className="mt-2 space-y-1">
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="underline underline-offset-4 hover:no-underline"
              >
                {section.heading}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={section.id} className="mt-10 scroll-mt-24">
          <h2 id={section.id} className="text-xl font-semibold tracking-tight">
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-3 max-w-prose leading-relaxed">
              <WithPlaceholders text={paragraph} />
            </p>
          ))}
        </section>
      ))}
    </Container>
  );
}
