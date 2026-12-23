# Публикация DevPath на GitHub Pages

Приложение собирается как статический сайт. Маршруты используют hash-навигацию, ресурсы имеют относительные адреса. Предполагаемый адрес проекта при создании репозитория `Bogdanzhf/DevPath` — `https://bogdanzhf.github.io/DevPath/`.

## Проверка готовности

```bash
npm ci
npm test
npm run build
npm run test:pages
```

Последняя команда поднимает временный статический сервер в подпапке `/DevPath/` и проверяет доступность HTML, JavaScript, стилей, шрифтов, Python Web Worker и SQLite-исполнителя. После проверки сервер закрывается.

## Первое подключение

1. Создать репозиторий `DevPath` в аккаунте `Bogdanzhf` с доступным для Pages тарифом и видимостью.
2. Подключить его как `origin` к существующему локальному репозиторию и отправить ветку `main`.
3. В Settings → Pages → Build and deployment → Source выбрать GitHub Actions.
4. Запустить workflow «Проверка и публикация DevPath» в Actions, если первая отправка произошла до включения Pages.
5. Открыть URL из результата задачи `deploy`, проверить уроки, практику Python и SQL, справочник и сохранение прогресса.

Workflow запускает автоматические тесты и проверку статических ресурсов на pull request и публикует сборку из `main` при успешных проверках.

## Перенос прогресса

Прогресс находится в localStorage соответствующего origin. Перед переходом с localhost на опубликованный сайт открой «Мой прогресс» и экспортируй JSON. На опубликованном сайте используй импорт того же файла. После этого результаты обучения сохраняются автоматически в новом origin.

Для первого исполнения Python в браузере требуется доступ к CDN Pyodide. Практика, зависящая от потоков, процессов и серверной среды, использует локальный Python и импорт JSON-отчётов.

Документация GitHub — [источник публикации](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) и [пользовательские workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
