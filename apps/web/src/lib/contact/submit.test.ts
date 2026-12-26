import { describe, expect, it, vi } from 'vitest';

import { MIN_FILL_MS, submitContact, type SubmitDeps } from './submit.ts';
import { formOf, VALID } from './test-helpers.ts';
import { MemoryTransport, TransportError, type MailTransport } from './transport.ts';

const NOW = 1_800_000_000_000;

function setup(overrides: Partial<SubmitDeps> = {}) {
  const transport = new MemoryTransport();
  const log = vi.fn();
  const deps: SubmitDeps = {
    transport,
    allow: () => true,
    now: () => NOW,
    to: 'team@vorchain.example',
    from: 'noreply@vorchain.example',
    log,
    ...overrides,
  };
  return { transport, log, deps };
}

describe('submitContact', () => {
  it('sends a valid request with the visitor as reply-to and logs success without data', async () => {
    const { transport, log, deps } = setup();
    const state = await submitContact(formOf(VALID), deps);

    expect(state).toEqual({ status: 'success' });
    expect(transport.sent).toHaveLength(1);
    expect(transport.sent[0]).toMatchObject({
      to: 'team@vorchain.example',
      replyTo: VALID.email,
      subject: 'Engpass-Check: Muster Metallbau GmbH (Erika Muster)',
    });
    expect(transport.sent[0]?.text).toContain(VALID.message);
    expect(log).toHaveBeenCalledExactlyOnceWith('contact_submit_ok');
  });

  it('keeps a header-injection attempt out of the subject', async () => {
    const { transport, deps } = setup();
    await submitContact(formOf({ ...VALID, company: 'Evil\r\nBcc: x@evil.example' }), deps);
    expect(transport.sent[0]?.subject).not.toMatch(/[\r\n]/u);
  });

  it('answers a filled honeypot with success but sends nothing', async () => {
    const { transport, log, deps } = setup();
    const state = await submitContact(formOf({ ...VALID, website: 'http://spam.example' }), deps);
    expect(state).toEqual({ status: 'success' });
    expect(transport.sent).toHaveLength(0);
    expect(log).toHaveBeenCalledWith('contact_submit_failed', 'honeypot');
  });

  it('rejects a form filled faster than a human can', async () => {
    const { transport, deps } = setup();
    const state = await submitContact(formOf({ ...VALID, startedAt: String(NOW - 500) }), deps);
    expect(state).toMatchObject({ status: 'error', formError: 'tooFast' });
    expect(transport.sent).toHaveLength(0);
  });

  it('shows field errors, not "too fast", for a quick click on an invalid form', async () => {
    const { deps } = setup();
    const state = await submitContact(formOf({ startedAt: String(NOW - 100) }), deps);
    expect(state).toMatchObject({ status: 'error', fieldErrors: { name: 'required' } });
  });

  it('accepts a form filled slowly enough, and one without a timestamp (no JavaScript)', async () => {
    const slow = setup();
    const slowState = await submitContact(
      formOf({ ...VALID, startedAt: String(NOW - MIN_FILL_MS) }),
      slow.deps,
    );
    expect(slowState.status).toBe('success');

    const noScript = setup();
    expect((await submitContact(formOf(VALID), noScript.deps)).status).toBe('success');
  });

  it('returns field errors and the typed values for an invalid form', async () => {
    const { transport, log, deps } = setup();
    const state = await submitContact(formOf({ ...VALID, email: 'bad' }), deps);
    expect(state).toMatchObject({
      status: 'error',
      fieldErrors: { email: 'invalidEmail' },
      values: { email: 'bad', name: VALID.name },
    });
    expect(transport.sent).toHaveLength(0);
    expect(log).toHaveBeenCalledWith('contact_submit_failed', 'invalid');
  });

  it('stops visitors over the rate limit before sending', async () => {
    const { transport, deps } = setup({ allow: () => false });
    const state = await submitContact(formOf(VALID), deps);
    expect(state).toMatchObject({ status: 'error', formError: 'rateLimited' });
    expect(transport.sent).toHaveLength(0);
  });

  it('does not spend rate-limit budget on invalid forms', async () => {
    const allow = vi.fn(() => true);
    const { deps } = setup({ allow });
    await submitContact(formOf({ ...VALID, name: '' }), deps);
    expect(allow).not.toHaveBeenCalled();
  });

  it('reports a transport failure with its code only', async () => {
    const failing: MailTransport = {
      send: () => Promise.reject(new TransportError('brevo_503')),
    };
    const { log, deps } = setup({ transport: failing });
    const state = await submitContact(formOf(VALID), deps);
    expect(state).toMatchObject({ status: 'error', formError: 'sendFailed' });
    expect(log).toHaveBeenCalledWith('contact_submit_failed', 'brevo_503');
    expect(JSON.stringify(log.mock.calls)).not.toContain(VALID.email);
  });

  it('uses a generic code for an unexpected transport error', async () => {
    const failing: MailTransport = { send: () => Promise.reject(new Error(VALID.email)) };
    const { log, deps } = setup({ transport: failing });
    await submitContact(formOf(VALID), deps);
    expect(log).toHaveBeenCalledWith('contact_submit_failed', 'send_failed');
  });
});
