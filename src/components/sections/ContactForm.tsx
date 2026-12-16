'use client';

import { useRef, useState } from 'react';
import type { ChangeEvent, FocusEvent, FormEvent } from 'react';
import { FIELDS, validateField } from '@/lib/contact';
import type { ContactErrors, ContactField, ContactPayload } from '@/lib/contact';
import Turnstile, { TURNSTILE_SITE_KEY } from '@/components/ui/Turnstile';
import type { TurnstileHandle } from '@/components/ui/Turnstile';

/* Contact form: fields and wording follow the approved contact-form design; controls use the
   design-system text input (visible label above the field). Submission goes to /api/contact. */

const EMPTY: ContactPayload = { name: '', designation: '', email: '', phone: '', org: '', city: '', message: '' };

type Status = 'idle' | 'sending' | 'sent' | 'error';

/* design-system text input (see /design-system › Forms) */
const CONTROL =
  'w-full border border-solid border-input-border bg-input-background bg-none text-input-text text-[length:1rem] [transition:border-color_var(--dur-fast),box-shadow_var(--dur-fast)] rounded-(--input-radius) hover:border-border-input-hover focus:outline-none focus:border-input-border-focus focus:[box-shadow:0_0_0_3px_color-mix(in_srgb,var(--input-border-focus)_22%,transparent)]';
const INPUT = `input ${CONTROL} min-h-(--control-height-md) py-2.5 px-3.5`;
const ERR = 'field__err hidden text-(length:--text-caption) text-status-error-text font-semibold';

type FieldDef = {
  name: ContactField;
  label: string;
  required?: boolean;
  type?: string;
  autoComplete?: string;
  error?: string;
};

const FIELD_DEFS: FieldDef[] = [
  { name: 'name', label: 'Full Name', required: true, autoComplete: 'name', error: 'Please enter your name.' },
  { name: 'designation', label: 'Designation', autoComplete: 'organization-title' },
  { name: 'email', label: 'Email Address', required: true, type: 'email', autoComplete: 'email', error: 'Please enter a valid email address.' },
  { name: 'phone', label: 'Phone Number', required: true, type: 'tel', autoComplete: 'tel', error: 'Please enter a valid phone number.' },
  { name: 'org', label: 'Hospital / Clinic Name', required: true, autoComplete: 'organization', error: 'Please enter your hospital or clinic name.' },
  { name: 'city', label: 'City', required: true, autoComplete: 'address-level2', error: 'Please enter your city.' },
];

