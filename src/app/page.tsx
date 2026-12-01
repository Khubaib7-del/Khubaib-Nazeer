import Image from 'next/image'
import { getContent, isKnown } from '@/content/get-content'
import { sections, siteUrl } from '@/lib/site'

const cardSizes = '(max-width: 700px) 94vw, (max-width: 1100px) 45vw, 29vw'

export default async function Home() {
  const { profile, about, projects, certificates, capabilities, contact, githubNote } = await getContent()
  const published = projects.filter(project => project.status === 'published')
  const socials = Object.entries(profile.socials)
  const person = { '@context': 'https://schema.org', '@type': 'Person', name: profile.name, jobTitle: profile.role, url: siteUrl.href, sameAs: socials.map(([, url]) => url) }
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replaceAll('<', '\\u003c') }} />
    <header className="site-header wrap">
      <a className="wordmark" href="#top">{profile.name}</a>
      <nav aria-label="Main"><ul>{sections.map(({id,label}) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul></nav>
    </header>
    <main id="main" tabIndex={-1}>
      <section className="hero wrap" id="top" aria-labelledby="hero-title">
        <p className="instrument">{profile.location} <span>{profile.role}</span></p>
        <div>
          <h1 id="hero-title">Designed with <br className="desktop-line" />curiosity<span className="asterisk" aria-hidden="true">*</span></h1>
          <p className="lead">{profile.positioning}</p>
        </div>
        {profile.status.visible && <p className="status"><span aria-hidden="true" />{profile.status.text}</p>}
      </section>
      <section className="wrap section about" aria-labelledby="about-title">
        <h2 id="about-title">About</h2>
        <div>{about.lines.filter(isKnown).map(line => <p className="lead" key={line}>{line}</p>)}<p className="muted">{profile.university}</p>{isKnown(about.focus) && <p>{about.focus}</p>}</div>
      </section>
      <section id="work" className="wrap section" aria-labelledby="work-title">
        <h2 id="work-title">Work</h2>
        <ol className="work-grid">{published.map((project, index) => <li key={project.slug}>
          <article className="project">
            {project.poster && <Image {...project.poster} className="poster" alt="" sizes={cardSizes} />}
            <div className="project-copy">
              <p className="instrument">{String(index + 1).padStart(2, '0')} {project.featured ? ' / Featured' : ''}</p>
              <h3>{project.title}</h3>
              <p>{project.description}</p>
              <p className="muted">{project.stack}</p>
              {project.deployment && <p className="muted">{project.deployment}</p>}
              <div className="links">
                {project.liveUrl && <a href={project.liveUrl} aria-label={`Open live ${project.title}`}>Live</a>}
                {project.repoUrl && <a href={project.repoUrl} aria-label={`View ${project.title} on GitHub`}>GitHub</a>}
                {project.demo && <a href={project.demo} aria-label={`Watch ${project.title} demo`}>Demo</a>}
              </div>
            </div>
          </article>
        </li>)}</ol>
        <p className="muted">{githubNote} <a href={profile.socials.github}>More on GitHub</a></p>
      </section>
      <section id="capabilities" className="wrap section" aria-labelledby="skills-title">
        <h2 id="skills-title">Capabilities</h2>
        <div className="skill-grid">{capabilities.map(group => <div className="card" key={group.title}>
          <h3>{group.title}</h3>
          <ul className="skills">{group.skills.map(skill => <li key={skill.name}>
            {skill.icon && <Image src={skill.icon} width={18} height={18} alt="" unoptimized={skill.icon.endsWith('.svg')} />}
            {isKnown(skill.detail) ? <details><summary>{skill.name}</summary><p>{skill.detail}</p></details> : skill.name}
          </li>)}</ul>
        </div>)}</div>
      </section>
      <section id="certificates" className="wrap section" aria-labelledby="certificates-title">
        <h2 id="certificates-title">Certificates</h2>
        <ol className="work-grid">{certificates.map(certificate => <li key={certificate.id} className="card">
          <a href={certificate.image.src} aria-label={`View certificate: ${certificate.title}`}><Image {...certificate.thumbnail} className="certificate" alt={certificate.alt} sizes={cardSizes} /></a>
          <h3>{certificate.title}</h3>
          <p className="muted">{certificate.issuer} · {certificate.date}</p>
          {certificate.verifyUrl && <a href={certificate.verifyUrl} aria-label={`Verify credential: ${certificate.title}`}>Verify credential</a>}
        </li>)}</ol>
      </section>
      <section id="contact" className="wrap section" aria-labelledby="contact-title">
        <h2 id="contact-title">Let’s build something precise.</h2>
        <a className="primary" href={`mailto:${contact.email}`}>Write to me</a>
      </section>
    </main>
    <footer className="wrap site-footer">
      <p>© {new Date().getUTCFullYear()} {profile.name}</p>
      <div className="links">{socials.map(([name,url]) => <a key={name} href={url}>{name === 'github' ? 'GitHub' : name === 'linkedin' ? 'LinkedIn' : 'X'}</a>)}<a href="#top">Back to top</a></div>
    </footer>
  </>
}
