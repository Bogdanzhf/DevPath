## ASGI сервер, процессы и event loop
Uvicorn запускает ASGI app. --reload предназначен для разработки, --workers для отдельных процессов (эти параметры не совмещают). Worker имеет собственные event loop, lifespan и память; pool на 20 соединений при четырёх worker может открыть до 80 соединений. Reverse proxy завершает TLS, маршрутизирует и ограничивает запросы. Процессный менеджер отвечает за restart и сигналы. Определите число worker измерением throughput/latency/RSS и лимитами downstream.

```bash
poetry run uvicorn main:app --host 127.0.0.1 --port 8000 --workers 2
```

## Конфигурация, секреты и окружение
Конфигурация через environment variables/Settings, проверка обязательных полей на startup; secrets доставляются менеджером секретов. Не коммитьте .env, не храните production secrets в image/logs. Lockfile фиксирует версии; воспроизводите build и тесты. Разделяйте runtime user и migration privileges, задавайте ограничения памяти/CPU. Контейнеры и оркестрация будут углублены в отдельном модуле.

## Liveness, readiness и graceful shutdown
Liveness показывает жив ли процесс, readiness — способен ли принимать работу, startup probe учитывает длительную инициализацию. Проверка внешней зависимости в liveness может вызвать каскадные restart; readiness проверяет только критические зависимости с коротким timeout. При shutdown перестаньте принимать новые запросы (drain), завершите inflight в пределах deadline, закройте pool/worker, flush telemetry. Долгие задачи должны быть recoverable.

```python-backend
from fastapi import FastAPI, HTTPException

app = FastAPI()
app.state.ready = False


@app.get("/live")
def live():
    return {"ok": True}


@app.get("/ready")
def ready():
    if not app.state.ready:
        raise HTTPException(503, "not ready")
    return {"ok": True}
```

## Capacity, нагрузка и время ответа
Закон Литтла L=λW для устойчивой системы: при 100 rps и W=0.2 s среднее inflight=20. Долгий queue wait растит tail latency; limit concurrency, backpressure и admission control ограничивают перегрузку. Нагрузочные тесты различают closed-loop (фиксированные users) и open-loop (arrival rate), измеряют percentiles, errors, throughput и saturation. Warm-up, реалистичный mix и распределение payload важны.

## Deployment, миграции и rollback
Rolling, blue/green, canary имеют разные требования к совместимости. Новая и старая версии могут обслуживать одновременно: миграции expand-contract и backward-compatible event schema обязательны. Feature flag отделяет release от enable. Health gates, error budget и metrics определяют продвижение canary. Rollback приложения может быть невозможен после breaking migration, поэтому миграции планируют отдельно.

## Рабочий checklist сервиса
До запуска: lock, validation, tests, OpenAPI, secrets, TLS, trusted proxy, request limits, DB pool sizing, timeout budget, retry restrictions. Во время работы: readiness, logs/traces, RED, alert rule, worker restart. При сбое: correlation, profile, dependency health, rollback/runbook. После: postmortem с хронологией и измеримыми action items. Для локального проекта выполните smoke через TestClient, затем реальный Uvicorn GET /live и /ready, проверьте shutdown и документацию.
