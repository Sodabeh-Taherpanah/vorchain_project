/**
 * Security headers (V-16, AGENTS.md §3). Plain TypeScript so a unit test can check them and
 * `next.config.ts` can import them.
 *
 * Why `'unsafe-inline'` for scripts and styles: pages are statically generated, so there is no
 * per-request nonce, and Next.js writes inline bootstrap scripts. Everything else is closed:
 * no `eval`, no foreign script hosts, no plugins, no framing, no form posts elsewhere.
 */

/**
 * Loopback hosts the "local model" mode may call (ADR-0018). No `[::1]`: CSP source syntax has no
 * IPv6 literals, so browsers reject the entry and log an error.
 */
const LOOPBACK = ['http://localhost:*', 'http://127.0.0.1:*'];

const BASE: Readonly<Record<string, readonly string[]>> = {
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'"],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:'],
  'font-src': ["'self'"],
  // The Web Worker is a same-origin script; `blob:` covers bundler-made workers.
  'worker-src': ["'self'", 'blob:'],
  'connect-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
};

function serialize(directives: Readonly<Record<string, readonly string[]>>): string {
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ');
}

/** CSP for every page except the demo: the page can only talk to its own origin. */
// No `upgrade-insecure-requests`: WebKit applies it to `http://localhost` too, so the page's own
// chunks and Web Worker were fetched over https and failed (CI run 46263822520). Hosting serves
// https and the HSTS header below keeps browsers on it, so the directive added nothing.
export const CSP_DEFAULT = serialize(BASE);

/**
 * CSP for `/demo`. The optional AI explanation (ADR-0018) may call a loopback model or an
 * `https:` provider the visitor typed in. That host is unknown at build time, so `https:` is
 * allowed here and nowhere else; the gateway still refuses anything but loopback or `https:`
 * without credentials, and no request happens before consent and a click (e2e `demo-ai`).
 */
export const CSP_DEMO = serialize({
  ...BASE,
  'connect-src': ["'self'", ...LOOPBACK, 'https:'],
});

const COMMON: readonly { key: string; value: string }[] = [
  // Browsers honour this over https only, so local http runs are unaffected. No
  // `includeSubDomains` or `preload`: both bind hosts this app does not serve and are slow to undo.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

/** Value for Next's `headers()`: the demo rule comes last so it overrides the default CSP. */
export function securityHeaders() {
  return [
    {
      source: '/:path*',
      headers: [...COMMON, { key: 'Content-Security-Policy', value: CSP_DEFAULT }],
    },
    {
      source: '/:locale(de|en)/demo',
      headers: [{ key: 'Content-Security-Policy', value: CSP_DEMO }],
    },
  ];
}
