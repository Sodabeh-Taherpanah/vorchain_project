import type { MetadataRoute } from 'next';

import { siteEnv } from '@/lib/site-url.ts';

export const dynamic = 'force-static';

/** Allow everything on the production site; hide previews and local builds from search engines. */
export default function robots(): MetadataRoute.Robots {
  const { origin, indexable } = siteEnv();
  return indexable
    ? { rules: { userAgent: '*', allow: '/' }, sitemap: `${origin}/sitemap.xml` }
    : { rules: { userAgent: '*', disallow: '/' } };
}
