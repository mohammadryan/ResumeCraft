import { Link } from 'react-router-dom';
import { Logo } from '@/components/Brand';
import { Button } from '@/components/ui';

const features = [
  {
    title: 'Build from scratch',
    body: 'A guided multi-step editor with autosave and a live preview that updates as you type.',
  },
  {
    title: 'Enhance an existing resume',
    body: 'Drop in a PDF or DOCX — we extract the text, structure it into fields, and let you correct it first.',
  },
  {
    title: 'AI that never invents',
    body: 'Rewrites use strong action verbs and only your real facts. Missing details? We ask you.',
  },
  {
    title: 'Tailor to a job',
    body: 'Paste a job description to get a match score, missing keywords and clear, explainable reasons.',
  },
  {
    title: 'ATS-friendly templates',
    body: 'Five clean templates with selectable text, so applicant tracking systems can read every word.',
  },
  {
    title: 'Export anywhere',
    body: 'Download a pixel-faithful PDF or DOCX that matches your preview exactly.',
  },
];

const steps = [
  { n: '1', title: 'Add your details', body: 'Fill in the guided form or import an existing resume.' },
  { n: '2', title: 'Let AI sharpen it', body: 'Review every suggestion as a before/after and accept what you like.' },
  { n: '3', title: 'Tailor and export', body: 'Match a job description, then export a clean PDF or DOCX.' },
];

export function LandingPage() {
  return (
    <div className="flex min-h-full flex-col bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2" aria-label="Account">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="sm">Get started</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-gradient-to-b from-panel to-white">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
            <div>
              <span className="inline-flex items-center rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-semibold text-brand-700">
                AI resume builder
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl">
                Craft a resume that gets past the bots and impresses the humans.
              </h1>
              <p className="mt-5 max-w-xl text-base text-slate-600">
                ResumeCraft tailors your resume to any job in minutes. Every AI change is shown as a
                before/after you can accept, edit or reject — and it never invents facts about you.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/signup">
                  <Button size="lg">Create your resume</Button>
                </Link>
                <Link to="/login">
                  <Button size="lg" variant="secondary">
                    I already have an account
                  </Button>
                </Link>
              </div>
              <p className="mt-4 text-xs text-slate-500">
                Free to start. No credit card required. Delete your data any time.
              </p>
            </div>

            <div aria-hidden="true" className="relative">
              <div className="absolute -inset-4 rounded-3xl bg-brand-100/60 blur-2xl" />
              <div className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-lift">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="h-3 w-32 rounded bg-navy/80" />
                    <div className="mt-2 h-2 w-24 rounded bg-slate-200" />
                  </div>
                  <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                    Match 92%
                  </span>
                </div>
                <div className="mt-6 space-y-4">
                  <div className="space-y-2">
                    <div className="h-2 w-20 rounded bg-brand-600/70" />
                    <div className="h-2 w-full rounded bg-slate-100" />
                    <div className="h-2 w-5/6 rounded bg-slate-100" />
                    <div className="h-2 w-4/6 rounded bg-slate-100" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 w-24 rounded bg-brand-600/70" />
                    <div className="h-2 w-full rounded bg-slate-100" />
                    <div className="h-2 w-3/4 rounded bg-slate-100" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['TypeScript', 'React', 'SQL', 'AWS'].map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-brand-200 bg-panel px-2.5 py-1 text-xs font-medium text-brand-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-navy">Everything you need to land the interview</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-slate-600">
            From blank page to tailored, export-ready resume — with full control over every suggestion.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition hover:border-brand-200 hover:shadow-lift"
              >
                <h3 className="text-base font-semibold text-navy">{feature.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-panel">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-center text-3xl font-bold text-navy">How it works</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {steps.map((step) => (
                <div key={step.n} className="rounded-2xl bg-white p-6 shadow-card">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                    {step.n}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-navy">{step.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="rounded-3xl bg-navy px-8 py-12 text-center">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to craft your next resume?</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-brand-100">
              Sign up in seconds and start with a guided editor, five ATS-friendly templates and AI you
              can trust.
            </p>
            <div className="mt-8">
              <Link to="/signup">
                <Button size="lg">Get started free</Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-slate-400 sm:px-6">
          © {new Date().getFullYear()} ResumeCraft. Built with React, Spring Boot and PostgreSQL.
        </div>
      </footer>
    </div>
  );
}
