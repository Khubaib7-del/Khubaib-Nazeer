import { Hero, Nav } from '@/components/Hero';
import Loader from '@/components/Loader';
import SmoothScroll from '@/components/SmoothScroll';
import ScrollEffects from '@/components/ScrollEffects';
import Work from '@/components/Work';
import Capabilities from '@/components/Capabilities';
import Certificates from '@/components/Certificates';
import Connect from '@/components/Connect';
import Cursor from '@/components/Cursor';
import { CvModal } from '@/components/Cv';
import { GlassButtons } from '@/components/LiquidGlass';

export default function Page() {
  return (
    <>
      <a className="skip" href="#projects">
        Skip to projects
      </a>
      <Loader />
      <Nav />
      <main id="main">
        <Hero />
        <Work />
        <Capabilities />
        <Certificates />
        <Connect />
      </main>
      <SmoothScroll />
      <ScrollEffects />
      <CvModal />
      <GlassButtons />
      <Cursor />
    </>
  );
}
