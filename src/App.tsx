import { useMemo, useState } from 'react'
import { WebGLBackdrop } from './components/WebGLBackdrop'
import { WebGLStoryArc } from './components/WebGLStoryArc'
import { WebGLTimeline, type TimelineEvent } from './components/WebGLTimeline'
import './App.css'

type ProjectTag = 'full-stack' | 'backend' | 'frontend' | 'devops'
type StoryAct = 'act-1' | 'act-2' | 'act-3'

const timeline: Array<TimelineEvent & { org: string; summary: string }> = [
  {
    id: 'leadership',
    date: '2016 - 2022',
    title: 'Team Leader / Store Manager',
    org: 'Krispy Kreme / Tech2Go',
    summary:
      'Led multi-site operations, mentoring teams and keeping quality high in fast-paced environments.',
  },
  {
    id: 'education',
    date: '2022 - 2023',
    title: 'Bachelor of Computer Science',
    org: 'Swinburne University of Technology',
    summary:
      'Completed software design major while transitioning into professional software development.',
  },
  {
    id: 'full-stack-role',
    date: '2022 - 2023',
    title: 'Full Stack Developer',
    org: 'DCODE Group',
    summary:
      'Delivered client-facing web solutions across Vue, Laravel, and SQL-backed APIs.',
  },
  {
    id: 'software-engineer',
    date: '2023 - Present',
    title: 'Software Engineer',
    org: 'Sequoia Financial Group',
    summary:
      'Modernized critical financial systems, shipped integrations, and supported secure releases.',
  },
]

const experience = [
  {
    role: 'Software Engineer',
    company: 'Sequoia Financial Group',
    period: 'Oct 2023 - Present',
    bullets: [
      'Upgraded a large Symfony codebase (3.4 -> 4.4 -> 5.4), improving security and long-term maintainability.',
      'Built document automation with microservices, Redis MQ, and PHPWord for faster PDF generation.',
      'Integrated external ASX-listed financial services via REST API with OAuth2, 2FA, and rate limiting.',
      'Improved release quality with Selenium tests, robust docs, and production hotfix ownership.',
    ],
  },
  {
    role: 'Full Stack Developer',
    company: 'DCODE Group',
    period: 'Jun 2022 - 2023',
    bullets: [
      'Rebuilt catalog features for a major packaging organization using Vue.js.',
      'Designed polymorphic table structures and API services for flexible data models.',
      'Delivered SEO and backend optimizations, including XML sitemap and metadata improvements.',
      'Implemented permissions and policy systems to strengthen secure data access.',
    ],
  },
  {
    role: 'Web Developer Intern',
    company: 'Swinburne University of Technology',
    period: 'Feb 2022 - 2022',
    bullets: [
      'Built live-tracking and intranet features that were deployed immediately to production.',
      'Designed database tooling to track facilities and physical assets.',
    ],
  },
]

const projects = [
  {
    name: 'Personal Finance Tracker',
    blurb: 'A finance and budgeting app that turns uploaded transaction data into actionable insights.',
    tags: ['full-stack', 'backend', 'frontend'] as ProjectTag[],
    stack: 'C#, SQLite, Next.js, TypeScript, Recharts, Google Cloud Run, GCS',
    links: [
      { label: 'Live App', href: 'https://personal-finance-tracker-frontend.pages.dev/' },
      { label: 'Frontend Repo', href: 'https://github.com/JamieKoz/personal-finance-tracker-frontend' },
      { label: 'Backend Repo', href: 'https://github.com/JamieKoz/personal-finance-tracker-backend' },
    ],
    highlights: [
      'Built smart transaction categorization for faster financial grouping.',
      'Visualized spending trends with interactive charts.',
      'Implemented SQLite backups via cloud storage for safer operations.',
    ],
  },
  {
    name: 'PlatePicker',
    blurb: 'A meal decision app integrating map search, geolocation, and recipe ingestion workflows.',
    tags: ['full-stack', 'frontend', 'devops'] as ProjectTag[],
    stack: 'Vue.js, TypeScript, Ionic, Laravel, PostgreSQL, AWS, Cloudflare',
    links: [{ label: 'Live App', href: 'https://app.platepicker.net' }],
    highlights: [
      'Integrated Google Maps APIs for autosuggestions and location-aware decisions.',
      'Shipped user auth via Clerk and backend APIs for secure operations.',
      'Deployed on AWS and Cloudflare static hosting with production infrastructure components.',
    ],
  },
  {
    name: 'Dotfiles',
    blurb: 'Portable development environment tooling for quickly spinning up productive workstations.',
    tags: ['devops'] as ProjectTag[],
    stack: 'Shell, Neovim, Tmux, Alacritty, Starship, GitHub',
    links: [{ label: 'Repository', href: 'https://github.com/JamieKoz/dotfiles' }],
    highlights: [
      'Automated configuration setup across multiple machines.',
      'Reduced onboarding friction with repeatable scripts and sensible defaults.',
    ],
  },
]

