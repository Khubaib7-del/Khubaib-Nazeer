'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { capabilities, skillRowBottom, skillRowTop, terminalLines, type Capability } from '@/lib/content';
import { prefersReducedMotion } from '@/lib/scroll';

gsap.registerPlugin(ScrollTrigger);

const SWATCHES = ['#EDEBE6', '#FF5A1F', '#6FA8FF', '#3DDC84', '#1A1A1E'];
const ROT = [-3, 2, -2, 3];

function Visual({ kind }: { kind: Capability['kind'] }) {
  if (kind === 'design')
    return (
      <>
        <div className="ab dotgrid" />
        <div className="ab d-box" />
        <div className="ab d-sel">
          <i className="h1" />
          <i className="h2" />
        </div>
        <div className="ab d-sw">
          {SWATCHES.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </div>
        <svg className="ab d-cur" width="18" height="18" viewBox="0 0 24 24">
          <path d="M4 2l16 9-7 2-3 7z" fill="#fff" stroke="#000" strokeWidth="1.2" />
        </svg>
      </>
    );
  if (kind === 'front')
    return (
      <div className="ab f-win">
        <div className="f-bar">
          <i style={{ background: '#ff5f57' }} />
          <i style={{ background: '#febc2e' }} />
          <i style={{ background: '#28c840' }} />
        </div>
        <div className="f-b f1" />
        <div className="f-b f2" />
        <div className="f-b f3" />
        <div className="f-b f4" />
        <img className="f-r" src="/media/skills/react-original.svg" alt="" width={34} height={34} />
      </div>
    );
  if (kind === 'back')
    return (
      <>
        <svg className="ab b-lines" viewBox="0 0 270 196" width="270" height="196">
          <path d="M50 60 C100 60 110 98 135 98" />
          <path d="M135 98 C160 98 170 60 220 60" />
          <path d="M135 98 C160 98 170 140 220 140" />
        </svg>
        <div className="ab b-node b-client">Client</div>
        <div className="ab b-node b-api">API</div>
        <div className="ab b-node b-pg">
          <img src="/media/skills/postgresql-original.svg" alt="" width={20} height={20} />
        </div>
        <div className="ab b-node b-rd">
          <img src="/media/skills/redis-original.svg" alt="" width={20} height={20} />
        </div>
        <i className="ab b-dot" />
        <i className="ab b-dot2" />
      </>
    );
  return (
    <>
      <div className="ab s-term">{terminalLines[0]}</div>
      <div className="ab s-icons">
        {['c', 'cplusplus', 'python'].map((s) => (
          <img key={s} src={`/media/skills/${s}-original.svg`} alt="" width={22} height={22} />
        ))}
      </div>
    </>
  );
}

const bez = (p0: number, p1: number, p2: number, p3: number, u: number) => {
  const v = 1 - u;
  return v * v * v * p0 + 3 * v * v * u * p1 + 3 * v * u * u * p2 + u * u * u * p3;
};
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export default function Capabilities() {
  const sec = useRef<HTMLElement>(null);
  const top = [...skillRowTop, ...skillRowTop.slice(0, 3)];

  useEffect(() => {
    const root = sec.current!;
    const stage = root.querySelector('.capsStage') as HTMLElement;
    const inner = root.querySelector('.capsInner') as HTMLElement;
    const rows = [...root.querySelectorAll<HTMLElement>('.tileRow')];
    const tiles = rows.map((r) => [...r.querySelectorAll<HTMLElement>('.tile')]);
    const cards = [...root.querySelectorAll<HTMLElement>('.kc')];
    const reduce = prefersReducedMotion();
    const q = <T extends Element>(c: Element, s: string) => c.querySelector(s) as T;
    const c0 = cards[0];
    const c1 = cards[1];
    const c2 = cards[2];
    const c3 = cards[3];
    const fb = ['.f1', '.f2', '.f3', '.f4'].map((s) => q<HTMLElement>(c1, s));
    const term = q<HTMLElement>(c3, '.s-term');

    let desktop = false;
    let scale = 1;
    let entry = reduce ? 1 : 0;
    const layout = () => {
      desktop = window.innerWidth >= 900;
      root.dataset.layout = desktop ? 'stage' : 'flow';
      if (desktop) {
        scale = stage.clientWidth / 1440;
        inner.style.transform = `scale(${scale})`;
        stage.style.height = `${700 * scale}px`;
      } else {
        inner.style.transform = '';
        stage.style.height = '';
      }
    };
    layout();
    window.addEventListener('resize', layout);

    const st = ScrollTrigger.create({
      trigger: root,
      start: 'top 85%',
      end: 'top 15%',
      scrub: reduce ? false : 0.6,
      onUpdate: (self) => {
        if (!reduce) entry = self.progress;
      }
    });

    const render = (t: number) => {
      // Tool rows: travel in opposite directions, bob on a sine wave and tilt with its slope.
      rows.forEach((row, r) => {
        const list = tiles[r];
        const n = list.length;
        const dir = r === 0 ? 1 : -1;
        const W = row.clientWidth || 1;
        const spacing = desktop ? (r === 0 ? 104 : 108) : 64;
        const loop = Math.max(n * spacing, W + spacing);
        const amp = desktop ? 26 : 12;
        const freq = desktop ? 0.0075 : 0.016;
        const speed = desktop ? 70 : 36;
        const k = eo(entry * 1.6);
        list.forEach((d, i) => {
          const px = ((((i * spacing + dir * t * speed) % loop) + loop) % loop) - 80;
          const ph = px * freq;
          const py = amp * Math.sin(ph) + (desktop ? 7 : 4) * Math.sin(t * 2.4 + i * 1.3);
          const ang = Math.atan(amp * freq * Math.cos(ph)) * 57.3 * 0.6;
          d.style.transform = `translate(${px}px, ${py}px) rotate(${ang}deg)`;
          d.style.opacity = String(k);
        });
      });
      // Cards
      cards.forEach((d, i) => {
        const k = eio(clamp(entry * 1.5 - i * 0.12));
        if (desktop) {
          const tx = 104 + i * 314;
          const ty = 130 + (i % 2 ? 18 : 0) + (reduce ? 0 : 6 * Math.sin(t * 1.6 + i));
          d.style.transform = `translate(${tx}px, ${ty + (1 - k) * 120}px) rotate(${ROT[i] * k}deg)`;
        } else {
          d.style.transform = `translateY(${(1 - k) * 60}px) rotate(${(ROT[i] / 2) * k}deg)`;
        }
        d.style.opacity = String(Math.max(0.0, k));
      });
      if (reduce) return;
      const lt = t;
      {
        const ph = (lt % 3) / 3;
        const g = Math.sin(ph * Math.PI);
        const bw = 120 + 60 * g;
        const bh = 80 + 30 * g;
        const box = q<HTMLElement>(c0, '.d-box');
        const sel = q<HTMLElement>(c0, '.d-sel');
        box.style.width = `${bw}px`;
        box.style.height = `${bh}px`;
        sel.style.width = `${bw + 8}px`;
        sel.style.height = `${bh + 8}px`;
        q<HTMLElement>(c0, '.d-cur').style.transform = `translate(${40 + bw}px, ${40 + bh}px)`;
      }
      {
        const ph = lt % 3.2;
        fb.forEach((el, i) => {
          const k = eo(P(ph, 0.2 + i * 0.25, 0.8 + i * 0.25)) * (1 - eio(P(ph, 2.7, 3.1)));
          el.style.opacity = String(k);
          el.style.transform = `translateY(${(1 - k) * 12}px)`;
        });
        q<HTMLElement>(c1, '.f-r').style.transform = `rotate(${t * 60}deg)`;
      }
      {
        const ph = (lt % 1.6) / 1.6;
        const a = Math.min(1, ph * 2);
        const b = Math.max(0, ph * 2 - 1);
        const dx = ph < 0.5 ? bez(50, 100, 110, 135, a) : bez(135, 160, 170, 220, b);
        const dy = ph < 0.5 ? bez(60, 60, 98, 98, a) : bez(98, 98, 60, 60, b);
        const d1 = q<HTMLElement>(c2, '.b-dot');
        d1.style.transform = `translate(${dx - 4}px, ${dy - 4}px)`;
        const ph2 = ((lt + 0.8) % 1.6) / 1.6;
        const a2 = Math.min(1, ph2 * 2);
        const b2 = Math.max(0, ph2 * 2 - 1);
        const ex = ph2 < 0.5 ? bez(50, 100, 110, 135, a2) : bez(135, 160, 170, 220, b2);
        const ey = ph2 < 0.5 ? bez(60, 60, 98, 98, a2) : bez(98, 98, 140, 140, b2);
        q<HTMLElement>(c2, '.b-dot2').style.transform = `translate(${ex - 4}px, ${ey - 4}px)`;
      }
      {
        const cyc = lt % 9;
        const chars = Math.max(0, Math.floor((cyc - 0.6) * 22));
        let out = '';
        let left = chars;
        for (const l of terminalLines) {
          if (left <= 0) break;
          out += l.slice(0, left) + (left < l.length ? '' : '\n');
          left -= l.length + 4;
        }
        term.textContent = out + (Math.floor(t * 2) % 2 ? '▍' : ' ');
      }
    };

    let visible = false;
    const t0 = performance.now();
    const tick = () => {
      if (visible) render((performance.now() - t0) / 1000);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) tick();
    });
    io.observe(root);
    if (reduce) render(0);
    else gsap.ticker.add(tick);
    render(0);

    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
      st.kill();
      window.removeEventListener('resize', layout);
    };
  }, []);

  return (
    <section id="capabilities" className="section caps" ref={sec} aria-labelledby="caps-title" data-layout="flow">
      <div className="secHead">
        <h2 className="h2" id="caps-title" data-words>
          <span className="w">Capa</span>
          <span className="w serif tuck">bilities</span>
        </h2>
      </div>
      <div className="capsStage">
        <div className="capsInner">
          <ul className="tileRow rowTop" aria-label="Frontend and backend tools">
            {top.map((s, i) => (
              <li className="tile" key={`${s.id}-${i}`} aria-hidden={i >= skillRowTop.length ? true : undefined}>
                <img src={s.icon} alt={i >= skillRowTop.length ? '' : s.name} title={s.name} width={32} height={32} loading="lazy" />
              </li>
            ))}
          </ul>
          <div className="kcards">
            {capabilities.map((c) => (
              <article className="kc" key={c.kind}>
                <div className="vis" aria-hidden="true">
                  <div className="visIn">
                    <Visual kind={c.kind} />
                  </div>
                </div>
                <div className="kbody">
                  <span className="num" aria-hidden="true">
                    {c.num}
                  </span>
                  <h3>{c.title}</h3>
                  <ul>
                    {c.chips.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
          <ul className="tileRow rowBottom" aria-label="Data, languages and developer tools">
            {skillRowBottom.map((s) => (
              <li className="tile" key={s.id}>
                <img src={s.icon} alt={s.name} title={s.name} width={32} height={32} loading="lazy" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
