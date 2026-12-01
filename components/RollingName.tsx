'use client';

import { useEffect, useRef } from 'react';
import { profile } from '@/lib/content';
import { rollAgain } from '@/lib/roll';
import { prefersReducedMotion } from '@/lib/scroll';

const Word = ({ text, className }: { text: string; className: string }) => (
  <span className={`rw ${className}`}>
    {[...text].map((c, i) => (
      <span className="rc" key={i}>
        <span className="rcIn" data-c={c}>
          {c}
        </span>
      </span>
    ))}
  </span>
);

export default function RollingName() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia('(hover: hover)').matches) return;
    const onEnter = () => {
      if (!document.documentElement.classList.contains('loading')) rollAgain(el);
    };
    el.addEventListener('mouseenter', onEnter);
    return () => el.removeEventListener('mouseenter', onEnter);
  }, []);
  return (
    <h1 className="heroH1" ref={ref} data-roll>
      <Word text={profile.first} className="rwFirst" />{' '}
      <Word text={profile.last} className="rwLast" />
    </h1>
  );
}
