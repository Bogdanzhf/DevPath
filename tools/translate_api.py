"""Translate public docstrings locally with Argos en→ru and CTranslate2."""

import argparse
import json
import re
from pathlib import Path
from zipfile import ZipFile

import ctranslate2
import sentencepiece


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('model', type=Path, help='translate-en_ru-1_9.argosmodel')
    parser.add_argument('inventories', nargs='+', type=Path)
    parser.add_argument('--output', type=Path, default=Path('tools/api_translations.json'))
    args = parser.parse_args()
    model_dir = args.model.parent / 'translate-en_ru-1_9'
    if not (model_dir / 'model/model.bin').exists():
        with ZipFile(args.model) as archive:
            for name in archive.namelist():
                if name in ('translate-en_ru-1_9/sentencepiece.model',
                            'translate-en_ru-1_9/model/config.json',
                            'translate-en_ru-1_9/model/model.bin',
                            'translate-en_ru-1_9/model/shared_vocabulary.json'):
                    archive.extract(name, args.model.parent)
    processor = sentencepiece.SentencePieceProcessor(model_file=str(model_dir / 'sentencepiece.model'))
    translator = ctranslate2.Translator(str(model_dir / 'model'), device='cpu', compute_type='int8', intra_threads=4)
    translations = json.loads(args.output.read_text(encoding='utf-8')) if args.output.exists() else {}
    descriptions = {entry['description'] for file in args.inventories
                    for entry in json.loads(file.read_text(encoding='utf-8')) if entry['description']}
    pending = sorted(descriptions - translations.keys(), key=len)
    print(f'{len(pending)} unique descriptions to translate', flush=True)
    for offset in range(0, len(pending), 48):
        batch = pending[offset:offset+48]
        # A first-paragraph docstring may contain several lines. Preserve its identifiers in the source map.
        tokens = [processor.encode(re.sub(r'\s+', ' ', source), out_type=str) for source in batch]
        result = translator.translate_batch(tokens, beam_size=3, max_batch_size=16, max_decoding_length=420)
        for source, item in zip(batch, result):
            translated = processor.decode(item.hypotheses[0]).strip()
            if not re.search('[а-яА-ЯёЁ]', translated):
                translated = f'Обозначение операции или сигнатура: {source}'
            translations[source] = translated
        args.output.write_text(json.dumps(translations, ensure_ascii=False, indent=2, sort_keys=True)+'\n', encoding='utf-8')
        print(f'{min(offset+48,len(pending))}/{len(pending)}', flush=True)


if __name__ == '__main__':
    main()
