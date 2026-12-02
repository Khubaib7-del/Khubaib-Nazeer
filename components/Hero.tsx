import SocialLinks from './SocialLinks';
import RollingName from './RollingName';
import LiquidGlass from './LiquidGlass';
import { CvButton } from './Cv';
import { profile } from '@/lib/content';

export function Nav() {
  return (
    <header className="nav">
      <LiquidGlass className="navBar">
        <a className="navName" href="#top" aria-label="Khubaib Nazeer, back to top">
          {profile.name}
        </a>
        <nav className="navLinks" aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#capabilities">Capabilities</a>
          <a href="#certificates">Certificates</a>
          <a href="#contact">Contact</a>
        </nav>
        <SocialLinks className="navSocial" />
        <CvButton variant="icon" />
        <a className="pill solid navCta" href="#contact">
          Get in touch <span aria-hidden="true">↗</span>
        </a>
      </LiquidGlass>
    </header>
  );
}

export function Hero() {
  return (
    <section id="top" className="hero" aria-label="Introduction">
      <div className="heroText" data-hero-text>
        <RollingName />
        <div className="heroCtas">
          <a className="pill solid lglass" href="#work" data-glass>
            Explore my work <span aria-hidden="true">↓</span>
          </a>
          <a className="pill lglass" href="#contact" data-glass>
            Let&apos;s connect <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      <div className="heroPortrait" data-hero-portrait-wrap>
        <div className="heroPortraitInner" data-hero-portrait>
          <img src={profile.portrait} srcSet="/media/profile/portrait-600.webp 600w, /media/profile/portrait.webp 1000w" sizes="(max-width: 760px) 92vw, 31vw" alt="Portrait of Khubaib Nazeer" width={1000} height={1000} fetchPriority="high" decoding="async" />
        </div>
      </div>
    </section>
  );
}
