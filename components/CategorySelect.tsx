'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { CATEGORIES, type Category } from '@/lib/contact';

const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const ICONS: Record<Category, React.ReactNode> = {
  Website: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" {...s} />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" {...s} />
    </svg>
  ),
  'Web App': (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="3" {...s} />
      <path d="M3 9h18M7 13.5l2 1.75L7 17M11.5 17H15" {...s} />
    </svg>
  ),
  'Android App': (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z" />
    </svg>
  ),
  'iOS App': (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  ),
  'AI / Automation': (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" {...s} />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" {...s} />
    </svg>
  ),
  'Other / Not sure yet': (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" {...s} />
      <path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.5" {...s} />
      <circle cx="12" cy="16.8" r="0.9" fill="currentColor" />
    </svg>
  )
};

// Plain, factual descriptions of each kind of project.
const DESCRIPTIONS: Record<Category, string> = {
  Website: 'A marketing, portfolio or content site that people browse.',
  'Web App': 'An interactive product in the browser, with accounts and data.',
  'Android App': 'An app for Android phones and tablets, shipped on Google Play.',
  'iOS App': 'An app for iPhone and iPad, shipped on the App Store.',
  'AI / Automation': 'LLM features, chat assistants, agents or automated workflows.',
  'Other / Not sure yet': 'Something else, or an idea that still needs shaping.'
};

export default function CategorySelect({ name, labelId }: { name: string; labelId: string }) {
  const [value, setValue] = useState<Category | ''>('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const id = useId();
  const optId = (i: number) => `${id}-opt-${i}`;

  const openList = useCallback(
    (at?: number) => {
      setActive(at ?? (value ? CATEGORIES.indexOf(value) : 0));
      setOpen(true);
    },
    [value]
  );
  const close = useCallback((focusButton = true) => {
    setOpen(false);
    if (focusButton) button.current?.focus({ preventScroll: true });
  }, []);
  const choose = (i: number) => {
    setValue(CATEGORIES[i]);
    close();
  };

  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    const el = document.getElementById(optId(active));
    el?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, open]);

  const typeAhead = (key: string) => {
    const now = performance.now();
    typed.current.text = now - typed.current.at > 600 ? key : typed.current.text + key;
    typed.current.at = now;
    const q = typed.current.text.toLowerCase();
    const i = CATEGORIES.findIndex((c) => c.toLowerCase().startsWith(q));
    if (i >= 0) setActive(i);
    return i;
  };

  const onButtonKey = (e: React.KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList(e.key === 'ArrowUp' ? (value ? Math.max(0, CATEGORIES.indexOf(value) - 1) : CATEGORIES.length - 1) : undefined);
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const i = typeAhead(e.key);
      if (i >= 0) setValue(CATEGORIES[i]);
    }
  };

  const onListKey = (e: React.KeyboardEvent) => {
    const n = CATEGORIES.length;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((a) => Math.min(n - 1, a + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActive(0);
        break;
      case 'End':
        e.preventDefault();
        setActive(n - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(active);
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
      case 'Tab':
        setValue(CATEGORIES[active]);
        setOpen(false);
        break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) typeAhead(e.key);
    }
  };

  return (
    <div className="csel" ref={root} data-open={open || undefined}>
      <input type="hidden" name={name} value={value} />
      <button
        ref={button}
        type="button"
        className="cselBtn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${id}-val`}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKey}
      >
        {value ? <span className="cselIc">{ICONS[value]}</span> : null}
        <span id={`${id}-val`} className={value ? 'cselVal' : 'cselVal cselPh'}>
          {value || 'Select a category'}
        </span>
        <svg className="cselChev" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          ref={list}
          className="cselList glass"
          data-lenis-prevent
          role="listbox"
          tabIndex={-1}
          aria-labelledby={labelId}
          aria-activedescendant={optId(active)}
          onKeyDown={onListKey}
          onBlur={(e) => {
            if (!root.current?.contains(e.relatedTarget as Node)) setOpen(false);
          }}
        >
          {CATEGORIES.map((c, i) => (
            <li
              key={c}
              id={optId(i)}
              role="option"
              aria-selected={value === c}
              data-active={i === active || undefined}
              className="cselOpt"
              onPointerMove={() => setActive(i)}
              onClick={() => choose(i)}
            >
              <span className="cselIc">{ICONS[c]}</span>
              <span className="cselTxt">
                <span className="cselName">{c}</span>
                <span className="cselDesc">{DESCRIPTIONS[c]}</span>
              </span>
              <svg className="cselTick" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