export default function ContactForm() {
  const [values, setValues] = useState<ContactPayload>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [touched, setTouched] = useState<Partial<Record<ContactField, true>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const formRef = useRef<HTMLFormElement>(null);
  const okRef = useRef<HTMLDivElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const captchaRef = useRef<TurnstileHandle>(null);
  const [captcha, setCaptcha] = useState('');
  const [captchaInvalid, setCaptchaInvalid] = useState(false);
  const [captchaFailed, setCaptchaFailed] = useState(false);

  const onCaptcha = (token: string) => {
    setCaptcha(token);
    if (token) {
      setCaptchaInvalid(false);
      setCaptchaFailed(false);
    }
  };

  const check = (field: ContactField, next: ContactPayload) => {
    const valid = validateField(field, next);
    setErrors((e) => {
      const copy = { ...e };
      if (valid) delete copy[field];
      else copy[field] = true;
      return copy;
    });
    return valid;
  };

  const onChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const field = e.target.name as ContactField;
    const next = { ...values, [field]: e.target.value };
    setValues(next);
    if (errors[field]) check(field, next);
  };

  const onBlur = (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const field = e.target.name as ContactField;
    if (touched[field] || e.target.value) {
      setTouched((t) => ({ ...t, [field]: true }));
      check(field, values);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const all: ContactErrors = {};
    for (const f of FIELDS) if (!validateField(f, values)) all[f] = true;
    setErrors(all);
    const firstBad = FIELDS.find((f) => all[f]);
    if (firstBad) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstBad}"]`)?.focus();
      return;
    }
    if (!captcha) {
      setCaptchaInvalid(true);
      formRef.current?.querySelector<HTMLElement>('.captcha')?.scrollIntoView({ block: 'center' });
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, captcha, website: honeypot.current?.value ?? '' }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus('sent');
      requestAnimationFrame(() => okRef.current?.focus());
    } catch {
      setStatus('error');
    } finally {
      // Turnstile tokens are single-use: get a fresh one for any further attempt
      captchaRef.current?.reset();
    }
  };

  const reset = () => {
    setValues(EMPTY);
    setErrors({});
    setTouched({});
    setCaptchaInvalid(false);
    setStatus('idle');
  };

  const field = (name: ContactField) =>
    ['field', errors[name] && 'is-invalid', touched[name] && 'was-touched'].filter(Boolean).join(' ');
  const common = (name: ContactField, hasError: boolean) => ({
    name,
    onChange,
    onBlur,
    'aria-invalid': Boolean(errors[name]),
    ...(hasError ? { 'aria-describedby': `e-${name}` } : {}),
  });

  return (
    <>
      <form ref={formRef} className="grid gap-(--space-4)" id="contact-form" noValidate aria-labelledby="h-form" hidden={status === 'sent'} onSubmit={onSubmit}>
        <div className="grid grid-cols-2 gap-x-(--space-4) gap-y-(--space-4) items-start max680:grid-cols-1">
          {FIELD_DEFS.map((f) => (
            <div key={f.name} className={field(f.name)}>
              <label htmlFor={`f-${f.name}`}>
                {f.label}
                {f.required && (
                  <>
                    {' '}
                    <span className="req" aria-hidden="true">*</span>
                  </>
                )}
              </label>
              <input
                className={INPUT}
                id={`f-${f.name}`}
                type={f.type ?? 'text'}
                autoComplete={f.autoComplete}
                required={f.required}
                value={values[f.name]}
                {...common(f.name, Boolean(f.error))}
              />
              {f.error && (
                <span className={ERR} id={`e-${f.name}`}>
                  {f.error}
                </span>
              )}
            </div>
          ))}
        </div>
        <div className={field('message')}>
          <label htmlFor="f-message">
            What are you looking for? <span className="req" aria-hidden="true">*</span>
          </label>
          <textarea
            className={`textarea ${CONTROL} py-2.5 px-3.5 min-h-32 resize-y`}
            id="f-message"
            rows={4}
            required
            value={values.message}
            {...common('message', true)}
          />
          <span className={ERR} id="e-message">
            Please tell us what you are looking for.
          </span>
        </div>
        <div className={'field' + (captchaInvalid || captchaFailed || !TURNSTILE_SITE_KEY ? ' is-invalid' : '')}>
          <span className="text-(length:--text-label-md) font-semibold text-text-primary" id="l-captcha">
            Security check <span className="req" aria-hidden="true">*</span>
          </span>
          <Turnstile ref={captchaRef} onToken={onCaptcha} onError={() => setCaptchaFailed(true)} describedBy="l-captcha e-captcha" />
          <span className={ERR} id="e-captcha" role={captchaInvalid || captchaFailed ? 'alert' : undefined}>
            {!TURNSTILE_SITE_KEY || captchaFailed
              ? 'The security check could not load. Please refresh the page, or call +91 22 4019 2626.'
              : 'Please complete the security check.'}
          </span>
        </div>
        {/* spam trap, invisible to people and assistive tech */}
        <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="form__trap -left-2500 w-[1px] h-[1px] opacity-0" />
        {status === 'error' && (
          <p className="p-[var(--space-4,16px)] rounded-[var(--radius-lg,12px)] text-status-error-text bg-[color:color-mix(in_srgb,var(--status-error-text)_8%,transparent)] bg-none border border-solid border-[color:color-mix(in_srgb,var(--status-error-text)_35%,transparent)]" role="alert">
            We could not send your request. Please call +91 22 4019 2626 or email inquiry@sofscript.com.
          </p>
        )}
        <button className={'btn btn--primary w-full justify-center' + (status === 'sending' ? ' is-loading' : '')} type="submit" disabled={status === 'sending'}>
          Submit Now
        </button>
      </form>
      <div ref={okRef} className={'form-ok' + (status === 'sent' ? ' is-on' : '')} id="contact-ok" role="status" tabIndex={-1}>
        <h3 className="text-(length:--text-h3) leading-(--lh-h3) tracking-(--ls-h3) font-(weight:--font-weight-semibold)">Your request is ready.</h3>
        <p className="muted text-text-secondary" style={{ marginTop: 8 }}>
          Thank you. A CAREWORKS® specialist will contact you. For anything urgent, please call +91 22 4019 2626 or email inquiry@sofscript.com.
        </p>
        <button className="btn btn--secondary" style={{ marginTop: 16 }} type="button" onClick={reset}>
          Start again
        </button>
      </div>
    </>
  );
}
