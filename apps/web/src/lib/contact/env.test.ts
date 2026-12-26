import { describe, expect, it } from 'vitest';

import { readMailEnv } from './env.ts';

const BREVO = {
  MAIL_TRANSPORT: 'brevo',
  BREVO_API_KEY: 'k',
  CONTACT_TO: 'team@vorchain.example',
  CONTACT_FROM: 'noreply@vorchain.example',
};

describe('readMailEnv', () => {
  it('defaults to the console transport, which sends nothing', () => {
    expect(readMailEnv({}).kind).toBe('console');
    expect(readMailEnv({ MAIL_TRANSPORT: '' }).kind).toBe('console');
  });

  it('accepts a complete brevo setup', () => {
    expect(readMailEnv(BREVO)).toEqual({
      kind: 'brevo',
      apiKey: 'k',
      to: 'team@vorchain.example',
      from: 'noreply@vorchain.example',
    });
  });

  it.each(['BREVO_API_KEY', 'CONTACT_TO', 'CONTACT_FROM'])('rejects brevo without %s', (key) => {
    expect(() => readMailEnv({ ...BREVO, [key]: '' })).toThrow();
  });

  it('rejects a malformed address and an unknown transport', () => {
    expect(() => readMailEnv({ ...BREVO, CONTACT_TO: 'nope' })).toThrow();
    expect(() => readMailEnv({ MAIL_TRANSPORT: 'smtp' })).toThrow();
  });

  it('accepts the memory transport for tests', () => {
    expect(readMailEnv({ MAIL_TRANSPORT: 'memory' }).kind).toBe('memory');
  });
});
