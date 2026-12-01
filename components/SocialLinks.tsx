import { profile } from '@/lib/content';
import { MailIcon, GitHubMark, LinkedInIcon, XIcon } from './Icons';

export const SOCIALS = [
  { key: 'email', label: `Email ${profile.email}`, short: 'Email', href: `mailto:${profile.email}`, Icon: MailIcon, external: false },
  { key: 'github', label: 'GitHub profile (Khubaib7-del)', short: 'GitHub', href: profile.links.github, Icon: GitHubMark, external: true },
  { key: 'linkedin', label: 'LinkedIn profile', short: 'LinkedIn', href: profile.links.linkedin, Icon: LinkedInIcon, external: true },
  { key: 'x', label: 'X profile (@KhubaibNazeer_)', short: 'X', href: profile.links.x, Icon: XIcon, external: true }
] as const;

/** Round icon links. `withText` renders a labelled pill instead of a bare icon. */
export default function SocialLinks({ className = '', withText = false }: { className?: string; withText?: boolean }) {
  return (
    <ul className={`social ${className}`}>
      {SOCIALS.map(({ key, label, short, href, Icon, external }) => (
        <li key={key}>
          <a
            className={withText ? 'pill socialPill' : 'socialIc'}
            href={href}
            aria-label={label}
            title={short}
            {...(external ? { target: '_blank', rel: 'noopener me' } : {})}
          >
            <Icon />
            {withText && <span>{short}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
