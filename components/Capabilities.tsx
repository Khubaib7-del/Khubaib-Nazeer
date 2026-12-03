'use client';

/*
 * Capabilities: the stack as a beam network.
 *
 * Desktop (>= 768px): his name, in a monoline script that draws itself once, is the hub; every tool is a logo in one of
 * four clusters. Each logo has a curved branch into its cluster's junction, the branches merge
 * into one trunk, and a light pulse runs from the logo to the hub on its own staggered timing
 * (after Magic UI's Animated Beam and branching MCP-tree diagrams). Hovering a logo lights its
 * whole path and shows its name.
 * Phones: the same logos orbit the hub on three rings turning in alternating directions
 * (after Magic UI's Orbiting Circles).
 *
 * Everything moves with CSS animations on SVG/HTML (no per-frame JS). They pause while the
 * section is off screen and are switched off under prefers-reduced-motion.
 * Performance: the moving pulses live in their own SVG layer, so each animated frame repaints
 * only them (not the static branches, logos and hub). The hub's fill is opaque, so it keeps the
 * glass rim without running a backdrop filter. The script-name outlines (~30 KB) are fetched
 * as a separate chunk when the section approaches and drawn only in the variant on screen.
 */

import { useEffect, useRef, useState } from 'react';
import type { HUB_NAME_PATHS as HubPaths } from '@/lib/hubName';
import { stackGroups, type StackItem } from '@/lib/content';
import LiquidGlass from './LiquidGlass';

// keep in sync with lib/hubName.ts (inlined so the outlines themselves can load lazily)
const HUB_NAME_VIEWBOX = '-3 -76.7 330.4 201.4';

/**
 * Optional logo for the hub. Set it to an image path in /public (e.g. '/media/logo.svg') and the
 * hub shows the image instead of the drawn name; leave it null to show the name.
 */
export const HUB_LOGO: string | null = null;

const VW = 1200;
const VH = 680;
const HX = VW / 2;
const HY = VH / 2;

type Node = StackItem & { x: number; y: number; d: string; i: number };
type Trunk = { d: string };

// cluster sectors on two concentric ellipses (degrees, screen coordinates: 90 = down)
const SECTORS: Record<string, { a0: number; a1: number; side: -1 | 1; up: boolean }> = {
  languages: { a0: 191, a1: 249, side: -1, up: true },
  frontend: { a0: 107, a1: 171, side: -1, up: false },
  backend: { a0: 285, a1: 351, side: 1, up: true },
  ai: { a0: 9, a1: 73, side: 1, up: false }
};
const ARCS = [
  { rx: 520, ry: 296 },
  { rx: 356, ry: 212 }
];

/** point at fraction t of the arc length of an ellipse sector (even spacing along the curve) */
function arcPoint(arc: { rx: number; ry: number }, a0: number, a1: number, t: number) {
  const N = 240;
  const pts: { x: number; y: number; l: number }[] = [];
  let l = 0;
  for (let i = 0; i <= N; i++) {
    const a = ((a0 + ((a1 - a0) * i) / N) * Math.PI) / 180;
    const x = HX + arc.rx * Math.cos(a);
    const y = HY + arc.ry * Math.sin(a);
    if (i) l += Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y);
    pts.push({ x, y, l });
  }
  const target = t * l;
  const p = pts.find((q) => q.l >= target) ?? pts[N];
  return { x: p.x, y: p.y };
}

const f = (n: number) => Math.round(n * 10) / 10;

function buildNetwork() {
  const nodes: Node[] = [];
  const trunks: Trunk[] = [];
  let i = 0;
  for (const g of stackGroups) {
    const s = SECTORS[g.key];
    // junction where the branches merge, and the point on the hub the trunk docks into
    // (the hub is 16cqw x 10.6cqw, so its side sits at HX +/- 96 in this 1200-wide space)
    const jx = HX + s.side * 168;
    const jy = HY + (s.up ? -52 : 52);
    const ex = HX + s.side * 96;
    const ey = HY + (s.up ? -22 : 22);
    const trunk = `C${f(jx - s.side * 36)} ${f(jy)} ${f(ex + s.side * 32)} ${f(ey)} ${f(ex)} ${f(ey)}`;
    trunks.push({ d: `M${f(jx)} ${f(jy)} ${trunk}` });
    const n = g.items.length;
    const outer = Math.ceil(n / 2);
    const inner = n - outer;
    g.items.forEach((it, k) => {
      const onOuter = k % 2 === 0;
      const idx = Math.floor(k / 2);
      // outer logos spread end to end; inner logos sit in the gaps between them
      const t = onOuter ? idx / Math.max(1, outer - 1) : inner < outer ? (idx + 0.5) / (outer - 1) : (idx + 0.5) / inner;
      const { x, y } = arcPoint(ARCS[onOuter ? 0 : 1], s.a0, s.a1, t);
      // leave the logo horizontally, arrive at the junction along the trunk's tangent
      const c1x = x + (jx - x) * 0.55;
      const c2x = jx + s.side * 64;
      const d = `M${f(x)} ${f(y)} C${f(c1x)} ${f(y)} ${f(c2x)} ${f(jy)} ${f(jx)} ${f(jy)} ${trunk}`;
      nodes.push({ ...it, x, y, d, i: i++ });
    });
  }
  return { nodes, trunks };
}

