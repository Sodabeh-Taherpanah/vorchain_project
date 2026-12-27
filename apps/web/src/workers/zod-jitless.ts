/**
 * Must be the worker's first import. The worker script carries the page CSP (no `unsafe-eval`),
 * and zod probes `new Function` when a parser builds its object schemas at import time; the
 * browser reports that as a violation. The policy forces this mode anyway, so parsing is unchanged.
 */
import { z } from 'zod';

z.config({ jitless: true });
