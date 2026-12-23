"""Inventory of public Backend namespaces from the locked lab environment."""

import argparse
import importlib
import importlib.metadata
import inspect
import json
from pathlib import Path

from generate_python_api import documentation, kind, localize, signature


MODULES = {
    'fastapi': ('FastAPI', 'fastapi', 'https://fastapi.tiangolo.com/reference/'),
    'fastapi.responses': ('FastAPI', 'backend-streaming', 'https://fastapi.tiangolo.com/reference/responses/'),
    'fastapi.security': ('FastAPI', 'security', 'https://fastapi.tiangolo.com/reference/security/'),
    'fastapi.middleware.cors': ('FastAPI', 'backend-middleware', 'https://www.starlette.io/middleware/'),
    'fastapi.testclient': ('FastAPI', 'testing', 'https://fastapi.tiangolo.com/reference/testclient/'),
    'starlette.requests': ('Starlette', 'fastapi', 'https://www.starlette.io/requests/'),
    'starlette.websockets': ('Starlette', 'backend-streaming', 'https://www.starlette.io/websockets/'),
    'starlette.background': ('Starlette', 'backend-messaging', 'https://www.starlette.io/background/'),
    'pydantic': ('Pydantic', 'pydantic', 'https://docs.pydantic.dev/latest/api/'),
    'pydantic_settings': ('pydantic-settings', 'pydantic', 'https://docs.pydantic.dev/latest/concepts/pydantic_settings/'),
    'httpx': ('HTTPX', 'http-clients', 'https://www.python-httpx.org/api/'),
    'requests': ('Requests', 'http-clients', 'https://requests.readthedocs.io/en/latest/api/'),
    'aiohttp': ('aiohttp', 'http-clients', 'https://docs.aiohttp.org/en/stable/client_reference.html'),
    'grpc': ('gRPC', 'rpc', 'https://grpc.github.io/grpc/python/grpc.html'),
    'grpc.aio': ('gRPC', 'rpc', 'https://grpc.github.io/grpc/python/grpc_asyncio.html'),
    'google.protobuf.message': ('Protobuf', 'rpc', 'https://googleapis.dev/python/protobuf/latest/google/protobuf/message.html'),
    'sqlalchemy': ('SQLAlchemy', 'backend-storage', 'https://docs.sqlalchemy.org/en/20/core/'),
    'sqlalchemy.orm': ('SQLAlchemy', 'backend-storage', 'https://docs.sqlalchemy.org/en/20/orm/'),
    'sqlalchemy.ext.asyncio': ('SQLAlchemy', 'backend-storage', 'https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html'),
    'jwt': ('PyJWT', 'security', 'https://pyjwt.readthedocs.io/en/stable/api.html'),
    'pwdlib': ('pwdlib', 'security', 'https://frankie567.github.io/pwdlib/'),
    'pytest': ('pytest', 'testing', 'https://docs.pytest.org/en/stable/reference/reference.html'),
    'uvicorn': ('Uvicorn', 'backend-production', 'https://www.uvicorn.org/'),
}


def generate():
    index = {}
    for module_name, (library, topic, url) in MODULES.items():
        module = importlib.import_module(module_name)
        version = importlib.metadata.version('grpcio' if library == 'gRPC' else library)
        exports = getattr(module, '__all__', None) or dir(module)

        def add(name, obj, entry_kind, category):
            try:
                # Primitive constants and attribute values expose their type's docstring,
                # which describes bool/str/None rather than the member itself.
                text = documentation(obj) if entry_kind in ('Класс', 'Функция', 'Метод') or inspect.isdatadescriptor(obj) else ''
                declaration = signature(obj, name)
            except Exception:
                text, declaration = '', ''
            index[name] = dict(name=name, library=library, topic=topic, url=url,
                               description=text, signature=declaration, kind=entry_kind,
                               category=category, version=version)

        for short_name in sorted(set(exports)):
            if short_name.startswith('_'):
                continue
            try:
                obj = getattr(module, short_name)
            except (AttributeError, ImportError):
                continue
            if inspect.ismodule(obj):
                continue
            owner = getattr(obj, '__module__', '') or ''
            if not (inspect.isclass(obj) or callable(obj) or short_name.isupper()):
                continue
            if not getattr(module, '__all__', None) and not owner.startswith(module_name.split('.')[0]) and not short_name.isupper():
                continue
            name = f'{module_name}.{short_name}'
            add(name, obj, kind(obj), module_name)
            if inspect.isclass(obj):
                for member in dir(obj):
                    if member.startswith('_'):
                        continue
                    try:
                        child = inspect.getattr_static(obj, member)
                        if isinstance(child, (classmethod, staticmethod)):
                            child = getattr(obj, member)
                    except (AttributeError, ImportError):
                        continue
                    add(f'{name}.{member}', child, 'Метод' if callable(child) else 'Атрибут', name)
    return sorted(index.values(), key=lambda entry: (entry['library'], entry['name']))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--raw', action='store_true')
    parser.add_argument('--output', type=Path, default=Path('src/content/backend/api.json'))
    args = parser.parse_args()
    entries = generate()
    if not args.raw:
        localize(entries)
    args.output.write_text(json.dumps(entries, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(f'{len(entries)} Backend API members')


if __name__ == '__main__':
    main()
