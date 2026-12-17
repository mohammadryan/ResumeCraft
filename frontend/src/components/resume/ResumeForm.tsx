import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Button, Field, TextArea, TextInput } from '@/components/ui';
import { SuggestionModal } from '@/components/ai/SuggestionModal';
import { SkillsModal } from '@/components/ai/SkillsModal';
import { aiApi } from '@/api/ai';
import { useAiStatus } from '@/hooks/useAiStatus';
import { getErrorMessage } from '@/lib/errors';
import type { AiSuggestion, SkillGroupSuggestion } from '@/types/ai';
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  ProjectItem,
  ResumeData,
} from '@/types/resume';
import {
  newCertification,
  newEducation,
  newExperience,
  newId,
  newLanguage,
  newProject,
  newSkillGroup,
} from '@/lib/resumeDefaults';
import { AddButton, RepeatableCard, StringListEditor } from './fields';

const STEPS = [
  { id: 'basics', label: 'Basics' },
  { id: 'experience', label: 'Experience' },
  { id: 'education', label: 'Education' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'extras', label: 'Certifications & Languages' },
] as const;

type StepId = (typeof STEPS)[number]['id'];

type AiTarget =
  | {
      kind: 'bullet';
      section: 'experience' | 'projects';
      itemIndex: number;
      bulletIndex: number;
      original: string;
    }
  | { kind: 'summary'; original: string }
  | { kind: 'skills' };

