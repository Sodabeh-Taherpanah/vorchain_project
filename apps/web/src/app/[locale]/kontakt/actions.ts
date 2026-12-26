'use server';

import { headers } from 'next/headers';

import { contactDeps } from '@/lib/contact/server.ts';
import { submitContact, type ContactState } from '@/lib/contact/submit.ts';

/** Server Action behind the contact form; works as a plain form POST without JavaScript. */
export async function sendContact(_previous: ContactState, form: FormData): Promise<ContactState> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded ?? requestHeaders.get('x-real-ip') ?? 'unknown';
  return submitContact(form, contactDeps(ip));
}
