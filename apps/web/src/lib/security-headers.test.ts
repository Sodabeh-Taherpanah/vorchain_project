import { describe, expect, it } from 'vitest';

import { CSP_DEFAULT, CSP_DEMO, securityHeaders } from './security-headers';

const directive = (csp: string, name: string) =>
  csp
    .split('; ')
    .find((part) => part.startsWith(`${name} `))
    ?.slice(name.length + 1);

describe('content security policy', () => {
  it('lets ordinary pages talk to their own origin only', () => {
    expect(directive(CSP_DEFAULT, 'connect-src')).toBe("'self'");
  });

  it('allows loopback and https model hosts on the demo only', () => {
    const connect = directive(CSP_DEMO, 'connect-src');
    expect(connect).toContain('http://localhost:*');
    expect(connect).toContain('https:');
    expect(connect).not.toContain('http:;');
    expect(CSP_DEFAULT).not.toContain('https:');
  });

  it.each([CSP_DEFAULT, CSP_DEMO])('closes plugins, framing, eval and foreign bases', (csp) => {
    expect(directive(csp, 'object-src')).toBe("'none'");
    expect(directive(csp, 'frame-ancestors')).toBe("'none'");
    expect(directive(csp, 'base-uri')).toBe("'self'");
    expect(directive(csp, 'form-action')).toBe("'self'");
    expect(directive(csp, 'script-src')).not.toContain('unsafe-eval');
    expect(directive(csp, 'default-src')).toBe("'self'");
  });

  it.each([CSP_DEFAULT, CSP_DEMO])(
    'does not upgrade requests (breaks http://localhost in WebKit)',
    (csp) => {
      expect(csp).not.toContain('upgrade-insecure-requests');
    },
  );

  it('sends HSTS on every route without binding subdomains', () => {
    const [all] = securityHeaders();
    expect(all?.headers).toContainEqual({
      key: 'Strict-Transport-Security',
      value: 'max-age=31536000',
    });
  });

  it('puts the demo rule after the catch-all so it wins', () => {
    const rules = securityHeaders();
    expect(rules.map((rule) => rule.source)).toEqual(['/:path*', '/:locale(de|en)/demo']);
  });
});
