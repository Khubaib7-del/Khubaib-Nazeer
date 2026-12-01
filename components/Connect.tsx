import { profile } from '@/lib/content';
import ContactForm from './ContactForm';
import SocialLinks from './SocialLinks';

export default function Connect() {
  return (
    <section id="contact" className="section connect" aria-labelledby="contact-title">
      <h2 className="big" id="contact-title" data-reveal>
        <span className="wm"><span className="w">Let&apos;s</span></span> <span className="wm"><span className="w light">build.</span></span>
      </h2>
      <p className="cmail" data-fade>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
      </p>
      <div data-fade>
        <SocialLinks className="crow" withText />
      </div>
      <div data-fade>
        <ContactForm />
      </div>
      <footer className="foot">
        <span>© 2026 Khubaib Nazeer · {profile.location}</span>
        <SocialLinks className="footSocial" />
        <a href="#top">
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </section>
  );
}