const NET = buildNetwork();

// orbit rings for phones: core languages inside, frontend in the middle, the rest outside
const ALL = stackGroups.flatMap((g) => g.items);
const RINGS = [
  { r: 23, dur: 34, rev: false, items: ALL.slice(0, 10) },
  { r: 35.5, dur: 48, rev: true, items: ALL.slice(10, 27) },
  { r: 47.5, dur: 64, rev: false, items: ALL.slice(27) }
];

const timing = (i: number) => {
  const dur = 3.4 + ((i * 0.73) % 2.6);
  return { dur, delay: -((i * 1.37) % dur) };
};


// The network itself never changes, so it is built once; hover highlights are toggled on the
// three elements of one tool (branch, pulse, logo) directly instead of re-rendering ~200 nodes.
const NET_SVG = (
  <>
    <svg className="beamSvg" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet">
      <g className="beamBase">
        {NET.nodes.map((n) => (
          <path key={n.id} d={n.d} data-i={n.i} style={{ ['--c' as string]: n.color }} />
        ))}
        {NET.trunks.map((t, k) => (
          <path key={k} d={t.d} className="trunk" />
        ))}
      </g>
    </svg>
    <svg className="beamSvg beamSvgPulse" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet">
      <defs>
        {NET.nodes.map((n) => (
          <linearGradient key={n.id} id={`bg-${n.id}`} gradientUnits="userSpaceOnUse" x1={f(n.x)} y1={f(n.y)} x2={HX} y2={HY}>
            <stop offset="0" stopColor={n.color} />
            <stop offset="0.75" stopColor={n.color} />
            <stop offset="1" stopColor="#EDEBE6" />
          </linearGradient>
        ))}
      </defs>
      <g className="beamPulse">
        {NET.nodes.map((n) => {
          const t = timing(n.i);
          const st = { stroke: `url(#bg-${n.id})`, animationDuration: `${t.dur}s`, animationDelay: `${t.delay}s` };
          return (
            <g key={n.id} data-i={n.i}>
              <path d={n.d} pathLength={1} className="pGlow" style={st} />
              <path d={n.d} pathLength={1} className="pCore" style={st} />
            </g>
          );
        })}
      </g>
    </svg>
  </>
);

const NET_NODES = NET.nodes.map((n) => (
  <li key={n.id} className="bNode" data-i={n.i} style={{ left: `${(n.x / VW) * 100}%`, top: `${(n.y / VH) * 100}%`, ['--c' as string]: n.color }}>
    <img src={n.icon} alt="" width={34} height={34} loading="lazy" decoding="async" draggable={false} />
  </li>
));

const ORBIT_RINGS = RINGS.map((ring, r) => (
  <div
    key={r}
    className={`oRing${ring.rev ? ' rev' : ''}`}
    style={{ width: `${ring.r * 2}%`, height: `${ring.r * 2}%`, animationDuration: `${ring.dur}s` }}
  >
    {ring.items.map((it, k) => {
      const a = ((k / ring.items.length) * 360 + r * 17) * (Math.PI / 180);
      return (
        <span
          key={it.id}
          className="oItem"
          style={{ left: `${f(50 + 50 * Math.cos(a))}%`, top: `${f(50 + 50 * Math.sin(a))}%`, ['--c' as string]: it.color }}
        >
          <img src={it.icon} alt="" width={26} height={26} loading="lazy" decoding="async" style={{ animationDuration: `${ring.dur}s` }} />
        </span>
      );
    })}
  </div>
));

