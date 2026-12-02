// Single source of truth for every word and link on the site.
// Only real content: project copy comes from the previous site (index.html on main),
// oxynui.com's own description, and Khubaib's profile notes. Do not invent stats or copy.

export const SITE_URL = 'https://khubaibnazeer.me';

export const profile = {
  name: 'Khubaib Nazeer',
  first: 'Khubaib',
  last: 'Nazeer',
  description:
    'Khubaib Nazeer is the co-founder of Oxyn UI, a Rust UI component library for AI agents, and a BS Computer Science student at FAST NUCES Lahore. Portfolio of his projects: Oxyn UI, Thruline, GitAtlas, Echo Drift, CogniVision, Bite Balance, Goblin Grit and POP Rush.',
  email: 'khubaibnazeer8@gmail.com',
  location: 'Lahore, Pakistan',
  university: 'FAST NUCES Lahore',
  degree: 'BS Computer Science',
  portrait: '/media/profile/portrait.webp',
  portraitJpg: '/media/profile/portrait-600.jpg',
  links: {
    github: 'https://github.com/Khubaib7-del',
    linkedin: 'https://www.linkedin.com/in/khubaib-nazeer-039b47384/',
    x: 'https://x.com/KhubaibNazeer_',
    oxyn: 'https://oxynui.com'
  }
};

export type Project = {
  slug: string;
  name: string;
  oneLiner: string;
  description: string;
  tech: string[];
  live?: string;
  github?: string;
  loop: string;
  demo: string;
  poster: string;
};

const media = (slug: string) => ({
  loop: `/media/projects/${slug}/loop.mp4`,
  demo: `/media/projects/${slug}/demo.mp4`,
  poster: `/media/projects/${slug}/poster.webp`
});

export const projects: Project[] = [
  {
    slug: 'oxyn',
    name: 'Oxyn UI',
    oneLiner: 'Rust UI components for AI agents',
    description:
      'A Rust UI component library for AI agents: chat, tool calls, approvals and live runs for Dioxus and GPUI apps. Co-founded with Ismail Qureshi.',
    tech: ['Rust', 'Dioxus', 'GPUI', 'CLI', 'MCP'],
    live: 'https://oxynui.com',
    github: 'https://github.com/ismailqureshi72/Oxyn',
    ...media('oxyn')
  },
  {
    slug: 'thruline',
    name: 'Thruline',
    oneLiner: 'A companion layer for AI coding agents',
    description:
      'A companion layer for AI coding agents: persistent decision logs, a review queue, context-health monitoring, and cross-agent memory via MCP.',
    tech: ['Rust', 'TypeScript', 'MCP', 'VS Code Extension'],
    live: 'https://thruline-steel.vercel.app',
    github: 'https://github.com/Khubaib7-del/thruline',
    ...media('thruline')
  },
  {
    slug: 'gitatlas',
    name: 'GitAtlas',
    oneLiner: 'GitHub repos as interactive 3D worlds',
    description:
      'Transforms GitHub repos into interactive 3D worlds: city mode, force-directed graphs, and a Git timeline constellation, all running client-side.',
    tech: ['React', 'Three.js', 'TypeScript'],
    live: 'https://git-atlas-nu.vercel.app',
    github: 'https://github.com/Khubaib7-del/GitAtlas',
    ...media('gitatlas')
  },
  {
    slug: 'echo-drift',
    name: 'Echo Drift',
    oneLiner: 'A WebGL puzzle platformer',
    description:
      'A WebGL puzzle platformer: your past movements record as an "echo" that becomes a hazard you must outmaneuver to fix the timeline.',
    tech: ['React', 'TypeScript', 'PixiJS'],
    live: 'https://echo-drift.vercel.app',
    github: 'https://github.com/Khubaib7-del/Echo-Drift',
    ...media('echo-drift')
  },
  {
    slug: 'cognivision',
    name: 'CogniVision',
    oneLiner: 'Live attention and cheating-behavior detection',
    description:
      'Live student attention and cheating-behavior detection: an EfficientNet-B2 and custom YOLOv8 dual-detector pipeline with a FastAPI dashboard. 90.1% validation accuracy.',
    tech: ['Python', 'PyTorch', 'YOLOv8', 'FastAPI'],
    github: 'https://github.com/Khubaib7-del/Cognivision',
    ...media('cognivision')
  },
  {
    slug: 'bite-balance',
    name: 'Bite Balance',
    oneLiner: 'Full-stack meal planning and nutrition tracking',
    description:
      'A full-stack meal planning and nutrition tracking app: JWT auth, a PostgreSQL-backed API, and a React dashboard.',
    tech: ['React', 'Node.js', 'PostgreSQL'],
    github: 'https://github.com/Khubaib7-del/Bite-Balance',
    ...media('bite-balance')
  },
  {
    slug: 'goblin-grit',
    name: 'Goblin Grit',
    oneLiner: 'A pixel-art adventure with slash combat',
    description: 'A pixel-art adventure with platforming, jumping, and slash combat. Play the browser build or watch the gameplay demo.',
    tech: ['Browser game', 'Pixel art'],
    live: 'https://goblin-grit.vercel.app',
    github: 'https://github.com/Khubaib7-del/Goblin-Grit',
    ...media('goblin-grit')
  },
  {
    slug: 'pop-rush',
    name: 'POP Rush',
    oneLiner: 'A balloon-popping arcade game',
    description:
      'A balloon-popping arcade game written entirely in x86 Assembly: 3 modes, a 3-level Time Attack mode with ramping speed, and full screen-state flow.',
    tech: ['x86 Assembly'],
    github: 'https://github.com/Khubaib7-del/POP-RUSH',
    ...media('pop-rush')
  }
];