function move<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function ResumeForm({
  value,
  onChange,
}: {
  value: ResumeData;
  onChange: (next: ResumeData) => void;
}) {
  const [step, setStep] = useState<StepId>('basics');
  const stepIndex = useMemo(() => STEPS.findIndex((item) => item.id === step), [step]);

  const aiStatus = useAiStatus();
  const aiEnabled = aiStatus?.configured === true;

  const [aiTarget, setAiTarget] = useState<AiTarget | null>(null);
  const [suggestion, setSuggestion] = useState<AiSuggestion | null>(null);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);

  const [skillGroups, setSkillGroups] = useState<SkillGroupSuggestion[]>([]);
  const [skillNotes, setSkillNotes] = useState<string[]>([]);
  const [skillsLoading, setSkillsLoading] = useState(false);
  const [skillsError, setSkillsError] = useState<string | null>(null);

  const closeSuggestion = () => {
    setAiTarget(null);
    setSuggestion(null);
    setSuggestionError(null);
    setSuggestionLoading(false);
  };

  const closeSkills = () => {
    setAiTarget(null);
    setSkillGroups([]);
    setSkillNotes([]);
    setSkillsError(null);
    setSkillsLoading(false);
  };

  const rewriteBullet = async (
    section: 'experience' | 'projects',
    itemIndex: number,
    item: ExperienceItem | ProjectItem,
    bulletIndex: number,
    text: string,
  ) => {
    setAiTarget({ kind: 'bullet', section, itemIndex, bulletIndex, original: text });
    setSuggestion(null);
    setSuggestionError(null);
    setSuggestionLoading(true);
    try {
      const company = 'company' in item ? item.company : item.name;
      setSuggestion(await aiApi.rewriteBullet({ bullet: text, role: item.role, company }));
    } catch (err) {
      setSuggestionError(getErrorMessage(err));
    } finally {
      setSuggestionLoading(false);
    }
  };

  const applyBullet = (text: string) => {
    if (!aiTarget || aiTarget.kind !== 'bullet') return;
    const { section, itemIndex, bulletIndex } = aiTarget;
    const replace = (bullets: string[]) => bullets.map((entry, i) => (i === bulletIndex ? text : entry));
    if (section === 'experience') {
      onChange({
        ...value,
        experience: value.experience.map((entry, i) =>
          i === itemIndex ? { ...entry, bullets: replace(entry.bullets) } : entry,
        ),
      });
    } else {
      onChange({
        ...value,
        projects: value.projects.map((entry, i) =>
          i === itemIndex ? { ...entry, bullets: replace(entry.bullets) } : entry,
        ),
      });
    }
    closeSuggestion();
  };

  const generateSummary = async () => {
    setAiTarget({ kind: 'summary', original: value.summary });
    setSuggestion(null);
    setSuggestionError(null);
    setSuggestionLoading(true);
    try {
      setSuggestion(await aiApi.summary(value));
    } catch (err) {
      setSuggestionError(getErrorMessage(err));
    } finally {
      setSuggestionLoading(false);
    }
  };

  const applySummary = (text: string) => {
    onChange({ ...value, summary: text });
    closeSuggestion();
  };

  const suggestSkills = async () => {
    setAiTarget({ kind: 'skills' });
    setSkillGroups([]);
    setSkillNotes([]);
    setSkillsError(null);
    setSkillsLoading(true);
    try {
      const response = await aiApi.skills(value);
      setSkillGroups(response.groups);
      setSkillNotes(response.notes);
    } catch (err) {
      setSkillsError(getErrorMessage(err));
    } finally {
      setSkillsLoading(false);
    }
  };

  const applySkills = (groups: SkillGroupSuggestion[]) => {
    const merged = value.skills.map((group) => ({ ...group, items: [...group.items] }));
    for (const suggestionGroup of groups) {
      const key = suggestionGroup.category.trim().toLowerCase();
      const target = merged.find((group) => group.category.trim().toLowerCase() === key);
      if (target) {
        const seen = new Set(target.items.map((entry) => entry.trim().toLowerCase()));
        for (const entry of suggestionGroup.items) {
          if (!seen.has(entry.trim().toLowerCase())) {
            target.items.push(entry);
            seen.add(entry.trim().toLowerCase());
          }
        }
      } else {
        merged.push({ id: newId(), category: suggestionGroup.category, items: [...suggestionGroup.items] });
      }
    }
    onChange({ ...value, skills: merged });
    closeSkills();
  };

  const suggestionOpen = aiTarget?.kind === 'bullet' || aiTarget?.kind === 'summary';
  const modalOriginal =
    aiTarget?.kind === 'summary' || aiTarget?.kind === 'bullet' ? aiTarget.original : '';

  const patch = (partial: Partial<ResumeData>) => onChange({ ...value, ...partial });

  const setPersonal = (key: keyof ResumeData['personal'], text: string) =>
    onChange({ ...value, personal: { ...value.personal, [key]: text } });

  const updateList = <K extends 'education' | 'experience' | 'projects' | 'skills' | 'certifications' | 'languages'>(
    key: K,
    list: ResumeData[K],
  ) => onChange({ ...value, [key]: list } as ResumeData);

  return (
    <div className="space-y-5">
      <nav aria-label="Resume sections" className="flex flex-wrap gap-2">
        {STEPS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setStep(item.id)}
            aria-current={step === item.id ? 'step' : undefined}
            className={clsx(
              'rounded-full px-3 py-1.5 text-xs font-semibold transition',
              step === item.id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700',
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {aiStatus && !aiStatus.configured && (
        <p className="text-xs text-slate-500">AI assistance is not available on this server.</p>
      )}

      <div className="space-y-4">
        {step === 'basics' && (
          <section className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="personal-fullName">
                <TextInput
                  id="personal-fullName"
                  value={value.personal.fullName}
                  autoComplete="name"
                  onChange={(event) => setPersonal('fullName', event.target.value)}
                />
              </Field>
              <Field label="Headline" htmlFor="personal-headline" hint="e.g. Senior Backend Engineer">
                <TextInput
                  id="personal-headline"
                  value={value.personal.headline}
                  onChange={(event) => setPersonal('headline', event.target.value)}
                />
              </Field>
              <Field label="Email" htmlFor="personal-email">
                <TextInput
                  id="personal-email"
                  type="email"
                  value={value.personal.email}
                  autoComplete="email"
                  onChange={(event) => setPersonal('email', event.target.value)}
                />
              </Field>
              <Field label="Phone" htmlFor="personal-phone">
                <TextInput
                  id="personal-phone"
                  value={value.personal.phone}
                  autoComplete="tel"
                  onChange={(event) => setPersonal('phone', event.target.value)}
                />
              </Field>
              <Field label="Location" htmlFor="personal-location">
                <TextInput
                  id="personal-location"
                  value={value.personal.location}
                  onChange={(event) => setPersonal('location', event.target.value)}
                />
              </Field>
              <Field label="Website" htmlFor="personal-website">
                <TextInput
                  id="personal-website"
                  value={value.personal.website}
                  onChange={(event) => setPersonal('website', event.target.value)}
                />
              </Field>
              <Field label="LinkedIn" htmlFor="personal-linkedin">
                <TextInput
                  id="personal-linkedin"
                  value={value.personal.linkedin}
                  onChange={(event) => setPersonal('linkedin', event.target.value)}
                />
              </Field>
              <Field label="GitHub" htmlFor="personal-github">
                <TextInput
                  id="personal-github"
                  value={value.personal.github}
                  onChange={(event) => setPersonal('github', event.target.value)}
                />
              </Field>
            </div>

            <div className="space-y-2">
              <Field
                label="Professional summary"
                htmlFor="resume-summary"
                hint="2–4 sentences describing your experience and strengths."
              >
                <TextArea
                  id="resume-summary"
                  rows={5}
                  value={value.summary}
                  onChange={(event) => patch({ summary: event.target.value })}
                />
              </Field>
              {aiEnabled && (
                <div className="flex justify-end">
                  <Button variant="secondary" size="sm" onClick={generateSummary}>
                    <SparkleIcon />
                    Generate summary with AI
                  </Button>
                </div>
              )}
            </div>
          </section>
        )}

        {step === 'experience' && (
          <section className="space-y-3">
            {value.experience.map((item, index) => (
              <ExperienceCard
                key={item.id}
                item={item}
                index={index}
                total={value.experience.length}
                onChange={(patchItem) =>
                  updateList(
                    'experience',
                    value.experience.map((entry, i) => (i === index ? { ...entry, ...patchItem } : entry)),
                  )
                }
                onRemove={() =>
                  updateList(
                    'experience',
                    value.experience.filter((_, i) => i !== index),
                  )
                }
                onMove={(direction) => updateList('experience', move(value.experience, index, direction))}
                onAiBullet={
                  aiEnabled
                    ? (bulletIndex, text) => rewriteBullet('experience', index, item, bulletIndex, text)
                    : undefined
                }
              />
            ))}
            <AddButton
              label="Add experience"
              onClick={() => updateList('experience', [...value.experience, newExperience()])}
            />
          </section>
        )}

        {step === 'education' && (
          <section className="space-y-3">
            {value.education.map((item, index) => (
              <EducationCard
                key={item.id}
                item={item}
                index={index}
                total={value.education.length}
                onChange={(patchItem) =>
                  updateList(
                    'education',
                    value.education.map((entry, i) => (i === index ? { ...entry, ...patchItem } : entry)),
                  )
                }
                onRemove={() =>
                  updateList(
                    'education',
                    value.education.filter((_, i) => i !== index),
                  )
                }
                onMove={(direction) => updateList('education', move(value.education, index, direction))}
              />
            ))}
            <AddButton
              label="Add education"
              onClick={() => updateList('education', [...value.education, newEducation()])}
            />
          </section>
        )}

        {step === 'projects' && (
          <section className="space-y-3">
            {value.projects.map((item, index) => (
              <ProjectCard
                key={item.id}
                item={item}
                index={index}
                total={value.projects.length}
                onChange={(patchItem) =>
                  updateList(
                    'projects',
                    value.projects.map((entry, i) => (i === index ? { ...entry, ...patchItem } : entry)),
                  )
                }
                onRemove={() =>
                  updateList(
                    'projects',
                    value.projects.filter((_, i) => i !== index),
                  )
                }
                onMove={(direction) => updateList('projects', move(value.projects, index, direction))}
                onAiBullet={
                  aiEnabled
                    ? (bulletIndex, text) => rewriteBullet('projects', index, item, bulletIndex, text)
                    : undefined
                }
              />
            ))}
            <AddButton label="Add project" onClick={() => updateList('projects', [...value.projects, newProject()])} />
          </section>
        )}

        {step === 'skills' && (
          <section className="space-y-3">
            {value.skills.map((group, index) => (
              <RepeatableCard
                key={group.id}
                title={group.category || `Skill group ${index + 1}`}
                canMoveUp={index > 0}
                canMoveDown={index < value.skills.length - 1}
                onMoveUp={() => updateList('skills', move(value.skills, index, -1))}
                onMoveDown={() => updateList('skills', move(value.skills, index, 1))}
                onRemove={() => updateList('skills', value.skills.filter((_, i) => i !== index))}
              >
                <Field label="Category" htmlFor={`skill-category-${group.id}`}>
                  <TextInput
                    id={`skill-category-${group.id}`}
                    value={group.category}
                    placeholder="e.g. Languages"
                    onChange={(event) =>
                      updateList(
                        'skills',
                        value.skills.map((entry, i) =>
                          i === index ? { ...entry, category: event.target.value } : entry,
                        ),
                      )
                    }
                  />
                </Field>
                <StringListEditor
                  label="Skills"
                  items={group.items}
                  placeholder="e.g. TypeScript"
                  addLabel="Add skill"
                  onChange={(items) =>
                    updateList(
                      'skills',
                      value.skills.map((entry, i) => (i === index ? { ...entry, items } : entry)),
                    )
                  }
                />
              </RepeatableCard>
            ))}
            <div className="flex flex-wrap gap-2">
              <AddButton
                label="Add skill group"
                onClick={() => updateList('skills', [...value.skills, newSkillGroup()])}
              />
              {aiEnabled && (
                <Button variant="secondary" size="sm" onClick={suggestSkills}>
                  <SparkleIcon />
                  Suggest skills with AI
                </Button>
              )}
            </div>
          </section>
        )}

        {step === 'extras' && (
          <section className="space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-navy">Certifications</h3>
              {value.certifications.map((item, index) => (
                <CertificationCard
                  key={item.id}
                  item={item}
                  index={index}
                  total={value.certifications.length}
                  onChange={(patchItem) =>
                    updateList(
                      'certifications',
                      value.certifications.map((entry, i) => (i === index ? { ...entry, ...patchItem } : entry)),
                    )
                  }
                  onRemove={() =>
                    updateList(
                      'certifications',
                      value.certifications.filter((_, i) => i !== index),
                    )
                  }
                  onMove={(direction) =>
                    updateList('certifications', move(value.certifications, index, direction))
                  }
                />
              ))}
              <AddButton
                label="Add certification"
                onClick={() => updateList('certifications', [...value.certifications, newCertification()])}
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-navy">Languages</h3>
              {value.languages.map((item, index) => (
                <LanguageCard
                  key={item.id}
                  item={item}
                  index={index}
                  total={value.languages.length}
                  onChange={(patchItem) =>
                    updateList(
                      'languages',
                      value.languages.map((entry, i) => (i === index ? { ...entry, ...patchItem } : entry)),
                    )
                  }
                  onRemove={() =>
                    updateList(
                      'languages',
                      value.languages.filter((_, i) => i !== index),
                    )
                  }
                  onMove={(direction) => updateList('languages', move(value.languages, index, direction))}
                />
              ))}
              <AddButton
                label="Add language"
                onClick={() => updateList('languages', [...value.languages, newLanguage()])}
              />
            </div>
          </section>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <Button
          variant="secondary"
          size="sm"
          disabled={stepIndex <= 0}
          onClick={() => setStep(STEPS[Math.max(0, stepIndex - 1)].id)}
        >
          Previous
        </Button>
        <p className="text-xs text-slate-400">
          Step {stepIndex + 1} of {STEPS.length}
        </p>
        <Button
          variant="secondary"
          size="sm"
          disabled={stepIndex >= STEPS.length - 1}
          onClick={() => setStep(STEPS[Math.min(STEPS.length - 1, stepIndex + 1)].id)}
        >
          Next
        </Button>
      </div>

      <SuggestionModal
        open={suggestionOpen}
        title={aiTarget?.kind === 'summary' ? 'Generate a professional summary' : 'Improve this bullet'}
        description="Review the suggestion — nothing changes on your resume until you accept it."
        loading={suggestionLoading}
        error={suggestionError}
        original={modalOriginal}
        suggestion={suggestion?.suggestion ?? ''}
        notes={suggestion?.notes ?? []}
        originalLabel={aiTarget?.kind === 'summary' ? 'Current summary' : 'Current'}
        suggestionLabel={aiTarget?.kind === 'summary' ? 'Suggested summary' : 'Suggested'}
        onAccept={aiTarget?.kind === 'summary' ? applySummary : applyBullet}
        onClose={closeSuggestion}
      />

      <SkillsModal
        open={aiTarget?.kind === 'skills'}
        loading={skillsLoading}
        error={skillsError}
        notes={skillNotes}
        groups={skillGroups}
        existingSkills={value.skills.flatMap((group) => group.items)}
        onAccept={applySkills}
        onClose={closeSkills}
      />
    </div>
  );
}

function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M12 3l1.6 4.7L18.3 9l-4.7 1.3L12 15l-1.6-4.7L5.7 9l4.7-1.3zM18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </svg>
  );
}

function DateRangeFields({
  idPrefix,
  startDate,
  endDate,
  current,
  onStart,
  onEnd,
  onCurrent,
}: {
  idPrefix: string;
  startDate: string;
  endDate: string;
  current: boolean;
  onStart: (value: string) => void;
  onEnd: (value: string) => void;
  onCurrent: (value: boolean) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Start date" htmlFor={`${idPrefix}-start`}>
        <TextInput
          id={`${idPrefix}-start`}
          value={startDate}
          placeholder="e.g. Jan 2022"
          onChange={(event) => onStart(event.target.value)}
        />
      </Field>
      <Field label="End date" htmlFor={`${idPrefix}-end`}>
        <TextInput
          id={`${idPrefix}-end`}
          value={current ? '' : endDate}
          placeholder="e.g. Present"
          disabled={current}
          onChange={(event) => onEnd(event.target.value)}
        />
      </Field>
      <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-brand-600"
          checked={current}
          onChange={(event) => onCurrent(event.target.checked)}
        />
        I currently work here
      </label>
    </div>
  );
}

function ExperienceCard({
  item,
  index,
  total,
  onChange,
  onRemove,
  onMove,
  onAiBullet,
}: {
  item: ExperienceItem;
  index: number;
  total: number;
  onChange: (patch: Partial<ExperienceItem>) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  onAiBullet?: (bulletIndex: number, text: string) => void;
}) {
  return (
    <RepeatableCard
      title={item.role || item.company || `Experience ${index + 1}`}
      canMoveUp={index > 0}
      canMoveDown={index < total - 1}
      onMoveUp={() => onMove(-1)}
      onMoveDown={() => onMove(1)}
      onRemove={onRemove}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Job title" htmlFor={`exp-role-${item.id}`}>
          <TextInput
            id={`exp-role-${item.id}`}
            value={item.role}
            onChange={(event) => onChange({ role: event.target.value })}
          />
        </Field>
        <Field label="Company" htmlFor={`exp-company-${item.id}`}>
          <TextInput
            id={`exp-company-${item.id}`}
            value={item.company}
            onChange={(event) => onChange({ company: event.target.value })}
          />
        </Field>
        <Field label="Location" htmlFor={`exp-location-${item.id}`} hint="e.g. Remote">
          <TextInput
            id={`exp-location-${item.id}`}
            value={item.location}
            onChange={(event) => onChange({ location: event.target.value })}
          />
        </Field>
      </div>
      <DateRangeFields
        idPrefix={`exp-${item.id}`}
        startDate={item.startDate}
        endDate={item.endDate}
        current={item.current}
        onStart={(value) => onChange({ startDate: value })}
        onEnd={(value) => onChange({ endDate: value })}
        onCurrent={(value) => onChange({ current: value, endDate: value ? '' : item.endDate })}
      />
      <StringListEditor
        label="Achievements"
        items={item.bullets}
        placeholder="Describe an impact you had"
        addLabel="Add bullet"
        onChange={(bullets) => onChange({ bullets })}
        onAiRewrite={onAiBullet}
      />
    </RepeatableCard>
  );
}

function EducationCard({
  item,
  index,
  total,
  onChange,
  onRemove,
  onMove,
}: {
  item: EducationItem;
  index: number;
  total: number;
  onChange: (patch: Partial<EducationItem>) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <RepeatableCard
      title={item.school || `Education ${index + 1}`}
      canMoveUp={index > 0}
      canMoveDown={index < total - 1}
      onMoveUp={() => onMove(-1)}
      onMoveDown={() => onMove(1)}
      onRemove={onRemove}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="School" htmlFor={`edu-school-${item.id}`}>
          <TextInput
            id={`edu-school-${item.id}`}
            value={item.school}
            onChange={(event) => onChange({ school: event.target.value })}
          />
        </Field>
        <Field label="Degree" htmlFor={`edu-degree-${item.id}`}>
          <TextInput
            id={`edu-degree-${item.id}`}
            value={item.degree}
            placeholder="e.g. B.Sc."
            onChange={(event) => onChange({ degree: event.target.value })}
          />
        </Field>
        <Field label="Field of study" htmlFor={`edu-field-${item.id}`}>
          <TextInput
            id={`edu-field-${item.id}`}
            value={item.field}
            onChange={(event) => onChange({ field: event.target.value })}
          />
        </Field>
        <Field label="Location" htmlFor={`edu-location-${item.id}`}>
          <TextInput
            id={`edu-location-${item.id}`}
            value={item.location}
            onChange={(event) => onChange({ location: event.target.value })}
          />
        </Field>
      </div>
      <DateRangeFields
        idPrefix={`edu-${item.id}`}
        startDate={item.startDate}
        endDate={item.endDate}
        current={item.current}
        onStart={(value) => onChange({ startDate: value })}
        onEnd={(value) => onChange({ endDate: value })}
        onCurrent={(value) => onChange({ current: value, endDate: value ? '' : item.endDate })}
      />
      <Field label="Details" htmlFor={`edu-details-${item.id}`} hint="Honours, relevant coursework, GPA.">
        <TextArea
          id={`edu-details-${item.id}`}
          rows={2}
          value={item.details}
          onChange={(event) => onChange({ details: event.target.value })}
        />
      </Field>
    </RepeatableCard>
  );
}

function ProjectCard({
  item,
  index,
  total,
  onChange,
  onRemove,
  onMove,
  onAiBullet,
}: {
  item: ProjectItem;
  index: number;
  total: number;
  onChange: (patch: Partial<ProjectItem>) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  onAiBullet?: (bulletIndex: number, text: string) => void;
}) {
  return (
    <RepeatableCard
      title={item.name || `Project ${index + 1}`}
      canMoveUp={index > 0}
      canMoveDown={index < total - 1}
      onMoveUp={() => onMove(-1)}
      onMoveDown={() => onMove(1)}
      onRemove={onRemove}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Project name" htmlFor={`proj-name-${item.id}`}>
          <TextInput
            id={`proj-name-${item.id}`}
            value={item.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>
        <Field label="Your role" htmlFor={`proj-role-${item.id}`}>
          <TextInput
            id={`proj-role-${item.id}`}
            value={item.role}
            onChange={(event) => onChange({ role: event.target.value })}
          />
        </Field>
        <Field label="Link" htmlFor={`proj-link-${item.id}`}>
          <TextInput
            id={`proj-link-${item.id}`}
            value={item.link}
            onChange={(event) => onChange({ link: event.target.value })}
          />
        </Field>
        <Field label="Dates" htmlFor={`proj-end-${item.id}`} hint="e.g. 2023 – 2024">
          <TextInput
            id={`proj-end-${item.id}`}
            value={item.endDate}
            onChange={(event) => onChange({ endDate: event.target.value })}
          />
        </Field>
      </div>
      <StringListEditor
        label="Highlights"
        items={item.bullets}
        placeholder="What did you build or achieve?"
        addLabel="Add bullet"
        onChange={(bullets) => onChange({ bullets })}
        onAiRewrite={onAiBullet}
      />
    </RepeatableCard>
  );
}

function CertificationCard({
  item,
  index,
  total,
  onChange,
  onRemove,
  onMove,
}: {
  item: CertificationItem;
  index: number;
  total: number;
  onChange: (patch: Partial<CertificationItem>) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <RepeatableCard
      title={item.name || `Certification ${index + 1}`}
      canMoveUp={index > 0}
      canMoveDown={index < total - 1}
      onMoveUp={() => onMove(-1)}
      onMoveDown={() => onMove(1)}
      onRemove={onRemove}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" htmlFor={`cert-name-${item.id}`}>
          <TextInput
            id={`cert-name-${item.id}`}
            value={item.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>
        <Field label="Issuer" htmlFor={`cert-issuer-${item.id}`}>
          <TextInput
            id={`cert-issuer-${item.id}`}
            value={item.issuer}
            onChange={(event) => onChange({ issuer: event.target.value })}
          />
        </Field>
        <Field label="Date" htmlFor={`cert-date-${item.id}`}>
          <TextInput
            id={`cert-date-${item.id}`}
            value={item.date}
            placeholder="e.g. 2024"
            onChange={(event) => onChange({ date: event.target.value })}
          />
        </Field>
        <Field label="Link" htmlFor={`cert-link-${item.id}`}>
          <TextInput
            id={`cert-link-${item.id}`}
            value={item.link}
            onChange={(event) => onChange({ link: event.target.value })}
          />
        </Field>
      </div>
    </RepeatableCard>
  );
}

function LanguageCard({
  item,
  index,
  total,
  onChange,
  onRemove,
  onMove,
}: {
  item: LanguageItem;
  index: number;
  total: number;
  onChange: (patch: Partial<LanguageItem>) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <RepeatableCard
      title={item.name || `Language ${index + 1}`}
      canMoveUp={index > 0}
      canMoveDown={index < total - 1}
      onMoveUp={() => onMove(-1)}
      onMoveDown={() => onMove(1)}
      onRemove={onRemove}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Language" htmlFor={`lang-name-${item.id}`}>
          <TextInput
            id={`lang-name-${item.id}`}
            value={item.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>
        <Field label="Proficiency" htmlFor={`lang-prof-${item.id}`}>
          <TextInput
            id={`lang-prof-${item.id}`}
            value={item.proficiency}
            placeholder="e.g. Native, Fluent, B2"
            onChange={(event) => onChange({ proficiency: event.target.value })}
          />
        </Field>
      </div>
    </RepeatableCard>
  );
}
