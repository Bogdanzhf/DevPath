import type { Lesson } from '../curriculum';
import { coreDetails, loadCoreSections, type Detail, type LessonSection } from './python-core';
import { advancedDetails } from './advanced-python';
import { algorithmDetails } from './algorithms';
import { backendDetails } from './backend';
import { sqlDetails } from './sql';
import { finalDetails } from './practice';
import { dlDetails } from './dl';
import { mlDetails } from './ml';
import { dataDetails } from './data';
import { statsDetails } from './stats';
import { mathDetails } from './math';

export type { LessonSection };
export const lessonDetails: Record<string, Detail> = { ...coreDetails, ...advancedDetails, ...algorithmDetails, ...backendDetails, ...sqlDetails, ...mathDetails, ...statsDetails, ...dataDetails, ...mlDetails, ...dlDetails, ...finalDetails };

export async function loadLessonSections(id: string): Promise<LessonSection[]> {
  return id in coreDetails ? loadCoreSections(id) : lessonDetails[id].sections;
}

export function enrichLessons(base: Lesson[]): Lesson[] {
  const result = base.map(item => {
    const detail = lessonDetails[item.id];
    return detail ? { ...item, questions: [...item.questions, ...detail.questions] } : item;
  });
  for (const [id, detail] of Object.entries(lessonDetails)) {
    if (!result.some(item => item.id === id)) {
      result.push({ id, theory: '', source: detail.sources[0].href, questions: detail.questions });
    }
  }
  return result;
}
