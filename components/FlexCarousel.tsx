'use client';

/*
 * Flex Carousel — forked from React Bits (https://reactbits.dev/components/flex-carousel)
 * Source: https://reactbits.dev/r/FlexCarousel-TS-TW.json
 * React Bits is licensed MIT + Commons Clause (https://github.com/DavidHDev/react-bits).
 * Original by David Haz and contributors. Kept: the card pass + liquid "lens" pass, the
 * 'liquid' preset with its default lens size (lensWidth .74, lensHeight 1.18 of the width),
 * springs, drag, keyboard and intro.
 * Changes in this fork (Khubaib Nazeer portfolio):
 *  - cards can carry a looping <video>; its frames are uploaded to the card texture each
 *    frame (poster image until the video has data); videos load lazily and only the cards
 *    nearest the centre (3 wide, 1 on phones) plus the hovered one play, only while on screen;
 *  - continuous autoplay drift (px/s) that pauses on hover / focus / when paused externally;
 *  - onHover callback with the hovered card's viewport rect (for the pop-up preview);
 *  - a fixed 'wide' (16:10) fit; scroll nudge from the page; intro waits until visible;
 *  - Tailwind classes replaced by plain styles; vertical wheel is not captured by default.
 *  - performance: frames run on the shared GSAP ticker (one loop with Lenis/ScrollTrigger), only
 *    while the carousel is actually on screen; device pixel ratio capped at 1.5 with a smaller
 *    pixel budget; posters load only once the section is near and use the 640px poster when the
 *    card is drawn small; video textures update without per-frame mipmap rebuilds on phones.
 */

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Renderer, Program, Mesh, Triangle, Plane, Texture, RenderTarget } from 'ogl';
import { gsap } from 'gsap';
import { whenLoaderDone } from '@/lib/scroll';

type BendPreset = 'liquid' | 'ribbon' | 'vortex' | 'arch';
type CurlMode = 'twist' | 'rise' | 'fall';
type CarouselIntro = 'rise' | 'bloom' | 'spin' | 'deal' | 'none';
type CardFit = 'natural' | 'portrait' | 'square' | 'landscape' | 'wide';

export interface FlexCarouselItem {
  src: string;
  /** smaller poster used when the card is drawn at <= ~700 device px wide */
  srcSmall?: string;
  video?: string;
  alt?: string;
  title?: string;
  subtitle?: string;
}

export interface HoverRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface PresetValues {
  lensWidth: number;
  lensHeight: number;
  tilt: number;
  roundness: number;
  bend: number;
  reach: number;
  curl: CurlMode;
  dispersion: number;
  liquid: number;
  followCursor: boolean;
}

export interface FlexCarouselHandle {
  setPaused: (paused: boolean) => void;
  nudge: (px: number) => void;
}

export interface FlexCarouselProps extends Partial<PresetValues> {
  items: FlexCarouselItem[];
  preset?: BendPreset;
  intro?: CarouselIntro;
  cardHeight?: number;
  gap?: number;
  radius?: number;
  fit?: CardFit;
  squeeze?: number;
  drift?: number;
  captureWheel?: boolean;
  onChange?: (index: number, item: FlexCarouselItem) => void;
  onSelect?: (index: number, item: FlexCarouselItem, rect: HoverRect | null) => void;
  onHover?: (index: number, rect: HoverRect | null) => void;
  onReady?: (handle: FlexCarouselHandle) => void;
  className?: string;
  /** Labels for the custom cursor: shown over the carousel, and while a card is hovered. */
  cursorLabel?: string;
  cursorHoverLabel?: string;
  style?: CSSProperties;
  label?: string;
}

interface Settings extends PresetValues {
  intro: CarouselIntro;
  cardHeight: number;
  gap: number;
  radius: number;
  fit: CardFit;
  squeeze: number;
  drift: number;
  captureWheel: boolean;
}

interface Slot {
  item: FlexCarouselItem;
  index: number;
  texture: Texture;
  aspect: number;
  loaded: boolean;
  failed: boolean;
  ready: number;
  color: number[];
  image: number[];
  video: HTMLVideoElement | null;
  videoReady: boolean;
  frameDirty: boolean;
  requested: boolean;
  loadImage: () => void;
  dispose: () => void;
}

interface Metrics {
  cardH: number;
  widths: number[];
  centers: number[];
  gap: number;
  loop: number;
}

