"""Import the owner's notebook source cells into the versioned DevPath curriculum."""

import argparse
import json
import re
from pathlib import Path


NOTEBOOKS = {
    'collections': 'base/python-collections.ipynb',
    'strings': 'base/python-str.ipynb',
    'collections-module': 'base/python-collections-module.ipynb',
    'errors': 'base/python-exceptions.ipynb',
    'oop': 'oop/oop-basics.ipynb',
    'oop-model': 'oop/oop-advanced.ipynb',
    'oop-design': 'oop/oop-design.ipynb',
}
LINKS = {Path(path).name: topic for topic, path in NOTEBOOKS.items()}


def rewrite_links(markdown: str) -> str:
    def replace(match: re.Match[str]) -> str:
        label, target = match.groups()
        if target.startswith(('https://', 'http://', '#')):
            return match.group(0)
        name = Path(target).name
        if name in LINKS:
            return f'[{label}](#lesson/{LINKS[name]})'
        return label

    return re.sub(r'\[([^\]\n]+)\]\(([^)\n]+)\)', replace, markdown)


def import_notebook(path: Path) -> list[dict[str, str]]:
    cells = json.loads(path.read_text(encoding='utf-8'))['cells']
    sections = []
    title = ''
    blocks = []

    def flush() -> None:
        if title and blocks:
            sections.append({'title': title, 'markdown': '\n\n'.join(blocks).strip()})

    # The first cell is notebook metadata. Source and version are explicit in DevPath.
    for cell in cells[1:]:
        source = ''.join(cell['source']).strip()
        if not source:
            continue
        if cell['cell_type'] == 'markdown':
            heading = re.match(r'^(?:---\s*)?###\s+([^\n]+)(?:\n|$)', source)
            if heading:
                flush()
                title = re.sub(r'^\d+(?:\.\d+)*\.\s*', '', heading[1]).replace('`', '')
                blocks = []
                source = source[heading.end():].strip()
            if source:
                blocks.append(rewrite_links(source))
        elif cell['cell_type'] == 'code':
            blocks.append(f'```python\n{source}\n```')
    flush()
    return sections


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--notes', type=Path, default=Path('../Notes/python'))
    parser.add_argument('--output', type=Path, default=Path('src/content/python-core/notebooks.json'))
    args = parser.parse_args()
    result = {}
    for topic, path in NOTEBOOKS.items():
        sections = import_notebook(args.notes / path)
        result[topic] = {'source': f'Notes/python/{path}', 'sections': sections}
        print(f'{topic}: {len(sections)} sections')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    manifest = {
        topic: {'source': item['source'], 'titles': [section['title'] for section in item['sections']]}
        for topic, item in result.items()
    }
    args.output.with_name('notebooks-manifest.json').write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8'
    )


if __name__ == '__main__':
    main()
