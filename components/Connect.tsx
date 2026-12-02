import BookCall from './BookCall';
import { CvButton } from './Cv';
import SocialLinks from './SocialLinks';

export default function Connect() {
  return (
    <section id="contact" className="section connect" aria-labelledby="contact-title">
      <h2 className="big" id="contact-title" data-reveal>
        <span className="wm"><span className="w">Let&apos;s</span></span> <span className="wm"><span className="w light">build.</span></span>
      </h2>
      <div data-fade>
        <SocialLinks className="crow" brand />
      </div>
      <div data-fade>
        <BookCall>
          <CvButton />
        </BookCall>
      </div>
    </section>
  );
}
