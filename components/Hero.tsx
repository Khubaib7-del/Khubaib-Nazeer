import { profile } from '@/lib/content';

export function Nav() {
  return (
    <header className="nav">
      <a className="navName" href="#top" aria-label="Khubaib Nazeer, back to top">
        {profile.name}
      </a>
      <nav className="navLinks" aria-label="Sections">
        <a href="#work">Work</a>
        <a href="#capabilities">Capabilities</a>
        <a href="#certificates">Certificates</a>
        <a href="#contact">Contact</a>
      </nav>
      <a className="pill" href="#contact">
        Get in touch <span aria-hidden="true">↗</span>
      </a>
    </header>
  );
}

export function Hero() {
  return (
    <section id="top" className="hero" aria-label="Introduction">
      <div className="heroText" data-hero-text>
        <h1 className="heroH1">
          <span className="heroLn">
            <span>{profile.first}</span>
          </span>{' '}
          <span className="heroLn">
            <span className="serif">{profile.last}</span>
          </span>
        </h1>
        <p className="heroSub">{profile.intro}</p>
        <div className="heroCtas">
          <a className="pill solid" href="#work">
            Explore my work <span aria-hidden="true">↓</span>
          </a>
          <a className="pill" href="#contact">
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