/** "Khubaib" over "Nazeer" in Sacramento outlines; each glyph traces its stroke, then fills. */
function HubName({ paths }: { paths: typeof HubPaths | null }) {
  return (
    <svg className="hubName" viewBox={HUB_NAME_VIEWBOX} preserveAspectRatio="xMidYMid meet">
      {paths?.map((p, i) => (
        <path key={i} d={p.d} pathLength={1} style={{ ['--i' as string]: i }} />
      ))}
    </svg>
  );
}

function Hub({ small = false, logo = HUB_LOGO, paths }: { small?: boolean; logo?: string | null; paths: typeof HubPaths | null }) {
  return (
    <div className={`stackHub${small ? ' isSmall' : ''}`}>
      <i className="hubRing" />
      <i className="hubRing r2" />
      <LiquidGlass className="hubGlass" refract={false}>
        {logo ? <img className="hubLogo" src={logo} alt="" decoding="async" draggable={false} /> : <HubName paths={paths} />}
      </LiquidGlass>
    </div>
  );
}

export default function Capabilities() {
  const sec = useRef<HTMLElement>(null);
  const [hot, setHot] = useState<number | null>(null);
  // which variant is on screen (null until mounted), and the lazily loaded name outlines
  const [wide, setWide] = useState<boolean | null>(null);
  const [paths, setPaths] = useState<typeof HubPaths | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    const el = sec.current;
    let near: IntersectionObserver | null = null;
    if (el && !HUB_LOGO) {
      near = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          near?.disconnect();
          import('@/lib/hubName').then((m) => setPaths(m.HUB_NAME_PATHS));
        },
        { rootMargin: '1200px 0px' }
      );
      near.observe(el);
    }
    return () => {
      mq.removeEventListener('change', on);
      near?.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = sec.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.dataset.play = '1';
      else delete el.dataset.play;
    });
    io.observe(el);
    // the hub name draws itself the first time it is well in view, then stays drawn
    const draw = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          el.dataset.drawn = '1';
          draw.disconnect();
        }
      },
      { threshold: 0.75 }
    );
    el.querySelectorAll('.hubName').forEach((n) => draw.observe(n));
    return () => {
      io.disconnect();
      draw.disconnect();
    };
  }, []);

  const net = useRef<HTMLDivElement>(null);
  const setHotDom = (i: number | null) => {
    const root = net.current;
    if (!root) return;
    root.querySelectorAll('.isHot').forEach((el) => el.classList.remove('isHot'));
    if (i === null) delete root.dataset.hot;
    else {
      root.dataset.hot = '';
      root.querySelectorAll(`[data-i="${i}"]`).forEach((el) => el.classList.add('isHot'));
    }
  };
  const nodeOf = (t: EventTarget | null) => (t as Element | null)?.closest?.('.bNode') as HTMLElement | null;
  const onNodeOver = (e: React.PointerEvent) => {
    const li = nodeOf(e.target);
    if (!li) return;
    const i = Number(li.dataset.i);
    setHotDom(i);
    setHot(i);
  };
  const onNodeOut = (e: React.PointerEvent) => {
    const from = nodeOf(e.target);
    if (!from || nodeOf(e.relatedTarget) === from) return;
    setHotDom(null);
    setHot((h) => (h === Number(from.dataset.i) ? null : h));
  };

  const hn = hot === null ? null : NET.nodes[hot];

  return (
    <section id="capabilities" className="section caps" ref={sec} aria-labelledby="caps-title">
      <div className="secHead">
        <h2 className="h2" id="caps-title" data-reveal>
          <span className="wm"><span className="w">Capabilities</span></span>
        </h2>
      </div>

      <ul className="sr-only" aria-label="Tech stack">
        {ALL.map((s) => (
          <li key={s.id}>{s.name}</li>
        ))}
      </ul>

      {/* desktop: beam network */}
      <div className="beamNet" aria-hidden="true" ref={net}>
        {NET_SVG}
        <ul className="beamNodes" onPointerOver={onNodeOver} onPointerOut={onNodeOut}>
          {NET_NODES}
        </ul>
        <span
          className={`bName${hn ? ' isOn' : ''}`}
          style={hn ? { left: `${(hn.x / VW) * 100}%`, top: `${(hn.y / VH) * 100}%` } : undefined}
        >
          {hn?.name}
        </span>
        <div className="beamHub">
          <Hub paths={wide === true ? paths : null} />
        </div>
      </div>

      {/* phones: orbiting circles */}
      <div className="orbit" aria-hidden="true">
        {ORBIT_RINGS}
        <div className="orbitHub">
          <Hub small paths={wide === false ? paths : null} />
        </div>
      </div>
    </section>
  );
}
