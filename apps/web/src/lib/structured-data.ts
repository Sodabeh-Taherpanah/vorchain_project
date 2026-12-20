/**
 * schema.org JSON-LD for the landing page (AGENTS.md §5 SEO). Pure builders: the page supplies the
 * localized text from the message catalog, so the structured data can never say something the
 * visible page does not.
 */

export interface FaqEntry {
  readonly question: string;
  readonly answer: string;
}

export interface LandingStructuredDataInput {
  readonly origin: string;
  readonly pageUrl: string;
  readonly locale: string;
  readonly name: string;
  readonly description: string;
  readonly sameAs: readonly string[];
  readonly faq: readonly FaqEntry[];
}

/** `Organization`, `SoftwareApplication` and `FAQPage` as one `@graph`. */
export function landingStructuredData(input: LandingStructuredDataInput): object {
  const organizationId = `${input.origin}/#organization`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: input.name,
        url: input.origin,
        sameAs: input.sameAs,
      },
      {
        '@type': 'SoftwareApplication',
        name: input.name,
        url: input.pageUrl,
        description: input.description,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web browser',
        inLanguage: input.locale,
        publisher: { '@id': organizationId },
      },
      {
        '@type': 'FAQPage',
        url: input.pageUrl,
        inLanguage: input.locale,
        mainEntity: input.faq.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ],
  };
}

/**
 * Serializes JSON-LD for an inline `<script>`. `<` is escaped so no text can close the tag
 * (`</script>`) or open a comment; U+2028/2029 are escaped because they break older JS parsers.
 */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data)
    .replaceAll('<', String.raw`\u003c`)
    .replaceAll('\u2028', String.raw`\u2028`)
    .replaceAll('\u2029', String.raw`\u2029`);
}
