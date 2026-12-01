'use client';

import { useState } from 'react';
import { profile } from '@/lib/content';

// Composes a Gmail draft only; the visitor reviews it and presses Send in Gmail.
const singleLine = (v: string) => v.replace(/\s+/g, ' ').trim();
const paragraphs = (v: string) =>
  v
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[\t ]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const CATEGORIES = ['Website', 'Web App', 'Android App', 'iOS App', 'AI / Automation', 'Other / Not sure yet'];

export default function ContactForm() {
  const [status, setStatus] = useState('');

  const draftUrl = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const name = singleLine(String(data.get('name') || ''));
    const email = singleLine(String(data.get('email') || ''));
    const category = singleLine(String(data.get('category') || '')) || 'To be discussed';
    const project = paragraphs(String(data.get('project') || '')) || 'I would like to discuss a project with you.';
    const body = [
      'Hi Khubaib,',
      '',
      'I’m interested in working with you on a project.',
      '',
      `Project category: ${category}`,
      '',
      'Project details:',
      project,
      '',
      'Please let me know your availability and the next steps.',
      '',
      'Best regards,',
      name || 'Your name',
      ...(email ? [`Contact email: ${email}`] : [])
    ].join('\n');
    return `https://mail.google.com/mail/?${new URLSearchParams({
      view: 'cm',
      fs: '1',
      to: profile.email,
      su: `Project enquiry — ${category}${name ? ` — ${name}` : ''}`,
      body
    })}`;
  };

  return (
    <form
      className="cform"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (!form.reportValidity()) return;
        window.open(draftUrl(form), '_blank', 'noopener');
        setStatus('Review your draft and press Send in Gmail. If Gmail didn’t open, use the Email button. Your details are kept here.');
      }}
    >
      <div className="cgrid">
        <label>
          <span>Name</span>
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="full">
          <span>Project category</span>
          <select name="category" defaultValue="">
            <option value="" disabled>
              Select a category
            </option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="full">
          <span>Project details</span>
          <textarea name="project" rows={4} required />
        </label>
      </div>
      <div className="cfoot">
        <button className="pill solid" type="submit">
          Prepare enquiry in Gmail <span aria-hidden="true">↗</span>
        </button>
        <p className="chint">Opens a formatted Gmail draft. Review it, then press Send in Gmail.</p>
      </div>
      <p className="cstatus" role="status">
        {status}
      </p>
    </form>
  );
}
