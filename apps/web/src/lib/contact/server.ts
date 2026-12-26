import { createHash, randomBytes } from 'node:crypto';

import { log } from '../log.ts';
import { readMailEnv } from './env.ts';
import { RateLimiter } from './rate-limit.ts';
import type { SubmitDeps } from './submit.ts';
import {
  BrevoTransport,
  ConsoleTransport,
  MemoryTransport,
  type MailTransport,
} from './transport.ts';

/** Per visitor: 5 requests per hour is far above real use and well below useful spam volume. */
const limiter = new RateLimiter(5, 60 * 60 * 1000);
// A random per-process salt: the raw IP never sits in memory as a key, and restarts forget it.
const salt = randomBytes(16);
const memory = new MemoryTransport();

const hashIp = (ip: string) => createHash('sha256').update(salt).update(ip).digest('hex');

function transportFor(env: ReturnType<typeof readMailEnv>): MailTransport {
  if (env.kind === 'brevo') return new BrevoTransport(env.apiKey);
  if (env.kind === 'memory') return memory;
  return new ConsoleTransport((fields) => {
    log('info', 'contact_mail_console', fields);
  });
}

/**
 * Real dependencies of the contact action. `ip` comes from the reverse proxy's forwarded header
 * (Coolify/Traefik, ADR-0006); it is hashed for the rate limiter and never logged.
 */
export function contactDeps(ip: string): SubmitDeps {
  const env = readMailEnv(process.env);
  const key = hashIp(ip);
  return {
    transport: transportFor(env),
    allow: (now) => limiter.allow(key, now),
    now: () => Date.now(),
    to: env.to,
    from: env.from,
    log: (event, code) => {
      log(
        event === 'contact_submit_ok' ? 'info' : 'warn',
        event,
        code === undefined ? {} : { code },
      );
    },
  };
}
