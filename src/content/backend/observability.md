## Сигналы: logs, metrics, traces
Логи — дискретные события, metrics — агрегаты временных рядов, traces — причинная цепочка операций со spans и propagation. OpenTelemetry стандартизирует instrumentation и экспорт в collector/backend. Входящий traceparent содержит trace ID и parent span ID; создайте новый span и передайте контекст outbound. Request ID полезен для поиска логов, trace ID объединяет сервисы.

## Structured logging и контекст
Используйте logging, формируйте стабильные поля timestamp, level, logger, event, request_id, trace_id, method, route template, status, duration_ms. Не логируйте access/refresh tokens, password, cookies, весь body; избегайте PII. Текст сообщения не должен быть единственным источником полей. logging.exception в except записывает traceback, не дублируйте его на каждом слое.

```python
import logging
import json


class JsonFormatter(logging.Formatter):
    def format(self, record):
        return json.dumps(
            {
                "level": record.levelname,
                "event": record.getMessage(),
                "request_id": getattr(record, "request_id", "-"),
            },
            ensure_ascii=False,
        )


handler = logging.StreamHandler()
handler.setFormatter(JsonFormatter())
logger = logging.getLogger("orders")
logger.addHandler(handler)
logger.setLevel(logging.INFO)
logger.propagate = False
logger.info("order_created", extra={"request_id": "r1"})
```

## RED, USE и кардинальность
RED: rate (requests/s), errors, duration p50/p95/p99. USE: utilization, saturation, errors для ресурсов вроде CPU или pool. Counter накапливается, Gauge показывает текущую величину, Histogram распределяет измерения по bucket/aggregation. Не используйте user_id, order_id и полный URL как labels: кардинальность разрушает хранение временных рядов. Измеряйте route template и bounded status class. Процентили нельзя безоговорочно усреднять; агрегируйте распределения.

## SLI, SLO и error budget
SLI — измеримая доля хороших событий (например successful eligible requests / all eligible requests). SLO — целевое значение за интервал, SLA — договор. Error budget = 1-SLO, burn rate = observed bad fraction / budget fraction. Определите eligibility и исключения до расчётов. Для 99.9% SLO и 1% ошибок burn rate 10, то есть бюджет расходуется в десять раз быстрее допустимого темпа.

```python
def burn_rate(bad, total, target):
    return (bad / total) / (1 - target) if total else None


print(round(burn_rate(10, 1000, 0.999), 2))
```

## Алерты, incident и tracing
Алерт по симптомам (ошибки, latency, SLO) и при необходимости по saturation; связывайте с runbook. Во время incident ограничьте impact, проверьте недавние deploy, зависимости, trace на медленный запрос, pool saturation, GC и DB query plan. Trace sampling снижает стоимость, но может потерять редкие ошибки; tail sampling учитывает итог. Защищайте telemetry sinks доступом и retention.

## Применение в production
Добавьте health endpoints, request logging middleware с perf_counter, correlation IDs, span для HTTP/DB, метрики count/duration/error и контроль размера логов. Логи пишутся в stdout/stderr и собираются инфраструктурой. Проверьте алерты на контролируемых 5xx и latency, обработку отсутствия трафика, корректную классификацию client errors и очистку contextvars после исключения.
