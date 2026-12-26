import { describe, expect, it } from 'vitest';

import { parseContactForm, valuesOf } from './schema.ts';
import { formOf, VALID } from './test-helpers.ts';

describe('parseContactForm', () => {
  it('accepts a complete form and trims text', () => {
    const result = parseContactForm(formOf({ ...VALID, name: '  Erika Muster  ' }));
    expect(result).toEqual({ ok: true, data: { ...VALID, name: 'Erika Muster' } });
  });

  it('allows an empty role', () => {
    expect(parseContactForm(formOf({ ...VALID, role: '' })).ok).toBe(true);
  });

  it.each([
    ['name', '', 'required'],
    ['name', 'x'.repeat(101), 'tooLong'],
    ['company', '   ', 'required'],
    ['email', '', 'required'],
    ['email', 'not-an-email', 'invalidEmail'],
    ['message', '', 'required'],
    ['message', 'kurz', 'tooShort'],
    ['message', 'x'.repeat(4001), 'tooLong'],
    ['consent', '', 'consentRequired'],
  ])('reports %s=%j as %s', (field, value, code) => {
    const result = parseContactForm(formOf({ ...VALID, [field]: value }));
    expect(result).toEqual({ ok: false, errors: { [field]: code } });
  });

  it('reports a missing checkbox (field absent from the post)', () => {
    const form = formOf(VALID);
    form.delete('consent');
    expect(parseContactForm(form)).toEqual({ ok: false, errors: { consent: 'consentRequired' } });
  });

  it('reports every failing field once', () => {
    const result = parseContactForm(formOf({}));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(
        ['company', 'consent', 'email', 'message', 'name'].sort(),
      );
    }
  });

  it('ignores file uploads posted under a text field name', () => {
    const form = formOf(VALID);
    form.set('name', new File(['x'], 'x.txt'));
    expect(parseContactForm(form)).toEqual({ ok: false, errors: { name: 'required' } });
  });
});

describe('valuesOf', () => {
  it('echoes the text fields without the consent flag', () => {
    expect(valuesOf(formOf(VALID))).toEqual({
      name: VALID.name,
      company: VALID.company,
      role: VALID.role,
      email: VALID.email,
      message: VALID.message,
    });
  });
});
