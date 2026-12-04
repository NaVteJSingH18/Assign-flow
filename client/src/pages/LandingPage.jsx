import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  GraduationCap,
  Lock,
  ShieldCheck,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge, Button, Card, ThemeToggle } from '../components/ui';

const PREVIEW_ITEMS = [
  {
    title: 'ER Diagram & Normalization',
    meta: 'CS501 · Database Management',
    status: 'Graded',
    variant: 'success',
  },
  {
    title: 'CPU Scheduling Simulator',
    meta: 'CS502 · Operating Systems',
    status: 'Submitted',
    variant: 'primary',
  },
  {
    title: 'TCP Socket Chat Lab',
    meta: 'CS503 · Computer Networks',
    status: 'Pending',
    variant: 'warning',
  },
  {
    title: 'Lexical Analyzer Design',
    meta: 'CS504 · Compiler Design',
    status: 'Overdue',
    variant: 'danger',
  },
];

const ROLES = [
  {
    title: 'Student',
    badge: 'Self-Register',
    badgeVariant: 'primary',
    icon: GraduationCap,
    iconBg: 'var(--color-primary-soft)',
    iconColor: 'var(--color-primary-text)',
    summary:
      'Register into your class, keep track of upcoming deadlines, and submit assignments online.',
    points: [
      'View all assignments assigned to your class',
      'Track status: Pending, Submitted, Graded, or Overdue',
      'Upload or replace PDF, DOCX, or ZIP files (up to 10 MB) before the deadline',
      'Download your submitted file and view marks & teacher feedback',
    ],
  },
  {
    title: 'Teacher',
    badge: 'Created by Admin',
    badgeVariant: 'info',
    icon: BookOpen,
    iconBg: 'var(--color-info-soft)',
    iconColor: 'var(--color-info-text)',
    summary:
      'Publish assignments with instructions and deadlines, track class progress, and grade work.',
    points: [
      'Create, edit, and delete assignments for any class and subject',
      'See submitted vs. pending students for every assignment',
      'Download student files securely with short-lived signed URLs',
      'Enter marks (0 to maxMarks) and written feedback, and update anytime',
    ],
  },
  {
    title: 'Admin',
    badge: 'Seeded Setup',
    badgeVariant: 'neutral',
    icon: ShieldCheck,
    iconBg: 'var(--color-success-soft)',
    iconColor: 'var(--color-success-text)',
    summary:
      'Organize academic classes, subjects, faculty accounts, and student rosters from one dashboard.',
    points: [
      'Create, rename, and manage Classes (e.g., CSE 5th Sem)',
      'Manage Subjects with unique subject codes and names',
      'Create and manage Teacher accounts (teachers cannot self-register)',
      'View, filter by class, edit, and manage Student accounts',
    ],
  },
];

