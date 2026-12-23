"""Generate a reproducible public API inventory from the selected CPython interpreter."""

import argparse
import builtins
import importlib
import inspect
import json
import re
import sys
from pathlib import Path


BUILTIN_TYPES = (str, bytes, bytearray, list, tuple, dict, set, frozenset, int, float, complex, bool, range, memoryview)
MODULES = {
    'collections': 'collections-module', 'collections.abc': 'collections-module',
    'copy': 'objects', 'decimal': 'numbers', 'fractions': 'numbers',
    'unicodedata': 'strings', 'string': 'strings', 'textwrap': 'strings',
    'pathlib': 'files', 'io': 'files', 'json': 'files', 'csv': 'files', 'contextlib': 'files',
    'importlib': 'modules', 'inspect': 'functions', 'keyword': 'syntax', 'ast': 'syntax',
    'dataclasses': 'oop-model', 'enum': 'oop-model', 'abc': 'oop-model',
    'itertools': 'stdlib', 'functools': 'stdlib', 'operator': 'stdlib', 'heapq': 'heaps', 'bisect': 'search',
    'graphlib': 'graphs',
    'math': 'stdlib', 'statistics': 'stdlib', 'random': 'stdlib', 'secrets': 'stdlib',
    'datetime': 'stdlib', 'zoneinfo': 'stdlib', 'time': 'stdlib', 're': 'stdlib', 'logging': 'stdlib',
    'warnings': 'errors', 'traceback': 'errors', 'hashlib': 'stdlib', 'hmac': 'stdlib',
    'unittest': 'stdlib', 'unittest.mock': 'stdlib',
    'typing': 'typing', 'annotationlib': 'typing', 'types': 'runtime', 'dis': 'runtime',
    'sys': 'runtime', 'sysconfig': 'runtime', 'gc': 'memory', 'weakref': 'memory',
    'tracemalloc': 'memory', 'timeit': 'profiling', 'cProfile': 'profiling', 'pstats': 'profiling',
    'threading': 'threads', 'queue': 'threads', 'multiprocessing': 'processes',
    'multiprocessing.shared_memory': 'processes', 'concurrent.futures': 'concurrency',
    'concurrent.interpreters': 'processes', 'asyncio': 'asyncio', 'contextvars': 'async-resilience',
}
TYPE_TOPICS = {str: 'strings', bytes: 'strings', bytearray: 'strings', memoryview: 'strings',
               int: 'numbers', float: 'numbers', complex: 'numbers', bool: 'numbers', range: 'control'}
CATEGORIES = {'str': 'Строки', 'bytes': 'Двоичные данные', 'bytearray': 'Двоичные данные',
              'memoryview': 'Двоичные данные', 'list': 'Последовательности', 'tuple': 'Последовательности',
              'dict': 'Отображения', 'set': 'Множества', 'frozenset': 'Множества', 'int': 'Числа',
              'float': 'Числа', 'complex': 'Числа', 'bool': 'Логика', 'range': 'Последовательности'}
CORE_PROTOCOLS = ('__iter__', '__next__', '__len__', '__getitem__', '__setitem__', '__delitem__',
                  '__contains__', '__hash__', '__eq__', '__lt__', '__bool__', '__enter__', '__exit__', '__call__')


def signature(obj, name: str) -> str:
    try:
        # Default reprs may include transient process addresses; keep the API shape stable.
        return re.sub(r' at 0x[0-9a-fA-F]+', '', f'{name}{inspect.signature(obj)}')
    except (TypeError, ValueError):
        return ''


def kind(obj) -> str:
    if inspect.isclass(obj):
        return 'Класс'
    if inspect.ismethoddescriptor(obj) or inspect.ismethod(obj):
        return 'Метод'
    if inspect.isroutine(obj) or callable(obj):
        return 'Функция'
    if isinstance(obj, property) or inspect.isdatadescriptor(obj):
        return 'Атрибут'
    return 'Значение'


