'use client';

import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useRef, type ReactNode } from 'react';

import { Button } from '@vorchain/ui/components/button';
import { Callout } from '@vorchain/ui/components/callout';

import { Link } from '@/i18n/navigation.ts';
import { track } from '@/lib/analytics.ts';
import { LIMITS, MESSAGE_MIN, type FieldName } from '@/lib/contact/schema.ts';
import type { ContactState } from '@/lib/contact/submit.ts';

type Action = (previous: ContactState, form: FormData) => Promise<ContactState>;

const CONTROL =
  'mt-1.5 block w-full rounded-lg border border-input bg-background px-3 py-2 text-base ' +
  'aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

interface FieldProps {
  readonly name: FieldName;
  readonly label: string;
  readonly error: string | undefined;
  readonly hint?: string;
  readonly children: (aria: Record<string, string | boolean | undefined>) => ReactNode;
}

/** Label, control, optional hint and error, wired together with `aria-describedby`. */
function Field({ name, label, error, hint, children }: FieldProps) {
  const hintId = `${name}-hint`;
  const errorId = `${name}-error`;
  const describedBy = [hint === undefined ? null : hintId, error === undefined ? null : errorId]
    .filter(Boolean)
    .join(' ');
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id: name,
        name,
        'aria-invalid': error === undefined ? undefined : true,
        'aria-describedby': describedBy === '' ? undefined : describedBy,
      })}
      {hint === undefined ? null : (
        <p id={hintId} className="mt-1 text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error === undefined ? null : (
        <p id={errorId} className="mt-1 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Contact form for the shortage-check request. It posts to a Server Action, so it also works with
 * JavaScript off; with JavaScript, `useActionState` adds pending, error and success states and
 * moves focus to the first problem.
 */
export function ContactForm({ action }: { readonly action: Action }) {
  const t = useTranslations('contact');
  const [state, formAction, pending] = useActionState(action, { status: 'idle' } as ContactState);
  // The page is static, so the start time is stamped in the browser (fill-time check, see submit.ts).
  const startedAtRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (startedAtRef.current) startedAtRef.current.value = String(Date.now());
  }, []);

  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  // Funnel step 3 (name only, never the form's content). Skipped without JavaScript.
  useEffect(() => {
    if (state.status === 'success') track('contact_submitted');
  }, [state.status]);
  useEffect(() => {
    if (state.status !== 'error') return;
    const firstInvalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (firstInvalid ?? alertRef.current)?.focus();
  }, [state]);

  if (state.status === 'success') {
    return (
      <Callout tone="ok" title={t('status.successTitle')} className="mt-8">
        <p role="status">{t('status.successBody')}</p>
      </Callout>
    );
  }

  const errors = state.status === 'error' ? (state.fieldErrors ?? {}) : {};
  const values = state.status === 'error' ? state.values : {};
  const message = (name: FieldName) => {
    const code = errors[name];
    return code === undefined ? undefined : t(`errors.${code}`);
  };

  return (
    // noValidate: browser messages are not localized to the site; the server schema is the single
    // source of truth. `required` still informs assistive technology.
    <form ref={formRef} action={formAction} noValidate className="mt-8 space-y-6">
      {state.status === 'error' && state.formError !== undefined ? (
        <div ref={alertRef} tabIndex={-1} role="alert" className="outline-none">
          <Callout tone="critical" title={t('status.errorTitle')}>
            {t(`status.${state.formError}`)}
          </Callout>
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground">{t('requiredHint')}</p>

      <Field name="name" label={t('fields.name')} error={message('name')}>
        {(aria) => (
          <input
            {...aria}
            type="text"
            autoComplete="name"
            required
            maxLength={LIMITS.name}
            defaultValue={values.name}
            className={CONTROL}
          />
        )}
      </Field>
      <Field name="company" label={t('fields.company')} error={message('company')}>
        {(aria) => (
          <input
            {...aria}
            type="text"
            autoComplete="organization"
            required
            maxLength={LIMITS.company}
            defaultValue={values.company}
            className={CONTROL}
          />
        )}
      </Field>
      <Field name="role" label={t('fields.role')} error={message('role')}>
        {(aria) => (
          <input
            {...aria}
            type="text"
            autoComplete="organization-title"
            maxLength={LIMITS.role}
            defaultValue={values.role}
            className={CONTROL}
          />
        )}
      </Field>
      <Field name="email" label={t('fields.email')} error={message('email')}>
        {(aria) => (
          <input
            {...aria}
            type="email"
            autoComplete="email"
            required
            maxLength={LIMITS.email}
            defaultValue={values.email}
            className={CONTROL}
          />
        )}
      </Field>
      <Field
        name="message"
        label={t('fields.message')}
        hint={t('fields.messageHint')}
        error={message('message')}
      >
        {(aria) => (
          <textarea
            {...aria}
            rows={6}
            required
            minLength={MESSAGE_MIN}
            maxLength={LIMITS.message}
            defaultValue={values.message}
            className={CONTROL}
          />
        )}
      </Field>

      <div>
        <div className="flex items-start gap-3">
          <input
            id="consent"
            name="consent"
            type="checkbox"
            required
            aria-invalid={errors.consent === undefined ? undefined : true}
            aria-describedby={errors.consent === undefined ? undefined : 'consent-error'}
            className="mt-1 size-4 shrink-0 accent-primary"
          />
          <label htmlFor="consent" className="text-sm">
            {t.rich('consent', {
              link: (chunks) => (
                <Link href="/datenschutz" className="underline underline-offset-4">
                  {chunks}
                </Link>
              ),
            })}
          </label>
        </div>
        {errors.consent === undefined ? null : (
          <p id="consent-error" className="mt-1 text-sm font-medium text-destructive">
            {message('consent')}
          </p>
        )}
      </div>

      {/* Honeypot: invisible to people and assistive tech, tempting to form-filling scripts. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">{t('fields.website')}</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input ref={startedAtRef} type="hidden" name="startedAt" defaultValue="" />

      <Button type="submit" size="lg" disabled={pending} aria-disabled={pending}>
        {pending ? t('sending') : t('submit')}
      </Button>
    </form>
  );
}
