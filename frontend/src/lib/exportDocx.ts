import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TabStopPosition,
  TabStopType,
  TextRun,
} from 'docx';
import type { ResumeData } from '@/types/resume';
import { templateMeta } from '@/lib/resumeDefaults';

const FONT = 'Calibri';

function toHex(color: string): string {
  return color.replace('#', '').toUpperCase();
}

function dateRange(start: string, end: string, current?: boolean): string {
  const tail = current ? 'Present' : end;
  if (start && tail) return `${start} – ${tail}`;
  return start || tail || '';
}

function sectionHeading(text: string, accent: string): Paragraph {
  return new Paragraph({
    spacing: { before: 280, after: 100 },
    border: { bottom: { color: toHex(accent), size: 6, style: BorderStyle.SINGLE, space: 3 } },
    children: [
      new TextRun({ text: text.toUpperCase(), bold: true, color: toHex(accent), size: 22, font: FONT }),
    ],
  });
}

function entryLine(left: string, right: string): Paragraph {
  return new Paragraph({
    spacing: { before: 140 },
    tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
    children: [
      new TextRun({ text: left, bold: true, size: 22, font: FONT }),
      new TextRun({ text: `\t${right}`, size: 18, color: '666666', font: FONT }),
    ],
  });
}

function mutedLine(text: string): Paragraph {
  return new Paragraph({
    children: [new TextRun({ text, size: 18, color: '666666', font: FONT })],
  });
}

function bodyLine(text: string): Paragraph {
  return new Paragraph({ children: [new TextRun({ text, size: 20, font: FONT })] });
}

function bulletLine(text: string): Paragraph {
  return new Paragraph({
    bullet: { level: 0 },
    children: [new TextRun({ text, size: 20, font: FONT })],
  });
}

function contacts(data: ResumeData): string[] {
  const { personal } = data;
  return [
    personal.email,
    personal.phone,
    personal.location,
    personal.website,
    personal.linkedin,
    personal.github,
  ].filter((value): value is string => Boolean(value && value.trim()));
}

function safeFileName(name: string): string {
  const cleaned = name.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ');
  return cleaned || 'resume';
}

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Builds a clean, single-column, ATS-friendly .docx from the resume document.
 * The template only influences the accent colour — Word output stays linear so
 * parsers can read it reliably.
 */
export async function exportResumeDocx(
  data: ResumeData,
  templateKey: string,
  title: string,
): Promise<void> {
  const accent = toHex(templateMeta(templateKey).accent);
  const children: Paragraph[] = [];
  const { personal } = data;

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({ text: personal.fullName || 'Your Name', bold: true, size: 40, color: accent, font: FONT }),
      ],
    }),
  );

  if (personal.headline) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [new TextRun({ text: personal.headline, size: 22, color: '444444', font: FONT })],
      }),
    );
  }

  const contactList = contacts(data);
  if (contactList.length > 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [new TextRun({ text: contactList.join('  •  '), size: 18, color: '666666', font: FONT })],
      }),
    );
  }

  if (data.summary.trim()) {
    children.push(sectionHeading('Summary', accent));
    children.push(bodyLine(data.summary));
  }

  if (data.experience.some((item) => item.company || item.role)) {
    children.push(sectionHeading('Experience', accent));
    data.experience.forEach((item) => {
      const left = [item.role || 'Role', item.company].filter(Boolean).join(' · ');
      children.push(entryLine(left, dateRange(item.startDate, item.endDate, item.current)));
      if (item.location) children.push(mutedLine(item.location));
      item.bullets
        .filter((bullet) => bullet.trim())
        .forEach((bullet) => children.push(bulletLine(bullet)));
    });
  }

  if (data.education.some((item) => item.school || item.degree)) {
    children.push(sectionHeading('Education', accent));
    data.education.forEach((item) => {
      const left = [item.degree, item.field].filter(Boolean).join(', ') || 'Degree';
      children.push(entryLine(left, dateRange(item.startDate, item.endDate, item.current)));
      const school = [item.school, item.location].filter(Boolean).join(' · ');
      if (school) children.push(mutedLine(school));
      if (item.details) children.push(bodyLine(item.details));
    });
  }

  if (data.projects.some((item) => item.name)) {
    children.push(sectionHeading('Projects', accent));
    data.projects.forEach((item) => {
      const left = [item.name || 'Project', item.role].filter(Boolean).join(' · ');
      children.push(entryLine(left, dateRange(item.startDate, item.endDate)));
      if (item.link) children.push(mutedLine(item.link));
      item.bullets
        .filter((bullet) => bullet.trim())
        .forEach((bullet) => children.push(bulletLine(bullet)));
    });
  }

  const skillGroups = data.skills.filter((group) => group.category || group.items.some(Boolean));
  if (skillGroups.length > 0) {
    children.push(sectionHeading('Skills', accent));
    skillGroups.forEach((group) => {
      const list = group.items.filter(Boolean).join(', ');
      children.push(
        new Paragraph({
          children: [
            ...(group.category ? [new TextRun({ text: `${group.category}: `, bold: true, size: 20, font: FONT })] : []),
            new TextRun({ text: list, size: 20, font: FONT }),
          ],
        }),
      );
    });
  }

  if (data.certifications.some((item) => item.name)) {
    children.push(sectionHeading('Certifications', accent));
    data.certifications.forEach((item) => {
      const left = [item.name, item.issuer].filter(Boolean).join(' · ');
      children.push(entryLine(left, item.date));
    });
  }

  if (data.languages.some((item) => item.name)) {
    children.push(sectionHeading('Languages', accent));
    children.push(
      bodyLine(
        data.languages
          .map((item) => [item.name, item.proficiency].filter(Boolean).join(' — '))
          .join(', '),
      ),
    );
  }

  const doc = new Document({
    creator: 'ResumeCraft',
    title,
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  download(blob, `${safeFileName(title)}.docx`);
}
