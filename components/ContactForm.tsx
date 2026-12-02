'use client';

import { useId, useState } from 'react';
import { profile } from '@/lib/content';
import { EMAIL_RE, HONEYPOT, LIMITS, MIN_DETAILS } from '@/lib/contact';
import CategorySelect from './CategorySelect';

type State = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; message: string; mailto?: string };

const mailtoFor = (d: { name: string; email: string; category: string; details: string }) =>
  `mailto:${profile.email}?${new URLSearchParams({
    subject: `Project enquiry — ${d.category || 'Not specified'} — ${d.name}`,
    body: `${d.details}\n\n${d.name}${d.email ? `\n${d.email}` : ''}`
  })
    .toString()
    .replace(/\+/g, '%20')}`;

export default function ContactForm() {
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [fields, setFields] = useState<Record<string, string>>({});
  const catLabel = useId();

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state.kind === 'sending') return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const d = { name: (data.name || '').trim(), email: (data.email || '').trim(), category: data.category || '', details: (data.details || '').trim(), [HONEYPOT]: data[HONEYPOT] || '' };
    const errs: Record<string, string> = {};
    if (!d.name) errs.name = 'Please add your name.';
    if (!EMAIL_RE.test(d.email)) errs.email = 'Please add a valid email address.';
    if (d.details.length < MIN_DETAILS) errs.details = 'Please add a few words about the project.';
    setFields(errs);
    if (Object.keys(errs).length) {
      setState({ kind: 'error', message: 'Please check the highlighted fields.' });
      (form.querySelector(`[name="${Object.keys(errs)[0]}"]`) as HTMLElement | null)?.focus();
      return;
    }
    setState({ kind: 'sending' });
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; id?: string; error?: string; fields?: Record<string, string>; fallback?: string };
      // Only a real send (Resend returned an id) counts as success.
      if (res.ok && json.ok && json.id) {
        form.reset();
        setState({ kind: 'sent' });
        return;
      }
      if (json.fields) setFields(json.fields);
      setState({ kind: 'error', message: json.error || 'The message could not be sent.', mailto: mailtoFor(d) });
    } catch {
      setState({ kind: 'error', message: 'Network error — the message was not sent.', mailto: mailtoFor(d) });
    }
  };

  const err = (k: string) =>
    fields[k] ? (
      <span className="cerr" id={`cerr-${k}`}>
        {fields[k]}
      </span>
    ) : null;
  const sending = state.kind === 'sending';

  return (
    <form className="cform" onSubmit={onSubmit} noValidate aria-busy={sending}>
      <div className="cgrid">
        <label>
          <span>Name</span>
          <input name="name" autoComplete="name" required maxLength={LIMITS.name} aria-invalid={!!fields.name} aria-describedby={fields.name ? 'cerr-name' : undefined} />
          {err('name')}
        </label>
        <label>
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required maxLength={LIMITS.email} aria-invalid={!!fields.email} aria-describedby={fields.email ? 'cerr-email' : undefined} />
          {err('email')}
        </label>
        <div className="full cfield">
          <span id={catLabel}>Project category</span>
          <CategorySelect name="category" labelId={catLabel} />
        </div>
        <label className="full">
          <span>Project details</span>
          <textarea name="details" rows={4} required maxLength={LIMITS.details} aria-invalid={!!fields.details} aria-describedby={fields.details ? 'cerr-details' : undefined} />
          {err('details')}
        </label>
        {/* honeypot: hidden from people and assistive tech */}
        <div className="hp" aria-hidden="true">
          <label>
            Leave this field empty
            <input name={HONEYPOT} type="text" tabIndex={-1} autoComplete="off" defaultValue="" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" />
          </label>
        </div>
      </div>
      <div className="cfoot">
        <button className="pill solid csend lglass" data-glass type="submit" disabled={sending}>
          {sending ? (
            <>
              <span className="spin" aria-hidden="true" /> Sending…
            </>
          ) : (
            <>
              Send enquiry <span aria-hidden="true">↗</span>
            </>
          )}
        </button>
      </div>
      <div className="cstatus" role="status" aria-live="polite">
        {state.kind === 'sent' && <p className="cok">Thanks — your message has been sent. You’ll get a reply at the email you entered.</p>}
        {state.kind === 'error' && (
          <p className="cbad">
            {state.message}{' '}
            {state.mailto && (
              <>
                You can <a href={state.mailto}>email it instead</a> to {profile.email}.
              </>
            )}
          </p>
        )}
      </div>
    </form>
  );
}
