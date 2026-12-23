import { describe, expect, it } from 'vitest';

import { landingStructuredData, serializeJsonLd } from './structured-data.ts';

const input = {
  origin: 'https://vorchain.example',
  pageUrl: 'https://vorchain.example/en',
  locale: 'en',
  name: 'Vorchain',
  description: 'Shortage warnings',
  sameAs: ['https://github.com/example/vorchain'],
  faq: [
    { question: 'Q1?', answer: 'A1' },
    { question: 'Q2?', answer: 'A2' },
  ],
};

describe('landingStructuredData', () => {
  const graph = (landingStructuredData(input) as { '@graph': Record<string, unknown>[] })['@graph'];
  const byType = (type: string) => graph.find((node) => node['@type'] === type);

  it('contains Organization, SoftwareApplication and FAQPage', () => {
    expect(graph.map((node) => node['@type'])).toEqual([
      'Organization',
      'SoftwareApplication',
      'FAQPage',
    ]);
  });

  it('links the application to its publisher', () => {
    expect(byType('Organization')).toMatchObject({
      '@id': 'https://vorchain.example/#organization',
      name: 'Vorchain',
      sameAs: ['https://github.com/example/vorchain'],
    });
    expect(byType('SoftwareApplication')).toMatchObject({
      applicationCategory: 'BusinessApplication',
      inLanguage: 'en',
      publisher: { '@id': 'https://vorchain.example/#organization' },
    });
  });

  it('builds one Question per FAQ entry, in order', () => {
    expect(byType('FAQPage')).toMatchObject({
      mainEntity: [
        { '@type': 'Question', name: 'Q1?', acceptedAnswer: { '@type': 'Answer', text: 'A1' } },
        { '@type': 'Question', name: 'Q2?', acceptedAnswer: { '@type': 'Answer', text: 'A2' } },
      ],
    });
  });
});

describe('serializeJsonLd', () => {
  it('escapes < so text cannot close the script tag', () => {
    const json = serializeJsonLd({ text: '</script><script>alert(1)</script><!--' });
    expect(json).not.toContain('<');
    expect(JSON.parse(json)).toEqual({ text: '</script><script>alert(1)</script><!--' });
  });

  it('escapes the line and paragraph separators', () => {
    const json = serializeJsonLd({ text: 'a\u2028b\u2029c' });
    expect(json).not.toMatch(/[\u2028\u2029]/);
    expect(JSON.parse(json)).toEqual({ text: 'a\u2028b\u2029c' });
  });
});