export const workNote = 'Eight projects, from Rust component kits to x86 games.';

export type Certificate = {
  title: string;
  issuer: string;
  date?: string;
  isoDate?: string;
  image: string;
  alt: string;
  verifyUrl?: string;
};

export const certificates: Certificate[] = [
  {
    title: 'Foundations of AI Engineering',
    issuer: 'Packt · Coursera',
    image: '/media/certificates/cert-1.webp',
    alt: 'Foundations of AI Engineering certificate, Packt via Coursera',
    verifyUrl: 'https://coursera.org/verify/UCK2NXR06ZTV'
  },
  {
    title: 'Intro to Programming',
    issuer: 'Kaggle',
    date: 'August 3, 2026',
    isoDate: '2026-08-03',
    image: '/media/certificates/cert-2.webp',
    alt: 'Intro to Programming certificate, Kaggle, August 3, 2026'
  },
  {
    title: 'AI Foundations',
    issuer: 'OpenAI Academy',
    date: 'August 2, 2026',
    isoDate: '2026-08-02',
    image: '/media/certificates/cert-3.webp',
    alt: 'AI Foundations certificate, OpenAI Academy, August 2, 2026',
    verifyUrl: 'https://academy.openai.com/public/certificate/mpfnob41w5'
  },
  {
    title: 'Supervised Machine Learning',
    issuer: 'DeepLearning.AI · Stanford · Coursera',
    date: 'July 29, 2026',
    isoDate: '2026-07-29',
    image: '/media/certificates/cert-4.webp',
    alt: 'Supervised Machine Learning: Regression and Classification certificate, DeepLearning.AI and Stanford University via Coursera, July 29, 2026'
  },
  {
    title: 'Google AI Professional Certificate',
    issuer: 'Google · Coursera',
    date: 'July 15, 2026',
    isoDate: '2026-07-15',
    image: '/media/certificates/cert-5.webp',
    alt: 'Google AI Professional Certificate, Google via Coursera, July 15, 2026',
    verifyUrl: 'https://coursera.org/verify/professional-cert/M6QQFIEAX05Y'
  }
];

export type StackItem = { id: string; name: string; color: string; icon: string };

