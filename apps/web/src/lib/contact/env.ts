import { z } from 'zod';

const address = z.email();

const envSchema = z.discriminatedUnion('MAIL_TRANSPORT', [
  z.object({
    MAIL_TRANSPORT: z.literal('brevo'),
    BREVO_API_KEY: z.string().min(1),
    CONTACT_TO: address,
    CONTACT_FROM: address,
  }),
  z.object({
    MAIL_TRANSPORT: z.enum(['console', 'memory']),
    CONTACT_TO: address.default('contact@vorchain.invalid'),
    CONTACT_FROM: address.default('noreply@vorchain.invalid'),
  }),
]);

export type MailEnv =
  | { readonly kind: 'brevo'; readonly apiKey: string; readonly to: string; readonly from: string }
  | { readonly kind: 'console' | 'memory'; readonly to: string; readonly from: string };

/**
 * Reads the contact-form mail settings (zod at the boundary). Unset or empty values count as
 * missing; the transport defaults to `console`, which sends nothing.
 *
 * @throws z.ZodError when `brevo` lacks its key or addresses, or a value is malformed. `next.config.ts`
 * calls this during the production build, so a broken deploy fails its build, not a visitor's request.
 */
export function readMailEnv(env: Readonly<Record<string, string | undefined>>): MailEnv {
  const clean = (key: string) => (env[key] === '' ? undefined : env[key]);
  const parsed = envSchema.parse({
    MAIL_TRANSPORT: clean('MAIL_TRANSPORT') ?? 'console',
    BREVO_API_KEY: clean('BREVO_API_KEY'),
    CONTACT_TO: clean('CONTACT_TO'),
    CONTACT_FROM: clean('CONTACT_FROM'),
  });
  return parsed.MAIL_TRANSPORT === 'brevo'
    ? {
        kind: 'brevo',
        apiKey: parsed.BREVO_API_KEY,
        to: parsed.CONTACT_TO,
        from: parsed.CONTACT_FROM,
      }
    : { kind: parsed.MAIL_TRANSPORT, to: parsed.CONTACT_TO, from: parsed.CONTACT_FROM };
}
