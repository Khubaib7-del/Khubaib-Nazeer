import { profile } from '@/lib/content';
import ContactForm from './ContactForm';

export default function Connect() {
  return (
    <section id="contact" className="section connect" aria-labelledby="contact-title">
      <h2 className="big" id="contact-title" data-reveal>
        <span className="wm"><span className="w">Let&apos;s</span></span> <span className="wm"><span className="w light">build.</span></span>
      </h2>
      <p className="cmail" data-fade>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
      </p>
      <div className="crow" data-fade>
        <a className="pill solid" href={`mailto:${profile.email}`}>
          Email <span aria-hidden="true">↗</span>
        </a>
        <a className="pill" href={profile.links.github} target="_blank" rel="noopener me">
          GitHub <span aria-hidden="true">↗</span>
        </a>
        <a className="pill" href={profile.links.linkedin} target="_blank" rel="noopener me">
          LinkedIn <span aria-hidden="true">↗</span>
        </a>
        <a className="pill" href={profile.links.x} target="_blank" rel="noopener me">
          X <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div data-fade>
        <ContactForm />
      </div>
      <footer className="foot">
        <span>© 2026 Khubaib Nazeer</span>
        <span>{profile.location}</span>
        <a href="#top">
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </section>
  );
}
