export type Progress = { version: 1; studied: string[]; readSections: string[]; studiedApi: string[]; solved: string[]; answers: Record<string, boolean>; drafts: Record<string, string>; mistakes: Record<string, number>; theme: 'light' | 'dark' };
export const emptyProgress: Progress = { version: 1, studied: [], readSections: [], studiedApi: [], solved: [], answers: {}, drafts: {}, mistakes: {}, theme: 'light' };
const key = 'devpath.progress.v1';

export function validateProgress(value: unknown): Progress {
  if (!value || typeof value !== 'object') throw new Error('Файл прогресса не распознан');
  const p = value as Partial<Progress>;
  const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every(v => typeof v === 'string');
  const record = (x: unknown, type: string) => !!x && typeof x === 'object' && !Array.isArray(x) && Object.values(x).every(v => typeof v === type);
  if (p.version !== 1 || !strings(p.studied) || (p.readSections !== undefined && !strings(p.readSections)) || (p.studiedApi !== undefined && !strings(p.studiedApi)) || !strings(p.solved) || !record(p.answers, 'boolean') || !record(p.drafts, 'string') || !record(p.mistakes, 'number') || !['light','dark'].includes(p.theme || '')) throw new Error('Некорректный формат прогресса');
  return { ...p, studied: [...new Set(p.studied)], readSections: [...new Set(p.readSections ?? [])], studiedApi: [...new Set(p.studiedApi ?? [])], solved: [...new Set(p.solved)] } as Progress;
}

export function loadProgress(): Progress {
  try { const saved = localStorage.getItem(key); return saved ? validateProgress(JSON.parse(saved)) : emptyProgress; }
  catch { return emptyProgress; }
}

export function saveProgress(progress: Progress) { localStorage.setItem(key, JSON.stringify(progress)); }
export function answerMatches(input: string, expected: string): boolean {
  const normalize = (s: string) => s.trim().replace(/\s/g, '').replace(',', '.').replace('−','-');
  const a = normalize(input), b = normalize(expected);
  if (a === b) return true;
  if (!a || !b) return false;
  function number(s: string) { const parts = s.split('/'); return parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(s); }
  const x = number(a), y = number(b);
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x-y) < 1e-9;
}