const STEPS = [
  {
    num: '1',
    title: 'Admin configures setup',
    desc: 'The admin seeds their account, creates Classes and Subjects, and adds Teacher accounts.',
  },
  {
    num: '2',
    title: 'Students join their class',
    desc: 'Students self-register on /register and pick their assigned Class from the list.',
  },
  {
    num: '3',
    title: 'Teachers post assignments',
    desc: 'Teachers publish assignments with descriptions, instructions, max marks, and deadlines.',
  },
  {
    num: '4',
    title: 'Submit & grade online',
    desc: 'Students upload files before the deadline; teachers download, grade, and share feedback.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="landing-page">
      {/* Top Navigation */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-brand">
            <span className="landing-brand-mark" aria-hidden="true">
              <FileCheck2 size={18} />
            </span>
            <span>Student Assignment Manager</span>
          </Link>

          <nav className="landing-nav-links" aria-label="Landing navigation">
            <a href="#roles">Roles</a>
            <a href="#how-it-works">How it works</a>
            <a href="#rules">Submission rules</a>
          </nav>

          <div className="landing-nav-actions">
            <ThemeToggle />
            {user ? (
              <Link to={`/${user.role}`}>
                <Button size="sm" rightIcon={<ArrowRight size={15} />}>
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Register</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-container landing-hero-grid">
          <div>
            <Badge variant="primary">Academic Assignment Platform</Badge>
            <h1 className="landing-hero-title">
              One organized place for{' '}
              <span className="landing-hero-highlight">
                assignments, submissions &amp; grading
              </span>
            </h1>
            <p className="landing-hero-desc">
              Student Assignment Manager replaces scattered classroom notices,
              messaging threads, and manual record keeping with a clean
              role-based portal for Students, Teachers, and Administrators.
            </p>

            <div className="landing-hero-cta">
              {user ? (
                <Link to={`/${user.role}`}>
                  <Button size="lg" rightIcon={<ArrowRight size={17} />}>
                    Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)}{' '}
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg" rightIcon={<ArrowRight size={17} />}>
                      Register as Student
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="secondary" size="lg">
                      Sign In (All Roles)
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <div className="landing-hero-meta">
              <span>
                <UploadCloud size={14} /> PDF, DOCX, ZIP up to 10 MB
              </span>
              <span>
                <Clock size={14} /> Server-enforced deadlines
              </span>
              <span>
                <Lock size={14} /> Private Supabase file storage
              </span>
            </div>
          </div>

          {/* Visual Preview Card */}
          <div className="landing-preview-card" aria-label="Status workflow preview">
            <div className="landing-preview-header">
              <div>
                <div className="landing-preview-title">CSE 5th Sem</div>
                <div className="landing-preview-sub">
                  Live assignment status tracking
                </div>
              </div>
              <Badge variant="neutral">4 States</Badge>
            </div>

            <div className="landing-preview-list">
              {PREVIEW_ITEMS.map((item) => (
                <div key={item.title} className="landing-preview-row">
                  <div>
                    <div className="landing-preview-title">{item.title}</div>
                    <div className="landing-preview-sub">{item.meta}</div>
                  </div>
                  <Badge variant={item.variant}>{item.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Roles Section */}
      <section id="roles" className="landing-section">
        <div className="landing-container">
          <div className="landing-section-head">
            <Badge variant="neutral">Role-Based Access</Badge>
            <h2 className="landing-section-title">
              Separate dashboards for every role
            </h2>
            <p className="landing-section-sub">
              Each user sees only the tools and records relevant to their
              academic responsibilities.
            </p>
          </div>

          <div className="landing-grid-3">
            {ROLES.map((role) => {
              const Icon = role.icon;
              return (
                <Card key={role.title} hoverable>
                  <div
                    className="landing-role-icon"
                    style={{
                      backgroundColor: role.iconBg,
                      color: role.iconColor,
                    }}
                    aria-hidden="true"
                  >
                    <Icon size={20} />
                  </div>

                  <div className="landing-role-head">
                    <h3 className="landing-role-title">{role.title}</h3>
                    <Badge variant={role.badgeVariant}>{role.badge}</Badge>
                  </div>

                  <p className="landing-step-desc">{role.summary}</p>

                  <ul className="landing-role-list">
                    {role.points.map((point) => (
                      <li key={point}>
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="landing-section">
        <div className="landing-container">
          <div className="landing-section-head">
            <Badge variant="neutral">Workflow</Badge>
            <h2 className="landing-section-title">How to use the platform</h2>
            <p className="landing-section-sub">
              Four simple steps from initial class setup to graded feedback.
            </p>
          </div>

          <div className="landing-grid-4">
            {STEPS.map((step) => (
              <Card key={step.num}>
                <div className="landing-step-num">{step.num}</div>
                <h3 className="landing-step-title">{step.title}</h3>
                <p className="landing-step-desc">{step.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Submission Rules & Security */}
      <section id="rules" className="landing-section">
        <div className="landing-container">
          <div className="landing-section-head">
            <Badge variant="neutral">Rules &amp; Storage</Badge>
            <h2 className="landing-section-title">
              Built-in validation and secure file handling
            </h2>
          </div>

          <div className="landing-grid-3">
            <Card>
              <h3 className="landing-step-title">Strict File Validation</h3>
              <p className="landing-step-desc">
                One file per submission. Only <strong>PDF</strong>,{' '}
                <strong>DOCX</strong>, and <strong>ZIP</strong> files up to{' '}
                <strong>10 MB</strong> are accepted.
              </p>
            </Card>
            <Card>
              <h3 className="landing-step-title">Deadline &amp; Replacement</h3>
              <p className="landing-step-desc">
                Students can replace their uploaded file anytime before the
                deadline (the old file is automatically removed). Late uploads
                are rejected by the server.
              </p>
            </Card>
            <Card>
              <h3 className="landing-step-title">Private Signed Downloads</h3>
              <p className="landing-step-desc">
                Files are stored in a private Supabase Storage bucket and
                downloaded through authorized 60-second signed URLs.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Users size={16} /> Student Assignment Manager &mdash; MERN &amp;
            Supabase Storage
          </span>
          <div style={{ display: 'flex', gap: 16 }}>
            <Link to="/login">Login</Link>
            <Link to="/register">Student Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
