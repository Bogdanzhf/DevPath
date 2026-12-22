import { describe, expect, it } from 'vitest';
import { bootcampStages, lessons, topics } from './curriculum';
import { exercises } from './tasks';
import { answerMatches, emptyProgress, validateProgress } from './progress';

describe('учебная карта', () => {
  it('содержит уникальные темы, совместимые ссылки и ациклические зависимости', () => {
    const ids = new Set(topics.map(t => t.id));
    expect(ids.size).toBe(topics.length);
    function visit(id: string, path: string[]) {
      expect(path).not.toContain(id);
      const topic = topics.find(t => t.id === id);
      expect(topic).toBeDefined();
      for (const dep of topic!.prerequisites) visit(dep, [...path, id]);
    }
    for (const id of ids) visit(id, []);
    for (const l of lessons) expect(ids.has(l.id)).toBe(true);
    for (const task of exercises) expect(ids.has(task.topic)).toBe(true);
    for (const stage of bootcampStages) for (const id of stage.ids) expect(ids.has(id)).toBe(true);
    expect(new Set(exercises.map(e => e.id)).size).toBe(exercises.length);
  });
  it('содержит корректные варианты вопросов', () => {
    for (const { questions } of lessons) for (const q of questions) {
      if (q.options) expect(q.options.filter(a => a === q.answer)).toHaveLength(1);
    }
  });
});

describe('прогресс и математический ввод', () => {
  it('валидирует экспорт и отвергает поврежденные файлы', () => {
    expect(validateProgress(JSON.parse(JSON.stringify(emptyProgress)))).toEqual(emptyProgress);
    expect(() => validateProgress({ version: 1, studied: ['a'] })).toThrow();
    expect(validateProgress({ ...emptyProgress, studied: ['a', 'a'] }).studied).toEqual(['a']);
  });
  it('понимает запятую, унарный минус, дробь и пробелы', () => {
    expect(answerMatches('0,5', '0.5')).toBe(true);
    expect(answerMatches('1 / 2', '0.5')).toBe(true);
    expect(answerMatches('−3', '-3')).toBe(true);
    expect(answerMatches(' ', '0')).toBe(false);
    expect(answerMatches('1/0', '0')).toBe(false);
  });
});
