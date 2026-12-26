import { parseSections, type Detail } from '../python-core';
import metadata from './lessons.json';

const files = import.meta.glob<string>('./*.md', { eager: true, query: '?raw', import: 'default' });

export const statsDetails: Record<string, Detail> = Object.fromEntries(
  Object.entries(metadata).map(([id, lesson]) => [id, {
    ...lesson,
    sections: parseSections(files['./' + id + '.md']),
    version: 'Статистика и продуктовая аналитика',
  }]),
);
