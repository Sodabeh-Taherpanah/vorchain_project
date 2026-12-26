import { parseContactForm, valuesOf, type FieldErrors, type FormValues } from './schema.ts';
import type { MailTransport } from './transport.ts';
import { TransportError } from './transport.ts';

/** Why a submit failed as a whole (not a field); doubles as the i18n key `contact.status.<code>`. */
export type FormErrorCode = 'tooFast' | 'rateLimited' | 'sendFailed';

export type ContactState =
  | { readonly status: 'idle' }
  | { readonly status: 'success' }
  | {
      readonly status: 'error';
      readonly formError?: FormErrorCode;
      readonly fieldErrors?: FieldErrors;
      readonly values: FormValues;
    };

export interface SubmitDeps {
  readonly transport: MailTransport;
  readonly allow: (now: number) => boolean;
  readonly now: () => number;
  readonly to: string;
  readonly from: string;
  /** Receives event names and error codes only, never visitor input (privacy rule). */
  readonly log: (event: 'contact_submit_ok' | 'contact_submit_failed', code?: string) => void;
}

/** Real visitors need longer than this to fill five fields; scripts do not. */
export const MIN_FILL_MS = 3_000;
/** A form page left open longer than this is stale; the check then stops mattering. */
const STALE_MS = 24 * 60 * 60 * 1000;

const oneLine = (value: string) => value.replace(/[\r\n]+/gu, ' ');

function tooFast(form: FormData, now: number): boolean {
  const started = Number(form.get('startedAt'));
  // No JavaScript means no timestamp (the page is static): the other checks still apply.
  if (!Number.isFinite(started) || started <= 0) return false;
  const elapsed = now - started;
  return elapsed < MIN_FILL_MS && elapsed > -STALE_MS;
}

/**
 * Core of the contact Server Action, free of Next.js so it is unit-testable. Order matters:
 * honeypot, validation, fill time, rate limit, then send. Validation comes before the timing check
 * so a quick click on an empty form shows the field errors, not a confusing "too fast". A filled honeypot answers "success" so a
 * bot gets no signal to adapt to.
 */
export async function submitContact(form: FormData, deps: SubmitDeps): Promise<ContactState> {
  const now = deps.now();
  const values = valuesOf(form);

  const honeypot = form.get('website');
  if (typeof honeypot === 'string' && honeypot !== '') {
    deps.log('contact_submit_failed', 'honeypot');
    return { status: 'success' };
  }
  const parsed = parseContactForm(form);
  if (!parsed.ok) {
    deps.log('contact_submit_failed', 'invalid');
    return { status: 'error', fieldErrors: parsed.errors, values };
  }
  if (tooFast(form, now)) {
    deps.log('contact_submit_failed', 'too_fast');
    return { status: 'error', formError: 'tooFast', values };
  }
  if (!deps.allow(now)) {
    deps.log('contact_submit_failed', 'rate_limited');
    return { status: 'error', formError: 'rateLimited', values };
  }

  const { name, company, role, email, message } = parsed.data;
  try {
    await deps.transport.send({
      to: deps.to,
      from: deps.from,
      replyTo: email,
      subject: oneLine(`Engpass-Check: ${company} (${name})`),
      text: [
        `Name: ${oneLine(name)}`,
        `Company: ${oneLine(company)}`,
        `Role: ${oneLine(role)}`,
        `Email: ${email}`,
        '',
        message,
      ].join('\n'),
    });
  } catch (error) {
    deps.log('contact_submit_failed', error instanceof TransportError ? error.code : 'send_failed');
    return { status: 'error', formError: 'sendFailed', values };
  }
  deps.log('contact_submit_ok');
  return { status: 'success' };
}
