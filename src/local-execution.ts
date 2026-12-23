import type { Exercise } from './tasks';

export function taskFingerprint(task: Exercise, code: string): string {
  let hash = 2166136261;
  for (const char of `${task.id}\0${task.tests}\0${code}`) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function createLocalTaskScript(task: Exercise, code: string): string {
  const report = { schema: 1, task: task.id, fingerprint: taskFingerprint(task,code), passed: true };
  const filename = `${task.id}-result.json`;
  const command=task.profile==='backend'?'poetry run python':'python';
  return `# DevPath: ${task.title}\n# Python 3.14+, запуск: ${command} ${task.id}.py\n# Определения решения остаются на уровне модуля для spawn.\n\n${code.trimEnd()}\n\nif __name__ == '__main__':\n    import sys as _dp_sys\n    import json as _dp_json\n    from pathlib import Path as _dp_Path\n    if _dp_sys.version_info < (3, 14):\n        raise RuntimeError('DevPath: требуется Python 3.14 или новее')\n    if not __debug__:\n        raise RuntimeError('Запусти без -O, чтобы выполнить assert')\n    _dp_tests = ${JSON.stringify(task.tests)}\n    exec(compile(_dp_tests, '<devpath-tests>', 'exec'), globals())\n    _dp_report = _dp_Path(__file__).with_name(${JSON.stringify(filename)})\n    _dp_report.write_text(${JSON.stringify(JSON.stringify(report))}, encoding='utf-8')\n    print('Все проверки пройдены:', _dp_report)\n`;
}

export function validateLocalTaskReport(report: unknown, task: Exercise, code: string): boolean {
  if (!report || typeof report !== 'object') return false;
  const data = report as Record<string, unknown>;
  return data.schema === 1 && data.task === task.id && data.passed === true && data.fingerprint === taskFingerprint(task,code);
}
