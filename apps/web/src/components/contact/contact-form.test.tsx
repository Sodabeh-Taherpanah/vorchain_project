import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import type { ContactState } from '@/lib/contact/submit.ts';
import { track } from '@/lib/analytics.ts';
import { ContactForm } from './contact-form.tsx';

vi.mock('@/lib/analytics.ts', () => ({ track: vi.fn() }));

const catalogs = { de, en } as const;

function renderForm(
  action: (prev: ContactState, form: FormData) => Promise<ContactState>,
  locale: 'de' | 'en' = 'de',
) {
  return render(
    <NextIntlClientProvider locale={locale} messages={catalogs[locale]}>
      <ContactForm action={action} />
    </NextIntlClientProvider>,
  );
}

const errorState: ContactState = {
  status: 'error',
  fieldErrors: { email: 'invalidEmail', consent: 'consentRequired' },
  values: { name: 'Erika', email: 'bad' },
};

describe('ContactForm', () => {
  it('labels every field and links the consent text to the privacy policy', () => {
    renderForm(() => Promise.resolve({ status: 'idle' }));
    for (const label of [
      'Name',
      'Unternehmen',
      'Funktion (optional)',
      'E-Mail',
      'Ihre Nachricht',
    ]) {
      expect(screen.getByLabelText(label)).toBeDefined();
    }
    expect(screen.getByRole('link', { name: 'Datenschutzerklärung' }).getAttribute('href')).toBe(
      '/de/datenschutz',
    );
  });

  it('hides the honeypot from assistive technology and keyboard', () => {
    const { container } = renderForm(() => Promise.resolve({ status: 'idle' }));
    const honeypot = container.querySelector('#website');
    expect(honeypot?.getAttribute('tabindex')).toBe('-1');
    expect(honeypot?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('shows localized field errors tied to their fields and focuses the first one', async () => {
    const user = userEvent.setup();
    renderForm(() => Promise.resolve(errorState));
    await user.click(screen.getByRole('button', { name: 'Anfrage senden' }));

    const email = await screen.findByLabelText('E-Mail');
    await waitFor(() => {
      expect(email.getAttribute('aria-invalid')).toBe('true');
    });
    const errorId = email.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(errorId)?.textContent).toBe(de.contact.errors.invalidEmail);
    expect(document.activeElement).toBe(email);
    // The typed values survive the round trip.
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Erika');
  });

  it('shows an alert for a whole-form error', async () => {
    const user = userEvent.setup();
    renderForm(() => Promise.resolve({ status: 'error', formError: 'rateLimited', values: {} }));
    await user.click(screen.getByRole('button', { name: 'Anfrage senden' }));
    expect((await screen.findByRole('alert')).textContent).toContain(de.contact.status.rateLimited);
    expect(track).not.toHaveBeenCalled();
  });

  it('replaces the form with a confirmation after success', async () => {
    const user = userEvent.setup();
    const action = vi.fn(() => Promise.resolve({ status: 'success' } as ContactState));
    renderForm(action, 'en');
    await user.click(screen.getByRole('button', { name: 'Send request' }));
    expect((await screen.findByRole('status')).textContent).toBe(en.contact.status.successBody);
    expect(screen.queryByRole('button', { name: 'Send request' })).toBeNull();
    expect(track).toHaveBeenCalledExactlyOnceWith('contact_submitted');
  });
});
