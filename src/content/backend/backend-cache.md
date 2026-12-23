## Cache-aside и уровни кэша
Кэш хранит вычислимую копию: браузер/proxy HTTP, локальный process cache, распределённый Redis. Cache-aside: на miss читаем source, заполняем key TTL; при изменении source инвалидируем или обновляем. TTL ограничивает срок stale данных, но не гарантирует мгновенную согласованность. Read-through/write-through предполагают механизм, который сам читает/записывает underlying store. Не кэшируйте авторизованный результат без tenant и permission context.

## Ключи, TTL и invalidation
Ключ namespaced и versioned, например orders:v2:tenant:42:id:7. Включите все параметры, влияющие на результат, не помещайте секреты и PII в key. TTL добавляет jitter для рассеивания expiry; отрицательное кэширование допускается с коротким TTL при договорённости. Версия или invalidation event предотвращают распространение старой schema. Для race cache fill после invalidation применяйте version check, transactional invalidation event или ограниченный consistency model.

```python
from hashlib import sha256
import json


def cache_key(tenant, filters):
    payload = json.dumps(filters, sort_keys=True, separators=(",", ":"))
    return f"orders:v2:{tenant}:{sha256(payload.encode()).hexdigest()}"


print(cache_key(42, {"state": "paid", "limit": 20}))
```

## Stampede, singleflight и Redis
Если тысячи requests одновременно получают miss, они создают stampede. Локальный keyed lock или singleflight объединяет загрузки в одном процессе. Distributed lock требует lease и проверки владельца при освобождении; простые SET NX PX и compare-and-delete имеют ограниченную гарантию при паузах и сетевых отказах. Для операций, где stale write недопустима, используйте fencing token или БД. Redis поддерживает GET, SET с EX/PX и NX/XX, DEL, INCR, EXPIRE; атомарность нескольких команд через Lua/transaction зависит от выбранного механизма.

## Rate limiting: окно и token bucket
Fixed window позволяет burst на границе, sliding window учитывает последние T секунд, token bucket пополняется со скоростью r, capacity B ограничивает burst. Ограничение должно учитывать identity/tenant/endpoint, trust proxy и часовой источник. При превышении возвращайте 429 и Retry-After когда можете оценить ожидание. Для распределённого лимита атомарно обновляйте счётчики (например Redis Lua) и продумайте fail-open/fail-closed.

```python
def refill(tokens, capacity, rate, elapsed):
    return min(capacity, tokens + max(0, elapsed) * rate)


print(refill(1, 5, 2, 1.5))
```

## Метрики и деградация
Hit ratio = hits/(hits+misses), но эффект зависит от стоимости miss. Следите за eviction, latency p95, Redis connection pool, stale responses и количеством source queries. Кэшируемые публичные каталоги могут работать со stale-while-revalidate, права доступа и баланс требуют точного контракта. Если Redis недоступен, ограничьте fallback, иначе Db перегружается. Тесты должны использовать управляемый clock, два tenant, expiration, concurrent load и backend errors.
