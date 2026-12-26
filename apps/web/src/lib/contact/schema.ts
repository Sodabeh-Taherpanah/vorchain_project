import { z } from 'zod';

/** Error codes double as i18n keys under `contact.errors` (AGENTS.md §5: errors are i18n keys). */
export type FieldErrorCode =
  'required' | 'tooLong' | 'tooShort' | 'invalidEmail' | 'consentRequired';

export const FIELD_NAMES = ['name', 'company', 'role', 'email', 'message', 'consent'] as const;
export type FieldName = (typeof FIELD_NAMES)[number];

export const LIMITS = { name: 100, company: 120, role: 100, email: 254, message: 4000 } as const;
export const MESSAGE_MIN = 10;

const text = (max: number) => z.string().trim().min(1, 'required').max(max, 'tooLong');

/**
 * One schema for browser hints and the Server Action, so both always agree. Messages are error
 * codes, not prose; the form translates them.
 */
export const contactSchema = z.object({
  name: text(LIMITS.name),
  company: text(LIMITS.company),
  role: z.string().trim().max(LIMITS.role, 'tooLong'),
  email: z
    .string()
    .trim()
    .min(1, 'required')
    .max(LIMITS.email, 'tooLong')
    .pipe(z.email('invalidEmail')),
  message: z
    .string()
    .trim()
    .min(1, 'required')
    .pipe(z.string().min(MESSAGE_MIN, 'tooShort'))
    .pipe(z.string().max(LIMITS.message, 'tooLong')),
  // A checked checkbox posts "on"; unchecked posts nothing.
  consent: z.literal('on', 'consentRequired'),
});

export type ContactInput = z.infer<typeof contactSchema>;
export type FieldErrors = Partial<Record<FieldName, FieldErrorCode>>;

/** Text values of the visitor's input, echoed back so a failed submit loses nothing. */
export type FormValues = Partial<Record<Exclude<FieldName, 'consent'>, string>>;

export type ParseResult =
  | { readonly ok: true; readonly data: ContactInput }
  | { readonly ok: false; readonly errors: FieldErrors };

const str = (form: FormData, key: string): string => {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
};

/** Reads the posted fields (ignores honeypot and timing fields) and validates them. */
export function parseContactForm(form: FormData): ParseResult {
  const raw = Object.fromEntries(FIELD_NAMES.map((name) => [name, str(form, name)]));
  const result = contactSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as FieldName;
    // Keep the first problem per field: one hint at a time is easier to act on.
    errors[field] ??= issue.message as FieldErrorCode;
  }
  return { ok: false, errors };
}

export function valuesOf(form: FormData): FormValues {
  return {
    name: str(form, 'name'),
    company: str(form, 'company'),
    role: str(form, 'role'),
    email: str(form, 'email'),
    message: str(form, 'message'),
  };
}
