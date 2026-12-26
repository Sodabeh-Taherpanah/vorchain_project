import { describe, expect, it, vi } from 'vitest';

import {
  BrevoTransport,
  ConsoleTransport,
  MemoryTransport,
  TransportError,
  type MailMessage,
} from './transport.ts';

const MAIL: MailMessage = {
  to: 'team@vorchain.example',
  from: 'noreply@vorchain.example',
  replyTo: 'erika@muster.example',
  subject: 'Engpass-Check: Muster',
  text: 'Hallo Welt',
};

describe('MemoryTransport', () => {
  it('keeps what was sent', async () => {
    const transport = new MemoryTransport();
    await transport.send(MAIL);
    expect(transport.sent).toEqual([MAIL]);
  });
});

describe('ConsoleTransport', () => {
  it('reports only the size, never the text', async () => {
    const write = vi.fn();
    await new ConsoleTransport(write).send(MAIL);
    expect(write).toHaveBeenCalledWith({ chars: 10 });
    expect(JSON.stringify(write.mock.calls)).not.toContain('Hallo');
  });
});

describe('BrevoTransport', () => {
  it('posts the mail to the Brevo API with the key in a header', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(new Response('{}', { status: 201 })));
    await new BrevoTransport('secret-key', fetchImpl).send(MAIL);

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ 'api-key': 'secret-key' });
    expect(JSON.parse(init.body as string)).toEqual({
      sender: { email: MAIL.from },
      to: [{ email: MAIL.to }],
      replyTo: { email: MAIL.replyTo },
      subject: MAIL.subject,
      textContent: MAIL.text,
    });
  });

  it('turns an error status into a code without the response body', async () => {
    const fetchImpl = vi.fn(() =>
      Promise.resolve(new Response('echo: Hallo Welt', { status: 401 })),
    );
    const send = new BrevoTransport('k', fetchImpl).send(MAIL);
    await expect(send).rejects.toMatchObject({ code: 'brevo_401' });
    await expect(send).rejects.toBeInstanceOf(TransportError);
    await expect(send).rejects.not.toHaveProperty('message', expect.stringContaining('Hallo'));
  });

  it('turns a network failure into a code', async () => {
    const fetchImpl = vi.fn(() => Promise.reject(new Error('ECONNRESET to erika@muster.example')));
    const send = new BrevoTransport('k', fetchImpl).send(MAIL);
    await expect(send).rejects.toMatchObject({ code: 'brevo_unreachable' });
  });
});