interface Instance {
  index: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface CardEffect {
  alpha: number;
  x: number;
  y: number;
  scale: number;
}

interface IntroEffects {
  sceneAlpha: number;
  strength: number;
  card: ((rel: number) => CardEffect) | null;
}

interface Draw {
  i: number;
  rel: number;
  x: number;
  y: number;
  cw: number;
  ch: number;
  alpha: number;
}

const BEND_PRESETS: Record<BendPreset, PresetValues> = {
  liquid: { lensWidth: 0.74, lensHeight: 1.18, tilt: 62, roundness: 1, bend: 0.34, reach: 0.38, curl: 'twist', dispersion: 0.45, liquid: 0, followCursor: false },
  ribbon: { lensWidth: 0.8, lensHeight: 0.8, tilt: 0, roundness: 1, bend: 0.34, reach: 0.34, curl: 'twist', dispersion: 0.4, liquid: 0, followCursor: false },
  vortex: { lensWidth: 0.7, lensHeight: 0.95, tilt: 30, roundness: 1, bend: 0.46, reach: 0.3, curl: 'twist', dispersion: 0.5, liquid: 0, followCursor: false },
  arch: { lensWidth: 0.8, lensHeight: 0.8, tilt: 0, roundness: 1, bend: 0.3, reach: 0.36, curl: 'rise', dispersion: 0.4, liquid: 0, followCursor: false }
};

const FIT_ASPECT: Record<string, number> = { portrait: 0.75, square: 1, landscape: 4 / 3, wide: 1.6 };
const TAPS = 12;
const PIXEL_BUDGET = 2.4e6;
const MAX_DPR = 1.5;
const INTRO_DURATION: Record<string, number> = { rise: 2.1, bloom: 1.6, spin: 2.2, deal: 1.5, fade: 0.35 };

const wrap = (value: number, size: number) => ((((value + size / 2) % size) + size) % size) - size / 2;
const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);
const easeOut = (value: number) => 1 - Math.pow(1 - clamp01(value), 3);
const easeOutQuint = (value: number) => 1 - Math.pow(1 - clamp01(value), 5);
const easeInOut = (value: number) => {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

const cardVertex = `#version 300 es
in vec3 position;
in vec2 uv;
uniform vec4 uRect;
uniform vec2 uResolution;
out vec2 vUv;
out vec2 vLocal;
void main() {
  vUv = uv;
  vLocal = vec2(position.x, -position.y) * uRect.zw;
  vec2 px = uRect.xy + vLocal;
  gl_Position = vec4(px.x / uResolution.x * 2.0 - 1.0, 1.0 - px.y / uResolution.y * 2.0, 0.0, 1.0);
}
`;

const cardFragment = `#version 300 es
precision highp float;
uniform sampler2D tMap;
uniform vec2 uSize;
uniform vec2 uImage;
uniform float uRadius;
uniform float uAlpha;
uniform float uReady;
uniform float uShift;
uniform float uDpr;
uniform vec3 uPlaceholder;
in vec2 vUv;
in vec2 vLocal;
out vec4 fragColor;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  float sd = roundedBox(vLocal, uSize * 0.5, min(uRadius, min(uSize.x, uSize.y) * 0.5));
  float mask = clamp(0.5 - sd * uDpr, 0.0, 1.0);
  vec2 local = vLocal / uSize + 0.5;
  float cardAspect = uSize.x / uSize.y;
  float imageAspect = uImage.x / max(uImage.y, 1.0);
  vec2 scale = imageAspect > cardAspect ? vec2(cardAspect / imageAspect, 1.0) : vec2(1.0, imageAspect / cardAspect);
  scale /= 1.08;
  vec2 uv = vec2(local.x, 1.0 - local.y);
  uv = (uv - 0.5) * scale + 0.5;
  uv.x += uShift * (1.0 - scale.x) * 0.5;
  vec3 image = texture(tMap, uv).rgb;
  vec3 color = mix(uPlaceholder, image, uReady);
  float alpha = mask * uAlpha;
  fragColor = vec4(color * alpha, alpha);
}
`;

const lensVertex = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const lensFragment = `#version 300 es
precision highp float;
uniform sampler2D tScene;
uniform vec2 uResolution;
uniform float uDpr;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform float uAngle;
uniform float uExponent;
uniform float uInner;
uniform float uOuter;
uniform float uFlow;
uniform float uCurl;
uniform float uDispersion;
uniform float uStrength;
uniform float uSceneAlpha;
out vec4 fragColor;

void main() {
  vec2 frag = gl_FragCoord.xy / uDpr;
  vec2 uv = frag / uResolution;
  vec2 rel = frag - vec2(uCenter.x, uResolution.y - uCenter.y);
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  vec2 local = vec2(ca * rel.x + sa * rel.y, -sa * rel.x + ca * rel.y);
  vec2 k = max(abs(local) / uHalf, vec2(1e-5));
  float nd = pow(pow(k.x, uExponent) + pow(k.y, uExponent), 1.0 / uExponent);
  vec2 grad = pow(k, vec2(uExponent - 1.0)) * sign(local) / uHalf * pow(nd, 1.0 - uExponent);
  float glen = max(length(grad), 1e-6);
  float edge = (nd - 1.0) / glen;
  vec2 outward = grad / glen;
  vec2 normal = vec2(ca * outward.x - sa * outward.y, sa * outward.x + ca * outward.y);
  vec2 along = vec2(-normal.y, normal.x);

  float t = clamp((edge + uInner) / (uInner + uOuter), 0.0, 1.0);
  float ramp = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  float slope = 16.0 * t * t * (1.0 - t) * (1.0 - t);
  float reachX = rel.x / (uResolution.x * 0.5);
  float side = smoothstep(0.02, 0.3, abs(reachX)) * (uCurl == 0.0 ? sign(reachX) : uCurl);
  float lift = ramp * side * uFlow * uStrength;
  vec2 swirl = along * along.y * side * slope * uFlow * uStrength * 0.35;
  vec2 drift = vec2(0.0, -lift) - swirl;
  vec2 shifted = uv + drift / uResolution;

  vec2 texels = uResolution * uDpr;
  vec2 gx = dFdx(shifted);
  vec2 gy = dFdy(shifted);
  gx *= min(1.0, 3.0 / max(length(gx * texels), 1e-4));
  gy *= min(1.0, 3.0 / max(length(gy * texels), 1e-4));

  vec4 color = textureGrad(tScene, shifted, gx, gy);
  vec2 spread = vec2(0.0, side * slope * uFlow * uStrength) / uResolution * uDispersion;
  float spreadPx = length(spread * texels);
  if (color.a > 0.002 && spreadPx > 0.25) {
    vec3 base = color.rgb / color.a;
    vec3 sumColor = vec3(0.0);
    vec3 sumWeight = vec3(0.0);
    for (int i = 0; i < ${TAPS}; i++) {
      float s = (float(i) + 0.5) / float(${TAPS});
      vec4 c = textureGrad(tScene, shifted + spread * (s - 0.5), gx, gy);
      vec3 w = max(1.0 - abs(vec3(s) - vec3(0.15, 0.5, 0.85)) * 2.6, 0.0) * c.a;
      sumColor += c.rgb * (w / max(c.a, 0.002));
      sumWeight += w;
    }
    vec3 split = mix(base, sumColor / max(sumWeight, vec3(1e-4)), clamp(sumWeight * 2.0, 0.0, 1.0));
    color.rgb = mix(color.rgb, clamp(split, 0.0, 1.0) * color.a, smoothstep(0.25, 1.5, spreadPx));
  }

  fragColor = color * uSceneAlpha;
}
`;

const FlexCarousel = ({
  items,
  preset = 'liquid',
  intro = 'rise',
  cardHeight = 0.46,
  gap = 14,
  radius = 16,
  fit = 'wide',
  lensWidth,
  lensHeight,
  tilt,
  roundness,
  bend,
  reach,
  curl,
  dispersion,
  liquid,
  followCursor,
  squeeze = 0.2,
  drift = 38,
  captureWheel = false,
  onChange,
  onSelect,
  onHover,
  onReady,
  className = '',
  cursorLabel,
  cursorHoverLabel,
  style,
  label = 'Project carousel'
}: FlexCarouselProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<Settings | null>(null);
  const itemsRef = useRef<FlexCarouselItem[]>(items);
  const callbacksRef = useRef({ onChange, onSelect, onHover, onReady });
  const [active, setActive] = useState(0);

  const base = BEND_PRESETS[preset] || BEND_PRESETS.liquid;
  const pick = <K extends keyof PresetValues>(value: PresetValues[K] | undefined, key: K): PresetValues[K] =>
    value === undefined || value === null ? base[key] : value;

  useEffect(() => {
    itemsRef.current = items;
    callbacksRef.current = { onChange, onSelect, onHover, onReady };
    settingsRef.current = {
      intro,
      cardHeight,
      gap,
      radius,
      fit,
      lensWidth: pick(lensWidth, 'lensWidth'),
      lensHeight: pick(lensHeight, 'lensHeight'),
      tilt: pick(tilt, 'tilt'),
      roundness: pick(roundness, 'roundness'),
      bend: pick(bend, 'bend'),
      reach: pick(reach, 'reach'),
      curl: pick(curl, 'curl'),
      dispersion: pick(dispersion, 'dispersion'),
      liquid: pick(liquid, 'liquid'),
      followCursor: pick(followCursor, 'followCursor'),
      squeeze,
      drift,
      captureWheel
    };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio || 1, MAX_DPR), alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    const gl = renderer.gl;
    if (!renderer.isWebgl2) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return undefined;
    }
    gl.clearColor(0, 0, 0, 0);
    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    container.prepend(canvas);

    const cardProgram = new Program(gl, {
      vertex: cardVertex,
      fragment: cardFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tMap: { value: new Texture(gl) },
        uRect: { value: [0, 0, 1, 1] },
        uResolution: { value: [1, 1] },
        uSize: { value: [1, 1] },
        uImage: { value: [1, 1] },
        uRadius: { value: 16 },
        uAlpha: { value: 1 },
        uReady: { value: 0 },
        uShift: { value: 0 },
        uDpr: { value: 1 },
        uPlaceholder: { value: [0.5, 0.5, 0.5] }
      }
    });
    cardProgram.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const cardMesh = new Mesh(gl, { geometry: new Plane(gl), program: cardProgram });

    const target = new RenderTarget(gl, { width: 2, height: 2, depth: false, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR });

    const lensUniforms = {
      tScene: { value: target.texture },
      uResolution: { value: [1, 1] },
      uDpr: { value: 1 },
      uCenter: { value: [0, 0] },
      uHalf: { value: [1, 1] },
      uAngle: { value: 0 },
      uExponent: { value: 2 },
      uInner: { value: 60 },
      uOuter: { value: 80 },
      uFlow: { value: 0 },
      uCurl: { value: 0 },
      uDispersion: { value: 0 },
      uStrength: { value: 0 },
      uSceneAlpha: { value: 0 }
    };
    const lensMesh = new Mesh(gl, {
      geometry: new Triangle(gl),
      program: new Program(gl, { vertex: lensVertex, fragment: lensFragment, uniforms: lensUniforms, depthTest: false, depthWrite: false })
    });

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const anisotropy = renderer.getExtension('EXT_texture_filter_anisotropic') ? (coarse ? 2 : 8) : 0;
    // posters wait until the section is close (they are ~0.5 MB at full size)
    let near = false;

    let slots: Slot[] = [];
    let width = 1;
    let height = 1;
    let pos = 0;
    let vel = 0;
    let goal = 0;
    let mode = 'spring';
    let wheelAt = 0;
    let raf = 0; // 1 while a frame is scheduled on the shared GSAP ticker
    let last = performance.now();
    let visible = false;
    let introGate = false;
    let alive = true;
    let dirty = true;
    let skipDraw = 0; // ticks skipped while the page scrolls
    let activeIndex = -1;
    let interactedAt = -Infinity;
    let hasFocus = false;
    let paused = false;
    let layout: Metrics | null = null;
    let resnap = false;
    let hover = '';
    let hoverIndex = -1;
    let energy = 0;
    let lastPos = 0;
    let deform = 0;
    let deformVel = 0;
    const lens = { x: 0, y: 0, vx: 0, vy: 0, ready: false };
    const pointer = {
      x: 0,
      y: 0,
      over: false,
      down: false,
      id: -1,
      startX: 0,
      startY: 0,
      startPos: 0,
      dragging: false,
      touch: false,
      samples: [] as { x: number; t: number }[]
    };
    const introState = { kind: 'none', t: 0, running: false, done: false, readyAt: 0 };
    let instances: Instance[] = [];

    const toViewport = (inst: Instance): HoverRect => {
      const r = container.getBoundingClientRect();
      return { left: r.left + inst.x0, top: r.top + inst.y0, width: inst.x1 - inst.x0, height: inst.y1 - inst.y0 };
    };

    // Only a few videos decode at once: the cards nearest the centre (3 on wide screens, 1 on
    // phones) plus the hovered one. Each video loads lazily the first time it is wanted; the
    // rest keep their poster (or last frame). Nothing plays while the carousel is off screen,
    // the tab is hidden, or the carousel is paused for the pop-up preview.
    let wanted = new Set<number>();
    let wantedKey = '';
    let videosOn = false;
    const syncVideos = () => {
      slots.forEach((slot, i) => {
        const v = slot.video;
        if (!v) return;
        if (videosOn && !paused && wanted.has(i)) {
          if (v.preload !== 'auto') {
            v.preload = 'auto';
            v.load();
          }
          if (v.paused) v.play().catch(() => {});
        } else if (!v.paused) v.pause();
      });
    };
    const playVideos = (on: boolean) => {
      videosOn = on && !document.hidden;
      syncVideos();
    };
    const setWanted = (next: number[]) => {
      const key = next.slice().sort((a, b) => a - b).join(',');
      if (key === wantedKey) return;
      wantedKey = key;
      wanted = new Set(next);
      syncVideos();
    };

    const loadSlot = (item: FlexCarouselItem, index: number): Slot => {
      const texture = new Texture(gl, { generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR, anisotropy });
      const slot: Slot = {
        item,
        index,
        texture,
        aspect: 1.6,
        loaded: false,
        failed: false,
        ready: 0,
        color: [0.1, 0.1, 0.12],
        image: [1, 1],
        video: null,
        videoReady: false,
        frameDirty: false,
        requested: false,
        loadImage: () => {},
        dispose: () => {}
      };
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        if (!alive || !slots.includes(slot)) return;
        if (!slot.videoReady) {
          texture.image = image;
          texture.needsUpdate = true;
          slot.image = [image.naturalWidth || 1, image.naturalHeight || 1];
        }
        slot.aspect = (image.naturalWidth || 1) / (image.naturalHeight || 1);
        try {
          const probe = document.createElement('canvas');
          probe.width = 8;
          probe.height = 8;
          const ctx = probe.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(image, 0, 0, 8, 8);
            const data = ctx.getImageData(0, 0, 8, 8).data;
            const avg = [0, 0, 0];
            for (let i = 0; i < data.length; i += 4) {
              avg[0] += data[i];
              avg[1] += data[i + 1];
              avg[2] += data[i + 2];
            }
            slot.color = avg.map((v) => v / 64 / 255);
          }
        } catch {
          /* keep placeholder */
        }
        slot.loaded = true;
        dirty = true;
        start();
      };
      image.onerror = () => {
        if (!alive) return;
        slot.failed = true;
        dirty = true;
        start();
      };
      const wantSmall = () => {
        const s = settingsRef.current;
        const cardW = (s ? s.cardHeight : 0.46) * Math.max(1, container.clientHeight) * (FIT_ASPECT[s?.fit || 'wide'] || 1.6);
        return !!item.srcSmall && cardW * renderer.dpr <= 700;
      };
      slot.loadImage = () => {
        if (slot.requested) return;
        slot.requested = true;
        if (index === 0) introState.readyAt = performance.now();
        image.src = wantSmall() ? item.srcSmall! : item.src;
      };
      if (near) slot.loadImage();

      let video: HTMLVideoElement | null = null;
      let rvfc = 0;
      if (item.video && !reducedMotion) {
        video = document.createElement('video');
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('muted', '');
        video.preload = 'none';
        video.src = item.video;
        const markFrame = () => {
          slot.frameDirty = true;
          const vv = video as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number };
          if (vv.requestVideoFrameCallback) rvfc = vv.requestVideoFrameCallback(markFrame);
        };
        video.addEventListener('loadeddata', () => {
          if (!alive || !video) return;
          slot.videoReady = true;
          slot.image = [video.videoWidth || 1, video.videoHeight || 1];
          if (coarse) {
            // a mipmap rebuild for every decoded frame is the costliest part of a video upload
            texture.generateMipmaps = false;
            texture.minFilter = gl.LINEAR;
          }
          texture.image = video;
          texture.needsUpdate = true;
          slot.loaded = true;
          const vv = video as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number };
          if (vv.requestVideoFrameCallback) rvfc = vv.requestVideoFrameCallback(markFrame);
          dirty = true;
          start();
        });
        slot.video = video;
      }

      slot.dispose = () => {
        image.onload = null;
        image.onerror = null;
        if (video) {
          const vv = video as HTMLVideoElement & { cancelVideoFrameCallback?: (n: number) => void };
          if (rvfc && vv.cancelVideoFrameCallback) vv.cancelVideoFrameCallback(rvfc);
          video.pause();
          video.removeAttribute('src');
          video.load();
        }
        gl.deleteTexture(texture.texture);
      };
      return slot;
    };

    const setItems = (next: FlexCarouselItem[]) => {
      slots.forEach((slot) => slot.dispose());
      slots = next.map(loadSlot);
      activeIndex = -1;
      layout = null;
      resnap = true;
      introState.readyAt = performance.now();
      dirty = true;
      if (visible) playVideos(true);
      start();
    };

    const metrics = (s: Settings): Metrics => {
      const cardH = Math.max(24, s.cardHeight * height);
      const fixed = FIT_ASPECT[s.fit];
      const widths = slots.map((slot) => (fixed || slot.aspect) * cardH);
      const centers: number[] = [];
      let cursor = 0;
      for (let i = 0; i < widths.length; i++) {
        centers.push(cursor + widths[i] / 2);
        cursor += widths[i] + s.gap;
      }
      return { cardH, widths, centers, gap: s.gap, loop: Math.max(cursor, 1) };
    };

    const nearest = (m: Metrics, at: number) => {
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < m.centers.length; i++) {
        const dist = Math.abs(wrap(m.centers[i] - at, m.loop));
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      return best;
    };

    const snapPoint = (m: Metrics, at: number) => {
      const i = nearest(m, at);
      return at + wrap(m.centers[i] - at, m.loop);
    };

    const remap = (from: Metrics, to: Metrics, at: number) => {
      const i = nearest(from, at);
      const offset = wrap(at - from.centers[i], from.loop);
      const cycles = Math.round((at - offset - from.centers[i]) / from.loop);
      return cycles * to.loop + to.centers[i] + offset * (to.widths[i] / from.widths[i]);
    };

    const step = (m: Metrics, delta: number) => {
      let at = snapPoint(m, goal);
      let index = nearest(m, at);
      const n = m.centers.length;
      for (let k = 0; k < Math.abs(delta); k++) {
        const next = (index + (delta > 0 ? 1 : n - 1)) % n;
        const distance = delta > 0 ? m.widths[index] / 2 + m.gap + m.widths[next] / 2 : -(m.widths[next] / 2 + m.gap + m.widths[index] / 2);
        at += distance;
        index = next;
      }
      goal = at;
      mode = 'spring';
      dirty = true;
      start();
    };

    const goTo = (m: Metrics, index: number) => {
      const i = ((index % m.centers.length) + m.centers.length) % m.centers.length;
      goal = goal + wrap(m.centers[i] - goal, m.loop);
      mode = 'spring';
      dirty = true;
      start();
    };

    const skipIntro = () => {
      if (introState.running) introState.t = 1;
    };

    const introEffects = () => {
      const t = introState.running ? introState.t : introState.done ? 1 : 0;
      const e: IntroEffects = { sceneAlpha: 1, strength: 1, card: null };
      if (!introState.done && !introState.running) {
        e.sceneAlpha = 0;
        e.strength = 0;
        return e;
      }
      if (t >= 1) return e;
      const kind = introState.kind;
      if (kind === 'rise') {
        e.strength = easeInOut((t - 0.3) / 0.65);
        e.card = (rel) => {
          const delay = Math.min(Math.abs(rel) / (width * 0.6), 1) * 0.34;
          const local = clamp01((t - delay) / 0.6);
          return { alpha: clamp01(local * 4), x: 0, y: (1 - easeOutQuint(local)) * height * 0.62, scale: 0.5 + 0.5 * easeInOut((local - 0.18) / 0.82) };
        };
      } else if (kind === 'bloom') {
        e.strength = easeInOut((t - 0.2) / 0.8);
        e.card = (rel) => {
          const delay = Math.min(Math.abs(rel) / (width * 0.6), 1) * 0.25;
          const local = easeOut((t - delay) / 0.55);
          return { alpha: local, x: 0, y: 0, scale: 0.92 + 0.08 * local };
        };
      } else {
        e.sceneAlpha = easeOut(t);
        e.strength = easeOut(t);
      }
      return e;
    };

    const beginIntro = (s: Settings) => {
      const kind = reducedMotion && s.intro !== 'none' ? 'fade' : s.intro;
      introState.kind = INTRO_DURATION[kind] ? kind : 'none';
      introState.running = introState.kind !== 'none';
      introState.done = !introState.running;
      introState.t = 0;
    };

    let resizePending = false;
    const applyResize = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      renderer.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(PIXEL_BUDGET / (width * height)));
      renderer.setSize(width, height);
      target.setSize(Math.max(2, Math.round(width * renderer.dpr)), Math.max(2, Math.round(height * renderer.dpr)));
      lensUniforms.tScene.value = target.texture;
      dirty = true;
    };

    const resize = () => {
      resizePending = true;
      start();
    };

    // Returns whether another frame is needed.
    const frame = (now: number): boolean => {
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      if (!alive) return false;
      const s = settingsRef.current;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!s || !slots.length) return visible;

      const m = metrics(s);
      const n = slots.length;
      let animating = false;

      if (resnap) {
        goal = snapPoint(m, goal);
        pos = goal;
        vel = 0;
        resnap = false;
      } else if (layout && layout.loop !== m.loop) {
        pos = remap(layout, m, pos);
        goal = remap(layout, m, goal);
        pointer.startPos = pos + (pointer.x - pointer.startX);
        animating = true;
      }
      layout = m;

      if (!introState.running && !introState.done && introGate) {
        const allSettled = slots.every((slot) => slot.loaded || slot.failed);
        if (allSettled || now - introState.readyAt > 2500) {
          goal = snapPoint(m, goal);
          pos = goal;
          beginIntro(s);
        }
      }
      if (introState.running) {
        introState.t = Math.min(1, introState.t + dt / (INTRO_DURATION[introState.kind] || 1));
        if (introState.t >= 1) {
          introState.running = false;
          introState.done = true;
        }
        animating = true;
      }

      // Continuous drift (autoplay) — pauses on hover, focus, drag, external pause and reduced motion.
      const drifting =
        s.drift > 0 && !reducedMotion && introState.done && !paused && !pointer.over && !pointer.down && !hasFocus && mode !== 'wheel' && now - interactedAt > 1600;
      if (drifting) {
        goal += s.drift * dt;
        animating = true;
      }

      if (mode === 'wheel' && now - wheelAt > 150) {
        goal = snapPoint(m, goal);
        mode = 'spring';
      }
      if (!pointer.dragging) {
        const stiffness = mode === 'wheel' ? 80 : 55;
        const damping = 2 * Math.sqrt(stiffness);
        const steps = Math.ceil(dt / (1 / 240));
        const h = dt / steps;
        for (let i = 0; i < steps; i++) {
          const acc = stiffness * (goal - pos) - damping * vel;
          vel += acc * h;
          pos += vel * h;
        }
        if (Math.abs(goal - pos) < 0.05 && Math.abs(vel) < 0.5) {
          pos = goal;
          vel = 0;
        } else {
          animating = true;
        }
      } else {
        animating = true;
      }

      if (Math.abs(pos) > m.loop * 8) {
        const shift = Math.round(pos / m.loop) * m.loop;
        pos -= shift;
        goal -= shift;
        pointer.startPos -= shift;
      }

      const current = nearest(m, pos);
      if (current !== activeIndex) {
        activeIndex = current;
        setActive(current);
        callbacksRef.current.onChange?.(current, itemsRef.current[current]);
      }

      const travel = Math.abs(pos - lastPos) / dt;
      lastPos = pos;
      const energyTarget = reducedMotion ? 0 : Math.min(travel / 2600, 1);
      energy += (energyTarget - energy) * (1 - Math.exp(-dt / (energyTarget > energy ? 0.07 : 0.35)));
      if (energy > 0.001) animating = true;
      const liquidAmount = reducedMotion ? 0 : s.liquid;
      const push = Math.max(-1, Math.min(1, vel / 2200));
      const deformStiffness = 120;
      const deformDamping = 2 * Math.sqrt(deformStiffness) * 0.32;
      deformVel += (deformStiffness * (push - deform) - deformDamping * deformVel) * dt;
      deform += deformVel * dt;
      if (Math.abs(deform) > 0.0005 || Math.abs(deformVel) > 0.005) animating = true;

      const effects = introEffects();

      const homeX = width / 2;
      const homeY = height / 2;
      const follow = s.followCursor && pointer.over && !pointer.dragging && !pointer.touch;
      const aimX = follow ? pointer.x : homeX;
      const aimY = follow ? pointer.y : homeY;
      if (!lens.ready) {
        lens.x = homeX;
        lens.y = homeY;
        lens.ready = true;
      }
      const lensK = 110;
      const lensC = 2 * Math.sqrt(lensK) * 0.8;
      lens.vx += (lensK * (aimX - lens.x) - lensC * lens.vx) * dt;
      lens.vy += (lensK * (aimY - lens.y) - lensC * lens.vy) * dt;
      lens.x += lens.vx * dt;
      lens.y += lens.vy * dt;
      if (Math.abs(aimX - lens.x) + Math.abs(aimY - lens.y) > 0.2 || Math.abs(lens.vx) + Math.abs(lens.vy) > 0.5) animating = true;

      let halfW = (s.lensWidth * width) / 2;
      let halfH = (s.lensHeight * width) / 2;
      const squash = Math.abs(deform) * liquidAmount;
      halfW *= 1 + squash * 0.16;
      halfH *= 1 - squash * 0.08;
      const lensX = lens.x - deform * 14 * liquidAmount;

      let videoFrame = false;
      // while the page scrolls, video frames are not uploaded to the GPU (each upload is a full
      // texture copy); they catch up on the first frame after scrolling stops
      const scrolling = !pointer.dragging && document.documentElement.classList.contains('isScrolling');
      for (let i = 0; i < n; i++) {
        const slot = slots[i];
        if (slot.loaded && slot.ready < 1) {
          slot.ready = Math.min(1, slot.ready + dt / 0.45);
          animating = true;
        }
        if (slot.videoReady && slot.video && !slot.video.paused) {
          // Without requestVideoFrameCallback, refresh every frame while playing.
          const hasRvfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
          if (!hasRvfc) slot.frameDirty = true;
          if (slot.frameDirty && !scrolling) {
            slot.texture.needsUpdate = true;
            slot.frameDirty = false;
            videoFrame = true;
          }
          animating = true;
        }
      }

      const waiting = !introState.done;
      const wantsDraw = dirty || animating || videoFrame || pointer.dragging;
      // While the page itself is scrolling, draw every third tick (~20fps): the carousel is just
      // passing by (the canvas itself still moves with the page at full rate on the compositor),
      // and its two passes + mipmap rebuild compete with the page for every frame.
      const lowRate = wantsDraw && !pointer.dragging && document.documentElement.classList.contains('isScrolling');
      if (lowRate) skipDraw = (skipDraw + 1) % 3;
      else skipDraw = 0;
      if (lowRate && skipDraw !== 0) {
        dirty = true;
      } else if (wantsDraw) {
        dirty = false;
        instances = [];
        const dpr = renderer.dpr;
        cardProgram.uniforms.uResolution.value = [width, height];
        cardProgram.uniforms.uDpr.value = dpr;
        cardProgram.uniforms.uRadius.value = s.radius;
        const shrink = 1 - clamp01(s.squeeze) * energy;
        const draws: Draw[] = [];
        for (let i = 0; i < n; i++) {
          const w = m.widths[i];
          const baseRel = wrap(m.centers[i] - pos, m.loop);
          for (let k = -3; k <= 3; k++) {
            const rel = baseRel + k * m.loop;
            if (Math.abs(rel) - w / 2 > width + 40) continue;
            const fx = effects.card ? effects.card(rel) : null;
            const x = homeX + rel + (fx ? fx.x : 0);
            const scale = shrink * (fx ? fx.scale : 1);
            const alpha = fx ? fx.alpha : 1;
            const cw = w * scale;
            if (alpha <= 0.001 || x + cw / 2 < -40 || x - cw / 2 > width + 40) continue;
            draws.push({ i, rel, x, y: homeY + (fx ? fx.y : 0), cw, ch: m.cardH * scale, alpha });
          }
        }
        draws.sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel));
        {
          const maxPlaying = width < 760 ? 1 : 3;
          const near: number[] = [];
          for (let d = draws.length - 1; d >= 0 && near.length < maxPlaying; d--) {
            const dr = draws[d];
            if (dr.x + dr.cw / 2 < 0 || dr.x - dr.cw / 2 > width) continue;
            if (!near.includes(dr.i)) near.push(dr.i);
          }
          if (hoverIndex >= 0 && !near.includes(hoverIndex)) near.push(hoverIndex);
          setWanted(near);
        }
        let first = true;
        for (const draw of draws) {
          const slot = slots[draw.i];
          cardProgram.uniforms.tMap.value = slot.texture;
          cardProgram.uniforms.uRect.value = [draw.x, draw.y, draw.cw + 2, draw.ch + 2];
          cardProgram.uniforms.uSize.value = [draw.cw, draw.ch];
          cardProgram.uniforms.uImage.value = slot.image;
          cardProgram.uniforms.uAlpha.value = draw.alpha;
          cardProgram.uniforms.uReady.value = slot.ready;
          cardProgram.uniforms.uShift.value = reducedMotion ? 0 : Math.max(-1, Math.min(1, draw.rel / (width * 0.75)));
          cardProgram.uniforms.uPlaceholder.value = slot.color;
          renderer.render({ scene: cardMesh, target, clear: first });
          first = false;
          instances.push({ index: draw.i, x0: draw.x - draw.cw / 2, x1: draw.x + draw.cw / 2, y0: draw.y - draw.ch / 2, y1: draw.y + draw.ch / 2 });
        }
        if (first) {
          renderer.bindFramebuffer(target);
          gl.viewport(0, 0, target.width, target.height);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        renderer.bindFramebuffer();
        target.texture.bind();
        gl.generateMipmap(gl.TEXTURE_2D);

        lensUniforms.uResolution.value = [width, height];
        lensUniforms.uDpr.value = dpr;
        lensUniforms.uCenter.value = [lensX, lens.y];
        lensUniforms.uHalf.value = [Math.max(halfW, 1), Math.max(halfH, 1)];
        lensUniforms.uAngle.value = (s.tilt * Math.PI) / 180;
        lensUniforms.uExponent.value = 2 + Math.pow(1 - clamp01(s.roundness), 1.5) * 10;
        const spanW = Math.max(halfW, 1);
        const spanH = Math.max(halfH, 1);
        const inner = Math.max(4, s.reach * (spanW + spanH) * 0.5);
        lensUniforms.uInner.value = inner;
        lensUniforms.uOuter.value = inner * 1.6;
        lensUniforms.uFlow.value = s.bend * (spanW + spanH) * 0.45;
        lensUniforms.uCurl.value = s.curl === 'rise' ? 1 : s.curl === 'fall' ? -1 : 0;
        lensUniforms.uDispersion.value = s.dispersion * 0.12 * (1 + Math.abs(deform) * liquidAmount * 1.2);
        lensUniforms.uStrength.value = effects.strength;
        lensUniforms.uSceneAlpha.value = effects.sceneAlpha;
        renderer.render({ scene: lensMesh });
      }

      // Hover: only cards near the centre (inside the flat part of the lens) open the preview.
      let nextHover = '';
      let nextIndex = -1;
      let hitInst: Instance | undefined;
      if (pointer.over && !pointer.dragging && !pointer.touch && introState.done) {
        hitInst = instances.find(
          (inst) => pointer.x >= inst.x0 && pointer.x <= inst.x1 && pointer.y >= inst.y0 && pointer.y <= inst.y1 && Math.abs((inst.x0 + inst.x1) / 2 - width / 2) < width * 0.36
        );
        if (hitInst) {
          nextHover = 'open';
          nextIndex = hitInst.index;
        }
      }
      if (nextHover !== hover) {
        hover = nextHover;
        if (hover) container.setAttribute('data-hover', hover);
        else container.removeAttribute('data-hover');
      }
      if (nextIndex !== hoverIndex) {
        hoverIndex = nextIndex;
        callbacksRef.current.onHover?.(nextIndex, hitInst ? toViewport(hitInst) : null);
      }

      return visible && (animating || waiting || dirty || pointer.down);
    };

    // One listener on the shared ticker while frames are needed; it detaches itself when idle.
    // (Never re-added from inside its own tick, so a frame cannot run twice per tick.)
    const onTick = () => {
      if (!frame(performance.now())) {
        gsap.ticker.remove(onTick);
        raf = 0;
      }
    };
    const schedule = () => {
      if (raf) return;
      raf = 1;
      gsap.ticker.add(onTick);
    };

    const start = () => {
      if (raf || !visible || !alive) return;
      last = performance.now();
      schedule();
    };

    const localPoint = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== undefined && e.button > 0) return;
      skipIntro();
      const [x, y] = localPoint(e);
      pointer.down = true;
      pointer.id = e.pointerId;
      pointer.touch = e.pointerType === 'touch';
      pointer.startX = x;
      pointer.startY = y;
      pointer.x = x;
      pointer.y = y;
      pointer.startPos = pos;
      pointer.dragging = false;
      pointer.samples = [{ x, t: performance.now() }];
      interactedAt = performance.now();
      if (Math.abs(vel) > 40) {
        goal = pos;
        vel = 0;
      }
      dirty = true;
      start();
    };

    const onPointerMove = (e: PointerEvent) => {
      const [x, y] = localPoint(e);
      pointer.x = x;
      pointer.y = y;
      pointer.over = true;
      if (e.pointerType) pointer.touch = e.pointerType === 'touch';
      if (pointer.down && e.pointerId === pointer.id) {
        const dx = x - pointer.startX;
        const dy = y - pointer.startY;
        const slop = pointer.touch ? 10 : 5;
        if (!pointer.dragging) {
          if (pointer.touch && Math.abs(dy) > slop && Math.abs(dy) > Math.abs(dx)) {
            pointer.down = false;
            return;
          }
          if (Math.abs(dx) > slop) {
            pointer.dragging = true;
            pointer.startX = x;
            pointer.startPos = pos;
            try {
              container.setPointerCapture(e.pointerId);
            } catch {
              pointer.dragging = true;
            }
            container.setAttribute('data-dragging', '');
          }
        }
        if (pointer.dragging) {
          pos = pointer.startPos - (x - pointer.startX);
          goal = pos;
          vel = 0;
          const now = performance.now();
          pointer.samples.push({ x, t: now });
          while (pointer.samples.length > 2 && now - pointer.samples[0].t > 100) pointer.samples.shift();
        }
      }
      dirty = true;
      start();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointer.down || e.pointerId !== pointer.id) return;
      pointer.down = false;
      container.removeAttribute('data-dragging');
      const s = settingsRef.current;
      if (!s) return;
      const m = metrics(s);
      interactedAt = performance.now();
      if (pointer.dragging) {
        pointer.dragging = false;
        const now = performance.now();
        const first = pointer.samples[0];
        const lastSample = pointer.samples[pointer.samples.length - 1];
        let velocity = 0;
        if (first && lastSample && lastSample.t > first.t && now - lastSample.t < 70) {
          velocity = -((lastSample.x - first.x) / (lastSample.t - first.t)) * 1000;
        }
        vel = velocity;
        const landing = snapPoint(m, pos + velocity * 0.32);
        goal = landing;
        if (Math.abs(velocity) > 400 && Math.abs(landing - pos) < 1) step(m, velocity > 0 ? 1 : -1);
        mode = 'spring';
        start();
        return;
      }
      const [x, y] = localPoint(e);
      const hit = instances.find((inst) => x >= inst.x0 && x <= inst.x1 && y >= inst.y0 && y <= inst.y1);
      if (!hit) return;
      callbacksRef.current.onSelect?.(hit.index, itemsRef.current[hit.index], toViewport(hit));
    };

    const onPointerLeave = () => {
      pointer.over = false;
      dirty = true;
      start();
    };

    const onPointerCancel = () => {
      pointer.down = false;
      pointer.dragging = false;
      container.removeAttribute('data-dragging');
      const s = settingsRef.current;
      if (!s) return;
      goal = snapPoint(metrics(s), pos);
      mode = 'spring';
      start();
    };

    const onWheel = (e: WheelEvent) => {
      const s = settingsRef.current;
      if (!s || e.ctrlKey) return;
      let dx = e.deltaX;
      let dy = e.deltaY;
      if (e.shiftKey && Math.abs(dx) < Math.abs(dy)) {
        dx = dy;
        dy = 0;
      }
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
      const horizontal = Math.abs(dx) > Math.abs(dy);
      if (!horizontal && !s.captureWheel) return;
      e.preventDefault();
      skipIntro();
      interactedAt = performance.now();
      const delta = Math.max(-120, Math.min(120, (horizontal ? dx : dy) * unit));
      goal += delta * 1.25;
      mode = 'wheel';
      wheelAt = performance.now();
      start();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const s = settingsRef.current;
      if (!s) return;
      const m = metrics(s);
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        skipIntro();
        interactedAt = performance.now();
        step(m, 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        skipIntro();
        interactedAt = performance.now();
        step(m, -1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goTo(m, 0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goTo(m, slots.length - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (activeIndex < 0) return;
        goTo(m, activeIndex);
        const inst = instances.find((i) => i.index === activeIndex && Math.abs((i.x0 + i.x1) / 2 - width / 2) < width * 0.3);
        callbacksRef.current.onSelect?.(activeIndex, itemsRef.current[activeIndex], inst ? toViewport(inst) : null);
      }
    };

    const onFocus = () => {
      hasFocus = true;
    };
    const onBlur = () => {
      hasFocus = false;
    };
    const onVisibility = () => {
      if (document.hidden) playVideos(false);
      else if (visible) {
        playVideos(true);
        start();
      }
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointercancel', onPointerCancel);
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('keydown', onKeyDown);
    container.addEventListener('focus', onFocus);
    container.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    // Render (and decode video) only while the carousel is actually on screen.
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (entry.intersectionRatio > 0.3) introGate = true;
        if (visible) {
          near = true;
          slots.forEach((slot) => slot.loadImage());
        }
        playVideos(visible);
        start();
      },
      { threshold: [0, 0.3, 0.6] }
    );
    intersectionObserver.observe(container);
    // ...and not while the intro plays (decoding a dozen posters would cost it frames)
    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearObserver.disconnect();
        offLoader = whenLoaderDone(() => {
          near = true;
          slots.forEach((slot) => slot.loadImage());
          // Warm up: once the hero name has rolled in (~2.4s after the intro), draw one invisible
          // frame in idle time, so the first real frame does not pay for shader/target setup
          // while the section scrolls in.
          const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
          const warm = () => {
            if (!alive || visible) return;
            dirty = true;
            frame(performance.now());
          };
          warmTimer = window.setTimeout(() => {
            if (w.requestIdleCallback) w.requestIdleCallback(warm, { timeout: 1500 });
            else warm();
          }, 2400);
        });
      },
      { rootMargin: '900px 0px' }
    );
    let offLoader = () => {};
    let warmTimer = 0;
    nearObserver.observe(container);

    callbacksRef.current.onReady?.({
      setPaused: (p: boolean) => {
        paused = p;
        syncVideos();
        if (!p) interactedAt = performance.now() - 1200;
        start();
      },
      nudge: (px: number) => {
        if (!introState.done || pointer.down || reducedMotion) return;
        goal += px;
        start();
      }
    });

    resize();
    setItems(itemsRef.current);

    return () => {
      alive = false;
      visible = false;
      gsap.ticker.remove(onTick);
      raf = 0;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      nearObserver.disconnect();
      offLoader();
      window.clearTimeout(warmTimer);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('pointercancel', onPointerCancel);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('focus', onFocus);
      container.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      slots.forEach((slot) => slot.dispose());
      slots = [];
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = items[active] || items[0];
  const text = current ? current.title || current.alt || `Item ${active + 1}` : '';

  return (
    <div
      ref={containerRef}
      className={className}
      data-cursor={cursorLabel}
      data-cursor-hover={cursorHoverLabel}
      style={{ position: 'relative', width: '100%', height: '100%', outline: 'none', touchAction: 'pan-y', userSelect: 'none', overflow: 'hidden', ...style }}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">{`${text}, ${active + 1} of ${items.length}. Press Enter to preview.`}</div>
    </div>
  );
};

export default FlexCarousel;
