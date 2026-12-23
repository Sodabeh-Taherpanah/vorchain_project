import { serializeJsonLd } from '@/lib/structured-data.ts';

/**
 * Inline `application/ld+json`. The browser never executes it, so the strict CSP does not block
 * it; the serializer escapes `<` so no text can break out of the tag.
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
