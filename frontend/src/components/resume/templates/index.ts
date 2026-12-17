import type { FC } from 'react';
import { ClassicTemplate } from './classic';
import { ModernTemplate } from './modern';
import { MinimalTemplate } from './minimal';
import { CreativeTemplate } from './creative';
import { StudentTemplate } from './student';
import type { TemplateProps } from './shared';

export type { TemplateProps };

/**
 * Registry of the available templates. Keys must match the `templateKey`
 * values accepted by the backend (see ResumeService.TEMPLATE_KEYS).
 */
export const TEMPLATE_COMPONENTS: Record<string, FC<TemplateProps>> = {
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
  creative: CreativeTemplate,
  student: StudentTemplate,
};

export function templateComponent(key: string): FC<TemplateProps> {
  return TEMPLATE_COMPONENTS[key] ?? TEMPLATE_COMPONENTS.classic;
}
