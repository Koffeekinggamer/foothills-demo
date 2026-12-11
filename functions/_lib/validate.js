const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function clip(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function isEmail(value) {
  const email = clip(value, 200);
  return EMAIL.test(email) ? email : '';
}

export function honeypotTripped(body) {
  return clip(body?.company_website, 200) !== '';
}

function phone(value) {
  const raw = clip(value, 40);
  if (!raw) return { ok: true, phone: '' };
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return { ok: false, error: 'Enter a phone number we can call, or leave it blank.' };
  return { ok: true, phone: raw };
}

/**
 * @param {'contact'|'inquiry'|'testimonial'|'newsletter'} kind
 * @param {Record<string, string>} body
 */
export function validate(kind, body) {
  const email = isEmail(body?.email);
  if (!email) return { ok: false, error: 'Enter a complete email address, like name@example.com.' };
  if (kind === 'newsletter') return { ok: true, value: { email } };

  const named = clip(body?.name, 120);
  const message = clip(body?.message, 5000);
  if (!message) return { ok: false, error: 'Add a message so we know how to help.' };
  const ph = phone(body?.phone);
  if (!ph.ok) return ph;

  const value = { email, name: named, phone: ph.phone, message };
  if (kind === 'inquiry') {
    value.productTitle = clip(body?.product_title, 200);
    value.productHandle = clip(body?.product_handle, 120).replace(/[^a-z0-9-]/gi, '');
    value.formId = 'contact_form';
  } else if (kind === 'testimonial') {
    const photo = clip(body?.photo, 500);
    if (photo && !/^https?:\/\//i.test(photo)) return { ok: false, error: 'Photo link should start with https://.' };
    value.photo = photo;
    value.formId = 'testimonial';
  } else {
    value.formId = 'contact-us-page';
  }
  return { ok: true, value };
}
