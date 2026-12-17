import type { ResumeData } from '@/types/resume';

/** Returns true when a resume has no meaningful content yet. */
export function resumeDataIsEmpty(data: ResumeData): boolean {
  const { personal } = data;
  return (
    !personal.fullName.trim() &&
    !data.summary.trim() &&
    data.education.length === 0 &&
    data.experience.length === 0 &&
    data.projects.length === 0 &&
    data.skills.length === 0 &&
    data.certifications.length === 0 &&
    data.languages.length === 0
  );
}

/**
 * Example content used by the template gallery so every layout can be compared
 * even before the user has written anything.
 */
export const SAMPLE_RESUME: ResumeData = {
  personal: {
    fullName: 'Jordan Avery',
    headline: 'Full-Stack Software Engineer',
    email: 'jordan.avery@example.com',
    phone: '+1 (415) 555-0132',
    location: 'San Francisco, CA',
    website: 'jordanavery.dev',
    linkedin: 'linkedin.com/in/jordanavery',
    github: 'github.com/jordanavery',
  },
  summary:
    'Full-stack engineer with 6 years of experience building customer-facing products. Comfortable owning features end to end, from API design to accessible, responsive interfaces. Known for shipping reliable systems and mentoring junior engineers.',
  education: [
    {
      id: 'sample-edu-1',
      school: 'University of California, Berkeley',
      degree: 'B.S.',
      field: 'Computer Science',
      location: 'Berkeley, CA',
      startDate: '2015',
      endDate: '2019',
      current: false,
      details: 'Graduated with honors. Coursework in distributed systems and human-computer interaction.',
    },
  ],
  experience: [
    {
      id: 'sample-exp-1',
      company: 'Northwind Labs',
      role: 'Senior Software Engineer',
      location: 'San Francisco, CA',
      startDate: '2021',
      endDate: '',
      current: true,
      bullets: [
        'Led the migration of the checkout flow to a new design system, lifting conversion by 12%.',
        'Designed and shipped a real-time notification service handling 4M events per day.',
        'Mentored three engineers and introduced a review checklist that cut regressions in half.',
      ],
    },
    {
      id: 'sample-exp-2',
      company: 'Brightside Software',
      role: 'Software Engineer',
      location: 'Austin, TX',
      startDate: '2019',
      endDate: '2021',
      current: false,
      bullets: [
        'Built the reporting dashboard used daily by more than 2,000 customers.',
        'Reduced API p95 latency from 850 ms to 210 ms by adding caching and query tuning.',
      ],
    },
  ],
  projects: [
    {
      id: 'sample-proj-1',
      name: 'Trailhead',
      role: 'Creator',
      link: 'github.com/jordanavery/trailhead',
      startDate: '2023',
      endDate: '',
      bullets: [
        'Open-source hiking planner with offline maps and route sharing, used by 3,000 hikers.',
      ],
    },
    {
      id: 'sample-proj-2',
      name: 'Ledgerly',
      role: 'Contributor',
      link: 'ledgerly.app',
      startDate: '2022',
      endDate: '2022',
      bullets: ['Added multi-currency support and CSV import to a personal finance app.'],
    },
  ],
  skills: [
    { id: 'sample-skill-1', category: 'Languages', items: ['TypeScript', 'Java', 'Python', 'SQL'] },
    { id: 'sample-skill-2', category: 'Frameworks', items: ['React', 'Spring Boot', 'Node.js'] },
    { id: 'sample-skill-3', category: 'Tools', items: ['PostgreSQL', 'Docker', 'AWS', 'GitHub Actions'] },
  ],
  certifications: [
    { id: 'sample-cert-1', name: 'AWS Certified Solutions Architect', issuer: 'Amazon Web Services', date: '2023', link: '' },
  ],
  languages: [
    { id: 'sample-lang-1', name: 'English', proficiency: 'Native' },
    { id: 'sample-lang-2', name: 'Spanish', proficiency: 'Professional' },
  ],
};
