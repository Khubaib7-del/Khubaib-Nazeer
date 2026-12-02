import { profile } from '@/lib/content';
import { MailIcon, GitHubMark, LinkedInIcon, XIcon, GmailBrand, GitHubBrand, LinkedInBrand, XBrand } from './Icons';

export const SOCIALS = [
  { key: 'email', label: `Email ${profile.email}`, short: 'Email', href: `mailto:${profile.email}`, Icon: MailIcon, Brand: GmailBrand, external: false },
  { key: 'github', label: 'GitHub profile (Khubaib7-del)', short: 'GitHub', href: profile.links.github, Icon: GitHubMark, Brand: GitHubBrand, external: true },
  { key: 'linkedin', label: 'LinkedIn profile', short: 'LinkedIn', href: profile.links.linkedin, Icon: LinkedInIcon, Brand: LinkedInBrand, external: true },
  { key: 'x', label: 'X profile (@KhubaibNazeer_)', short: 'X', href: profile.links.x, Icon: XIcon, Brand: XBrand, external: true }
] as const;

/**
 * Round icon links. Default: the monochrome nav icons. `brand`: icon-only liquid-glass buttons
 * carrying each service's original brand-colour mark (Connect section). Names stay in aria-label.
 */
export default function SocialLinks({ className = '', brand = false }: { className?: string; brand?: boolean }) {
  return (
    <ul className={`social ${className}`}>
      {SOCIALS.map(({ key, label, short, href, Icon, Brand, external }) => (
        <li key={key}>
          <a
            className={brand ? `brandBtn lglass brand-${key}` : 'socialIc'}
            href={href}
            aria-label={label}
            title={short}
            {...(brand ? { 'data-glass': '' } : {})}
            {...(external ? { target: '_blank', rel: 'noopener me' } : {})}
          >
            {brand ? <Brand /> : <Icon />}
          </a>
        </li>
      ))}
    </ul>
  );
}
