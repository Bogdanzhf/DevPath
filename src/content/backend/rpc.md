## REST, RPC и различия контрактов

RPC описывает удалённые операции с типизированными запросами/ответами. gRPC обычно работает поверх HTTP/2, передаёт protobuf messages, предоставляет unary, client-streaming, server-streaming и bidirectional-streaming вызовы. REST удобен для ресурсного публичного API и HTTP cache semantics; gRPC часто применяют между сервисами, где важны строгие schema, code generation и потоковая связь. Browser-клиенты используют gRPC-Web или gateway с учётом возможностей прокси. GraphQL — другой подход: клиент выбирает поля по schema, сервер выполняет запрос и разрешает resolvers. Он требует авторизации каждого поля/объекта, ограничения сложности и защиты от N+1.

## Protocol Buffers, schema и совместимость

Файл .proto описывает поля по числовым тегам, типам (int64, string, bytes, message, enum, repeated, map, oneof) и сервисам. Порядок полей wire format не фиксирован. Не переиспользуйте номер удалённого поля: помечайте reserved number/name. Proto3 scalar default (поле отсутствует) и явно установленный 0 различаются только при поддержке presence, например optional. Согласуйте schema evolution и генераторы клиента/сервера.

```proto
syntax = "proto3";
package orders.v1;

message GetOrderRequest { int64 id = 1; }
message Order { int64 id = 1; string state = 2; reserved 3; }

service Orders { rpc GetOrder(GetOrderRequest) returns (Order); }
```

Для генерации Python из orders.proto выполните в учебном Poetry-окружении `poetry run python -m grpc_tools.protoc -I . --python_out=. --grpc_python_out=. orders.proto`. Получатся orders_pb2.py (messages) и orders_pb2_grpc.py (stub и registration API). Генерированные файлы обновляют вместе с schema.

## Сервер, channel и stub

Sync grpc.server(ThreadPoolExecutor(...)) обслуживает обработчики в ограниченном пуле; grpc.aio.server и grpc.aio.secure_channel предназначены для asyncio. Channel переиспользуется и закрывается на shutdown. Stub вызывает метод сервиса; production channel использует TLS (secure_channel) и доверенные credentials. Учебный insecure канал допустим только для локального loopback. Для RPC контекст содержит metadata, deadline, cancellation, peer.

```python-backend
import grpc
from google.protobuf.wrappers_pb2 import StringValue

message = StringValue(value="order-1")
serialized = message.SerializeToString()
print(StringValue.FromString(serialized).value)
print(grpc.StatusCode.NOT_FOUND.name)
```

## Статусы, deadlines и cancellation

StatusCode.OK, INVALID_ARGUMENT, NOT_FOUND, ALREADY_EXISTS, PERMISSION_DENIED, UNAUTHENTICATED, UNAVAILABLE, DEADLINE_EXCEEDED, INTERNAL передают тип ошибки. В Python клиент получает RpcError с code() и details(), сервер может выполнить context.abort(StatusCode, безопасное сообщение). HTTP-прокси не должен автоматически интерпретировать все gRPC ответы как успех по HTTP status. Задайте timeout каждого RPC; распространите оставшийся бюджет downstream, учитывая затраты. Отмена не гарантирует отмену бизнес-эффекта, если транзакция уже завершилась.

## Потоковые RPC и управление ресурсами

Server streaming: один запрос → несколько событий; client streaming: поток запросов → один ответ; bidirectional: оба направления независимо. Flow control на транспортном уровне не ограничивает всю очередь приложения: bounded buffer и backpressure на прикладном уровне остаются необходимыми. Ограничивайте размеры messages, health, max concurrent calls, retry политики, деплой с grace. Metadata не должны содержать секреты вне защищённой схемы аутентификации. Side effects применяйте идемпотентно при retry.

## Контрактное тестирование gRPC

Согласуйте proto между командами, проверьте round-trip сериализацию, backward-compatible поля, статус ошибки и deadlines. Создавайте сервер с временным loopback port 0 для тестов, закрывайте channel и server в finally. Проверяйте версионирование: добавление поля с новым тегом обычно совместимо по wire format, но может нарушить бизнес-предположения. Для REST gateway отдельно тестируйте соответствие HTTP status и gRPC status, schema и auth propagation.
