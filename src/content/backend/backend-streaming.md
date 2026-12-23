## StreamingResponse и управление ресурсами
Обычный response материализует тело; StreamingResponse принимает iterable/async iterable и отправляет chunks. Генератор может читать файл или внешний stream порциями; cleanup в finally, учитывайте cancellation и disconnect. После начала ответа ошибка не может превратиться в другой HTTP status. Если данные предварительно можно проверить, делайте это до отправки заголовков.

```python-backend
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()


def rows():
    yield b"id,value\n"
    yield b"1,100\n"
    yield b"2,200\n"


@app.get("/export")
def export():
    return StreamingResponse(
        rows(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="orders.csv"'},
    )
```

## Загрузка файлов и лимиты
File и UploadFile используют multipart form (python-multipart). UploadFile предоставляет file-like spooled временный ресурс, чтение асинхронно через методы библиотеки; не используйте await file.read() без лимита для больших файлов. Не доверяйте filename и Content-Type, ограничивайте размер, проверяйте magic/signature и формат, генерируйте серверное имя. Храните данные вне исполняемой директории. Частичная запись должна очищаться или иметь lifecycle.

## SSE и polling
Server-Sent Events — однонаправленный поток text/event-stream. Событие состоит из строк event, data, id и пустой строки; клиент EventSource reconnect может передавать Last-Event-ID. Для json используйте одну строку JSON или корректную сериализацию нескольких data lines. Heartbeat предотвращает idle timeout на части прокси; выключайте buffering по конфигурации инфраструктуры. Polling проще для редких обновлений, длительный SSE требует мониторинга соединений.

```python
import json


def sse(event_id, payload):
    if any(c in str(event_id) for c in "\r\n"):
        raise ValueError("invalid id")
    return f"id: {event_id}\ndata: {json.dumps(payload)}\n\n"


print(sse(1, {"state": "done"}))
```

## WebSocket и протокол сообщения
WebSocket поддерживает двунаправленное соединение после handshake; ASGI scope type websocket и события connect/receive/send/disconnect. Выполняйте проверку origin и полномочий, handshake в FastAPI через WebSocket.accept, ошибки через close codes. Ограничивайте размер сообщений, частоту и количество соединений. Согласуйте schema, msg id и acknowledgement. Не храните глобально список подключений для многопроцессного сервиса без broker.

```python-backend
from fastapi import FastAPI, WebSocket, WebSocketDisconnect

app = FastAPI()


@app.websocket("/ws")
async def chat(ws: WebSocket):
    await ws.accept()
    try:
        while True:
            text = await ws.receive_text()
            await ws.send_text(text[:100])
    except WebSocketDisconnect:
        pass
```

## Backpressure, отмена и масштабирование
Если producer быстрее клиента, bounded queue ограничивает память; политика drop/coalesce/block зависит от назначения данных. Для финансовых событий lossless требует durable buffer и acknowledgement, для UI-показателя допустима последняя величина. Загруженные ресурсы закрываются при disconnect. При многих workers pub/sub broker доставляет события в нужный worker. Нагрузочный тест измеряет активные соединения, очереди, очередность и время освобождения ресурсов.
