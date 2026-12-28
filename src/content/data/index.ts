import { parseSections, type Detail } from '../python-core';
import metadata from './lessons.json';

const files = import.meta.glob<string>('./*.md', { eager: true, query: '?raw', import: 'default' });

export const dataDetails: Record<string, Detail> = Object.fromEntries(
  Object.entries(metadata).map(([id, lesson]) => [id, {
    ...lesson,
    sections: parseSections(files['./' + id + '.md']),
    version: 'Data Science · Python 3.14',
  }]),
);