const skillGroups = [
  {
    title: 'Languages',
    items: ['PHP', 'JavaScript', 'TypeScript', 'C#', 'Lua'],
  },
  {
    title: 'Frameworks',
    items: ['Symfony', 'Laravel', 'Vue.js', 'Knockout.js', '.NET Core', 'ASP.NET', 'Tailwind'],
  },
  {
    title: 'Databases',
    items: ['MySQL', 'PostgreSQL', 'SQLite', 'NoSQL', 'Redis'],
  },
  {
    title: 'Cloud & DevOps',
    items: ['AWS', 'Docker', 'Ubuntu', 'CentOS', 'Google Cloud', 'Route 53', 'S3', 'RDS'],
  },
]

const storyActs: Record<
  StoryAct,
  { title: string; quote: string; outcome: string; color: string; points: string[] }
> = {
  'act-1': {
    title: 'Act I: Leading under pressure',
    quote: 'Before writing production code, I learned to lead people and outcomes.',
    outcome: 'Built calm execution habits in high-pressure, customer-facing environments.',
    color: 'act-1',
    points: [
      'Managed multi-site retail operations and team performance.',
      'Coached staff, handled scheduling, and maintained service quality.',
      'Developed communication habits that later translated into engineering leadership.',
    ],
  },
  'act-2': {
    title: 'Act II: Transitioning into software',
    quote: 'I moved from managing stores to building systems that scale beyond a room.',
    outcome: 'Combined formal software education with immediate real-world delivery.',
    color: 'act-2',
    points: [
      'Completed a Bachelor of Computer Science with a software design major.',
      'Started shipping production work as a developer while finishing studies.',
      'Focused on foundations: APIs, data modeling, and maintainable architecture.',
    ],
  },
  'act-3': {
    title: 'Act III: Shipping resilient platforms',
    quote: 'Now I help teams modernize complex systems without losing delivery momentum.',
    outcome: 'Driving secure integrations, modernization, and release confidence.',
    color: 'act-3',
    points: [
      'Modernized legacy Symfony systems across multiple major versions.',
      'Delivered secure financial integrations with OAuth2, 2FA, and rate limiting.',
      'Improved release quality with automation, testing, and documentation.',
    ],
  },
}

const arcNodes: Array<{ id: StoryAct; label: string; subtitle: string }> = [
  { id: 'act-1', label: 'Leading under pressure', subtitle: 'Retail leadership foundations' },
  { id: 'act-2', label: 'Transitioning into software', subtitle: 'Study + real delivery' },
  { id: 'act-3', label: 'Shipping resilient platforms', subtitle: 'Modernizing in production' },
]