/** Tech with real evidence in his repos and projects, grouped into the four beam clusters. Logos in /media/stack (Simple Icons / Devicon, original brand colours; near-black marks drawn in #EDEBE6). */
export const stackGroups: { key: string; items: StackItem[] }[] = [
  {
    key: 'languages',
    items: [
      { id: 'javascript', name: 'JavaScript', color: '#F7DF1E', icon: '/media/stack/javascript.svg' },
      { id: 'typescript', name: 'TypeScript', color: '#3178C6', icon: '/media/stack/typescript.svg' },
      { id: 'python', name: 'Python', color: '#3776AB', icon: '/media/stack/python.svg' },
      { id: 'rust', name: 'Rust', color: '#EDEBE6', icon: '/media/stack/rust.svg' },
      { id: 'kotlin', name: 'Kotlin', color: '#7F52FF', icon: '/media/stack/kotlin.svg' },
      { id: 'cplusplus', name: 'C++', color: '#00599C', icon: '/media/stack/cplusplus.svg' },
      { id: 'c', name: 'C', color: '#A8B9CC', icon: '/media/stack/c.svg' },
      { id: 'assembly', name: 'Assembly', color: '#EDEBE6', icon: '/media/stack/assembly.svg' },
      { id: 'html5', name: 'HTML5', color: '#E34F26', icon: '/media/stack/html5.svg' },
      { id: 'css', name: 'CSS', color: '#663399', icon: '/media/stack/css.svg' }
    ]
  },
  {
    key: 'frontend',
    items: [
      { id: 'react', name: 'React', color: '#61DAFB', icon: '/media/stack/react.svg' },
      { id: 'nextjs', name: 'Next.js', color: '#EDEBE6', icon: '/media/stack/nextjs.svg' },
      { id: 'expo', name: 'React Native / Expo', color: '#EDEBE6', icon: '/media/stack/expo.svg' },
      { id: 'tailwindcss', name: 'Tailwind CSS', color: '#06B6D4', icon: '/media/stack/tailwindcss.svg' },
      { id: 'threejs', name: 'Three.js', color: '#EDEBE6', icon: '/media/stack/threejs.svg' },
      { id: 'pixijs', name: 'PixiJS', color: '#E72264', icon: '/media/stack/pixijs.svg' },
      { id: 'gsap', name: 'GSAP', color: '#0AE448', icon: '/media/stack/gsap.svg' },
      { id: 'electron', name: 'Electron', color: '#47848F', icon: '/media/stack/electron.svg' },
      { id: 'jetpackcompose', name: 'Jetpack Compose', color: '#4285F4', icon: '/media/stack/jetpackcompose.svg' },
      { id: 'zustand', name: 'Zustand', color: '#8B5E3C', icon: '/media/stack/zustand.webp' },
      { id: 'vite', name: 'Vite', color: '#9135FF', icon: '/media/stack/vite.svg' }
    ]
  },
  {
    key: 'backend',
    items: [
      { id: 'nodejs', name: 'Node.js', color: '#5FA04E', icon: '/media/stack/nodejs.svg' },
      { id: 'express', name: 'Express', color: '#EDEBE6', icon: '/media/stack/express.svg' },
      { id: 'fastapi', name: 'FastAPI', color: '#009688', icon: '/media/stack/fastapi.svg' },
      { id: 'postgresql', name: 'PostgreSQL', color: '#4169E1', icon: '/media/stack/postgresql.svg' },
      { id: 'sqlite', name: 'SQLite', color: '#0F80CC', icon: '/media/stack/sqlite.svg' },
      { id: 'supabase', name: 'Supabase', color: '#3FCF8E', icon: '/media/stack/supabase.svg' },
      { id: 'docker', name: 'Docker', color: '#6172FF', icon: '/media/stack/docker.svg' },
      { id: 'vercel', name: 'Vercel', color: '#EDEBE6', icon: '/media/stack/vercel.svg' },
      { id: 'githubactions', name: 'GitHub Actions', color: '#2088FF', icon: '/media/stack/githubactions.svg' }
    ]
  },
  {
    key: 'ai',
    items: [
      { id: 'pytorch', name: 'PyTorch', color: '#EE4C2C', icon: '/media/stack/pytorch.svg' },
      { id: 'yolo', name: 'YOLO (Ultralytics)', color: '#EDEBE6', icon: '/media/stack/yolo.svg' },
      { id: 'opencv', name: 'OpenCV', color: '#5C3EE8', icon: '/media/stack/opencv.svg' },
      { id: 'huggingface', name: 'Hugging Face', color: '#FFD21E', icon: '/media/stack/huggingface.svg' },
      { id: 'onnx', name: 'ONNX', color: '#005CED', icon: '/media/stack/onnx.svg' },
      { id: 'mcp', name: 'MCP', color: '#EDEBE6', icon: '/media/stack/mcp.svg' },
      { id: 'git', name: 'Git', color: '#F03C2E', icon: '/media/stack/git.svg' },
      { id: 'github', name: 'GitHub', color: '#EDEBE6', icon: '/media/stack/github.svg' },
      { id: 'playwright', name: 'Playwright', color: '#2EAD33', icon: '/media/stack/playwright.svg' }
    ]
  }
];
