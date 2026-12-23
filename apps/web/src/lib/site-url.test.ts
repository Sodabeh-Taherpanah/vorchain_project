import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';

import { readSiteEnv } from './site-url.ts';

describe('readSiteEnv', () => {
  it('defaults to a local, non-indexable site', () => {
    expect(readSiteEnv({})).toEqual({ origin: 'http://localhost:3000', indexable: false });
  });

  it('treats empty strings (as .env.example and Docker pass them) as unset', () => {
    expect(readSiteEnv({ NEXT_PUBLIC_SITE_URL: '', NEXT_PUBLIC_SITE_ENV: '' })).toEqual({
      origin: 'http://localhost:3000',
      indexable: false,
    });
  });

  it('keeps only the origin, so a trailing slash or path cannot double up in URLs', () => {
    expect(readSiteEnv({ NEXT_PUBLIC_SITE_URL: 'https://vorchain.de/some/path/' }).origin).toBe(
      'https://vorchain.de',
    );
  });

  it('is indexable only when the environment is production', () => {
    expect(readSiteEnv({ NEXT_PUBLIC_SITE_ENV: 'production' }).indexable).toBe(true);
    expect(readSiteEnv({ NEXT_PUBLIC_SITE_ENV: 'preview' }).indexable).toBe(false);
  });

  it.each([
    { NEXT_PUBLIC_SITE_URL: 'not a url' },
    { NEXT_PUBLIC_SITE_URL: 'ftp://vorchain.de' },
    { NEXT_PUBLIC_SITE_ENV: 'staging' },
  ])('fails the build on %o', (env) => {
    expect(() => readSiteEnv(env)).toThrow(ZodError);
  });
});