function App() {
  const [activeAct, setActiveAct] = useState<StoryAct>('act-1')
  const [activeTag, setActiveTag] = useState<'all' | ProjectTag>('all')
  const [selectedTimelineId, setSelectedTimelineId] = useState(timeline[0].id)
  const [expandedProject, setExpandedProject] = useState<string | null>(projects[0].name)

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) =>
        activeTag === 'all' ? true : project.tags.includes(activeTag),
      ),
    [activeTag],
  )

  const selectedAct = storyActs[activeAct]
  const selectedTimelinePoint = timeline.find((point) => point.id === selectedTimelineId) ?? timeline[0]

  return (
    <div className="app-shell">
      <WebGLBackdrop className="app-webgl-bg" />
      <div className="folio">
        <header className="hero">
          <div className="hero-title-row">
            <h1 className="hero-name">Jamie Kozminska</h1>
            <p className="hero-role">Software Engineer</p>
          </div>
          <p className="hero-subtitle">From retail leadership to shipping production software.</p>
          <p className="hero-copy">
            I design and deliver reliable web platforms across legacy and modern stacks, with a
            focus on secure integrations, maintainable systems, and strong team collaboration.
          </p>
          <div className="hero-actions">
            <a href="mailto:jamiekozminska@gmail.com">Email me</a>
            <a href="https://github.com/jamiekoz" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </header>

        <section className={`acts card ${selectedAct.color}`}>
          <h2>The story arc</h2>
          <p>Three chapters that shaped how I build software and collaborate with teams.</p>
          <WebGLStoryArc
            className="story-arc-shell"
            nodes={arcNodes}
            selectedId={activeAct}
            onSelect={(id) => setActiveAct(id as StoryAct)}
          />
          <article className="act-panel" aria-live="polite">
            <h3>{selectedAct.title}</h3>
            <p className="quote">{selectedAct.quote}</p>
            <p>{selectedAct.outcome}</p>
            <ul>
              {selectedAct.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
        </section>

        <section className="journey card">
          <h2>Journey timeline</h2>
          <p>Pick a milestone on the timeline to explore each stage.</p>
          <WebGLTimeline
            className="timeline-shell"
            events={timeline}
            selectedId={selectedTimelineId}
            onSelect={setSelectedTimelineId}
          />
          <article className="timeline-detail">
            <p className="period">{selectedTimelinePoint.date}</p>
            <h3>{selectedTimelinePoint.title}</h3>
            <p className="org">{selectedTimelinePoint.org}</p>
            <p>{selectedTimelinePoint.summary}</p>
          </article>
        </section>

        <section className="experience card">
          <h2>Experience highlights</h2>
          <div className="experience-grid">
            {experience.map((job) => (
              <article key={`${job.company}-${job.role}`}>
                <p className="period">{job.period}</p>
                <h3>{job.role}</h3>
                <p className="org">{job.company}</p>
                <ul>
                  {job.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="projects card">
          <h2>Projects</h2>
          <p>Filter by focus area and open a project to view details.</p>
          <div className="filter-group" role="tablist" aria-label="Project filters">
            {(['all', 'full-stack', 'backend', 'frontend', 'devops'] as const).map((tag) => (
              <button
                key={tag}
                className={activeTag === tag ? 'active' : ''}
                onClick={() => setActiveTag(tag)}
                role="tab"
                aria-selected={activeTag === tag}
              >
                {tag}
              </button>
            ))}
          </div>
          <div className="project-list">
            {filteredProjects.map((project) => {
              const isOpen = expandedProject === project.name
              return (
                <article className="project-card" key={project.name}>
                  <button
                    className="project-head"
                    onClick={() => setExpandedProject(isOpen ? null : project.name)}
                    aria-expanded={isOpen}
                  >
                    <span>
                      <strong>{project.name}</strong>
                      <small>{project.tags.join(' • ')}</small>
                    </span>
                    <span className="toggle">{isOpen ? 'Hide' : 'View'}</span>
                  </button>
                  <p>{project.blurb}</p>
                  {isOpen && (
                    <div className="project-details">
                      <p>
                        <strong>Stack:</strong> {project.stack}
                      </p>
                      <ul>
                        {project.highlights.map((highlight) => (
                          <li key={highlight}>{highlight}</li>
                        ))}
                      </ul>
                      <div className="link-row">
                        {project.links.map((link) => (
                          <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                            {link.label}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>

        <section className="skills card">
          <h2>Skills snapshot</h2>
          <div className="skills-grid">
            {skillGroups.map((group) => (
              <article key={group.title}>
                <h3>{group.title}</h3>
                <div className="chip-row">
                  {group.items.map((item) => (
                    <span key={item} title={`Worked with ${item}`}>
                      {item}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer className="footer">
          <p>Melbourne, Australia</p>
          <div>
            <a href="mailto:jamiekozminska@gmail.com">jamiekozminska@gmail.com</a>
            <a href="https://github.com/jamiekoz" target="_blank" rel="noreferrer">
              github.com/jamiekoz
            </a>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default App
