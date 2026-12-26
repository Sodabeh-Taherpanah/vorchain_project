export function formOf(fields: Record<string, string>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return form;
}

export const VALID = {
  name: 'Erika Muster',
  company: 'Muster Metallbau GmbH',
  role: 'Disposition',
  email: 'erika@muster.example',
  message: 'Wir möchten unsere Liefertermine prüfen lassen.',
  consent: 'on',
};
