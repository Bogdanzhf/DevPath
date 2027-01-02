# DevPath 1.0

Русскоязычная платформа персонального обучения Python, Backend, Data Science и ML. Автор — [Bogdanzhf](https://github.com/Bogdanzhf). Доступны учебная карта, приоритетный маршрут Avito DS Bootcamp, уроки, практика Python и SQL, пробное интервью, справочник и локальное сохранение прогресса.

Согласованные цели и дальнейший охват зафиксированы в [плане продукта](docs/product-plan.md). В программе 12 глав — [Python Core](docs/python-core.md), [Advanced Python](docs/advanced-python.md), [Алгоритмы и структуры данных](docs/algorithms.md), [Backend-разработка](docs/backend.md), [SQL](docs/sql.md), [Математика](docs/math.md), [Статистика и аналитика](src/content/stats/), [Data Science](src/content/data/), [Machine Learning](src/content/ml/), [Deep Learning и NLP](src/content/dl/), [Визуализация](src/content/practice/plots.md) и [Инструменты](src/content/practice/git.md).

## Запуск

Требуется Node.js 24+.

```bash
npm ci
npm run dev
```

Откройте адрес Vite, обычно http://localhost:5173. Для проверки и статической сборки:

```bash
npm test
npm run build
npm run test:pages
npm run preview
```

Проверка эталонных решений всех упражнений: `npm run test:exercises`. Для базовых задач требуется локальный CPython 3.14+ с NumPy, pandas, SciPy, statsmodels, Polars, PyArrow и scikit-learn 1.8.0, путь можно задать переменной `DEVPATH_TEST_PYTHON`. Для практики Backend установи окружение из `labs/backend` командой `poetry install`. Проверка использует его `.venv` при наличии или интерпретатор из `DEVPATH_BACKEND_PYTHON`.

Для проверки визуализации установи окружение командой `poetry -C labs/visual install`. Если оно создаётся вне проекта, передай путь к Python через `DEVPATH_VISUAL_PYTHON`. Локальный дашборд запускается из корня репозитория командой `poetry -C labs/visual run streamlit run dashboard.py`.

Для полной проверки установи также [среду нейросетей](labs/dl/) командой `poetry -C labs/dl install`. Если Poetry хранит окружение вне проекта, передай путь к его Python через `DEVPATH_DL_PYTHON`. Его можно узнать командой `poetry -C labs/dl env info --executable`. При стандартной установке внутри проекта проверка сама найдёт `labs/dl/.venv`. Команда `npm run test:exercises` проверяет и исполняемые примеры из уроков и справочников ML и DL.

Прогресс сохраняется в localStorage текущего браузера. Для подробных уроков учитываются прочитанные разделы, для справочника — явно отмеченные изученные карточки. Раздел «Мой прогресс» поддерживает экспорт/импорт JSON, включая сохранения первой версии. Python запускается в Web Worker через закреплённый Pyodide 314.0.8. Ядро, NumPy, pandas, SciPy, statsmodels, Polars, PyArrow, scikit-learn, Matplotlib и их зависимости автоматически подготавливаются перед локальным запуском и сборкой сайта. Дополнительные пакеты доступны через CDN. SQL-задачи выполняются на отдельной учебной SQLite. Задания с потоками, процессами, FastAPI, SQLAlchemy и gRPC выполняются в локальном CPython: DevPath формирует Python-файл с проверками и импортирует JSON-отчёт после запуска. Для Backend и лабораторных на PyTorch и Keras интерфейс выдаёт отдельные наборы файлов Poetry.

## GitHub Pages

Workflow `.github/workflows/pages.yml` проверяет тесты, собирает проект, проверяет доступность статических ресурсов под `/DevPath/` и публикует `dist` при push в `main`. PR в `main` проходит проверки сборки. Порядок первого подключения репозитория и переноса накопленного прогресса описан в [инструкции публикации](docs/github-pages.md).

## Контент

- `src/curriculum.ts` — направления, зависимости, маршрут Bootcamp, уроки и вопросы.
- `src/tasks.ts` — авторские задания, тесты и эталонные решения.
- `src/reference.ts` — начальные карточки публичного API и ссылки на документацию.
- `src/content/python-core/` — подробные разделы, банк вопросов и практика первой главы, импортированные конспекты Notes и версионированный индекс API.
- `src/content/advanced-python/` — разделы, задачи и лабораторные Advanced Python.
- `src/content/algorithms/` — теория, вопросы, задачи на лайвкодинг, разборы сложности и алгоритмические лабораторные работы.
- `src/content/backend/` — учебные материалы, интеграционные задания и лабораторные, индекс и карточки API Backend.
- `src/content/sql/` — учебные материалы SQL, реляционные наборы данных, задания, лабораторные и справочник команд.
- `src/content/math/` — математический фундамент для ML и аналитики, формулы, расчётные упражнения, Python и лабораторные работы.
- `src/content/stats/` — статистика, проверка гипотез и A/B-тестирование.
- `src/content/data/` — аналитика, обработка таблиц и построение признаков.
- `src/content/ml/` — классическое ML, проверка моделей, ранжирование, лабораторные работы и справочник scikit-learn.
- `src/content/dl/` — нейросети, обработка текста, языковые модели, поиск и компьютерное зрение. Тренажёры позволяют менять маску внимания и параметры генерации.
- `src/math-answer.ts` — обработка математических ответов с дробями, степенями, векторами и матрицами.
- `public/sql-runner.py` — общий исполнитель SQLite для браузера и автоматических проверок CPython.
- `labs/backend/` — воспроизводимая локальная среда Poetry для Backend.
- `src/local-execution.ts` — формирование задания для локального CPython и проверка соответствия отчёта текущему заданию и решению.
- `tools/` — воспроизводимый импорт конспектов, генерация индексов API из зафиксированных Python-окружений и локализация описаний.
- `src/progress.ts` — версия формата сохранения и проверка импорта.

[Открыть DevPath](https://bogdanzhf.github.io/DevPath/) · [Маршрут подготовки](https://bogdanzhf.github.io/DevPath/#roadmaps/bootcamp) · [Дашборд](https://bogdanzhf.github.io/DevPath/#lesson/dashboards)