def documentation(obj) -> str:
    doc = inspect.getdoc(obj) or ''
    return doc.split('\n\n', 1)[0][:650].strip()


def public_names(module):
    names = getattr(module, '__all__', None)
    if names is not None:
        return sorted(set(name for name in names if not name.startswith('_') and hasattr(module, name)))
    output = []
    for name in dir(module):
        if name.startswith('_'):
            continue
        obj = getattr(module, name)
        if inspect.ismodule(obj):
            continue
        owner = getattr(obj, '__module__', None)
        if owner == module.__name__ or owner is None:
            output.append(name)
    return output


def generate() -> list[dict]:
    docs_base = f'https://docs.python.org/{sys.version_info.major}.{sys.version_info.minor}/library/'
    version = '.'.join(map(str, sys.version_info[:3]))
    result = {}

    def add(name, obj, group, topic, url, category='', override_kind=None):
        if name in result:
            return
        entry_kind = override_kind or kind(obj)
        description = documentation(obj) if entry_kind != 'Значение' else ''
        result[name] = {'name': name, 'library': group, 'topic': topic, 'url': url,
                        'description': description, 'signature': signature(obj, name),
                        'kind': entry_kind, 'category': category, 'version': version}

    def members(cls, name, group, topic, url, category=''):
        for item in dir(cls):
            if item.startswith('_') and item not in CORE_PROTOCOLS:
                continue
            try:
                obj = getattr(cls, item)
            except AttributeError:
                continue
            member_kind = 'Метод' if callable(obj) else 'Атрибут'
            add(f'{name}.{item}', obj, group, topic, url, category, member_kind)

    for name in dir(builtins):
        if name.startswith('_'):
            continue
        obj = getattr(builtins, name)
        if inspect.isclass(obj) and issubclass(obj, BaseException):
            topic, url, category = 'errors', docs_base+'exceptions.html', 'Исключения'
        else:
            topic = 'syntax'
            url, category = docs_base+'functions.html', 'Встроенные функции и объекты'
            if inspect.isclass(obj) and obj in BUILTIN_TYPES:
                topic = TYPE_TOPICS.get(obj, 'collections')
                url, category = docs_base+'stdtypes.html', CATEGORIES[obj.__name__]
        add(name, obj, 'Python', topic, url, category)

    for cls in BUILTIN_TYPES:
        topic = TYPE_TOPICS.get(cls, 'collections')
        members(cls, cls.__name__, 'Python', topic, docs_base+'stdtypes.html', cls.__name__)

    for mod_name, topic in MODULES.items():
        module = importlib.import_module(mod_name)
        url = docs_base + mod_name + '.html'
        for short_name in public_names(module):
            obj = getattr(module, short_name)
            name = f'{mod_name}.{short_name}'
            add(name, obj, mod_name, topic, url, mod_name)
            if inspect.isclass(obj):
                members(obj, name, mod_name, topic, url, short_name)

    return sorted(result.values(), key=lambda entry: (entry['library'], entry['name']))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=Path('src/content/python-core/api.json'))
    parser.add_argument('--raw', action='store_true', help='Export original public docstrings for local translation.')
    args = parser.parse_args()
    if sys.version_info[:2] != (3, 14):
        parser.error('Use the Python 3.14 interpreter to generate this curriculum inventory.')
    data = generate()
    if not args.raw:
        localize(data)
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(data)} API members in {len({item["library"] for item in data})} groups')


def localize(entries: list[dict]) -> None:
    path = Path(__file__).with_name('api_translations.json')
    translations = json.loads(path.read_text(encoding='utf-8'))
    for entry in entries:
        source = entry['description']
        if source:
            if source not in translations:
                raise ValueError(f'Нет русского перевода для {entry["name"]}. Сначала обновите словарь переводов.')
            entry['description'] = translations[source]
        else:
            entry['description'] = 'У объекта нет собственного текстового описания. Сигнатура и ссылка помогают уточнить его назначение.'


if __name__ == '__main__':
    main()
