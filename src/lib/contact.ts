/* Contact form fields and validation, shared by the form (client) and the API route (server)
   so both apply exactly the same rules. */

export interface ContactPayload {
  name: string;
  designation: string;
  email: string;
  phone: string;
  org: string;
  city: string;
  message: string;
}

export type ContactField = keyof ContactPayload;
export type ContactErrors = Partial<Record<ContactField, true>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[+()\d\s-]{7,20}$/;
const MAX = 5000;

const filled = (v: string, max = 300) => v.trim().length > 0 && v.length <= max;

export function validateField(field: ContactField, p: ContactPayload): boolean {
  switch (field) {
    case 'name':
    case 'org':
    case 'city':
      return filled(p[field]);
    case 'email':
      return EMAIL.test(p.email.trim());
    case 'phone':
      return PHONE.test(p.phone.trim());
    case 'message':
      return filled(p.message, MAX);
    default:
      return p[field].length <= 300;
  }
}

export const FIELDS: ContactField[] = ['name', 'designation', 'email', 'phone', 'org', 'city', 'message'];

export function validate(p: ContactPayload): ContactErrors {
  const errors: ContactErrors = {};
  for (const f of FIELDS) if (!validateField(f, p)) errors[f] = true;
  return errors;
}

/** Coerce untrusted JSON into a payload (unknown keys dropped, wrong types emptied). */
export function toPayload(raw: unknown): ContactPayload {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const s = (k: string) => (typeof o[k] === 'string' ? (o[k] as string) : '');
  return {
    name: s('name'),
    designation: s('designation'),
    email: s('email'),
    phone: s('phone'),
    org: s('org'),
    city: s('city'),
    message: s('message'),
  };
}
