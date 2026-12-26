export interface MailMessage {
  readonly to: string;
  readonly from: string;
  readonly replyTo: string;
  readonly subject: string;
  readonly text: string;
}

/** Sends one mail. Implementations throw `TransportError` with a safe code on failure. */
export interface MailTransport {
  send(message: MailMessage): Promise<void>;
}

/** Carries a short machine code only: provider responses can echo visitor data, so never forward them. */
export class TransportError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = 'TransportError';
  }
}

/** Keeps mails in memory; used by tests and e2e runs (`MAIL_TRANSPORT=memory`). */
export class MemoryTransport implements MailTransport {
  readonly sent: MailMessage[] = [];
  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}

/** Local default: proves the flow without sending. Logs sizes only, never the visitor's words. */
export class ConsoleTransport implements MailTransport {
  constructor(private readonly write: (fields: { chars: number }) => void) {}
  send(message: MailMessage): Promise<void> {
    this.write({ chars: message.text.length });
    return Promise.resolve();
  }
}

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 10_000;

/** Brevo transactional email over plain `fetch` (no SDK, so no extra dependency). */
export class BrevoTransport implements MailTransport {
  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async send(message: MailMessage): Promise<void> {
    let response: Response;
    try {
      response = await this.fetchImpl(BREVO_URL, {
        method: 'POST',
        headers: {
          'api-key': this.apiKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { email: message.from },
          to: [{ email: message.to }],
          replyTo: { email: message.replyTo },
          subject: message.subject,
          textContent: message.text,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new TransportError('brevo_unreachable');
    }
    if (!response.ok) throw new TransportError(`brevo_${String(response.status)}`);
  }
}
