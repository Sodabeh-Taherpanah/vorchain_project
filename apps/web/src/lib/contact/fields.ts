/**
 * Field names and length limits of the contact form. Kept free of zod so the client form does not
 * ship it: zod probes `new Function` when a schema is built, which the CSP reports as a violation.
 */
export const FIELD_NAMES = ['name', 'company', 'role', 'email', 'message', 'consent'] as const;
export type FieldName = (typeof FIELD_NAMES)[number];

export const LIMITS = { name: 100, company: 120, role: 100, email: 254, message: 4000 } as const;
export const MESSAGE_MIN = 10;
