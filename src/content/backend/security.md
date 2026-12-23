## Модель угроз и права
Authentication отвечает, кто клиент, authorization — какие операции и объекты разрешены. На каждом endpoint проверяйте идентичность, scope/role и принадлежность объекта (BOLA/IDOR). Учитывайте anonymous, чужой tenant, массовое изменение полей, исчерпание ресурсов, SSRF, injection и ошибки конфигурации. Default deny, least privilege, проверка на сервере.

```python
def can_read(user: dict, order: dict) -> bool:
    return user["tenant_id"] == order["tenant_id"] and (
        user["id"] == order["owner_id"] or "orders:read:any" in user["scopes"]
    )
```

## Хранение паролей и сессии
Пароли хранят как адаптивный хеш с солью (Argon2id или рекомендованный совместимый алгоритм), проверяют библиотекой, мигрируют cost при входе. Не используйте SHA256 как password hashing и не возвращайте password_hash в DTO. Вход ограничивают rate limit, ответ не раскрывает существование пользователя. Session ID — случайный непрогнозируемый токен; на сервере состояние, TTL, revocation. Cookie HttpOnly, Secure, подходящий SameSite; rotation после login и privilege change.

```python-backend
from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()
encoded = password_hash.hash("учебный пароль")
print(password_hash.verify("учебный пароль", encoded))
```

## OAuth 2.0, OpenID Connect и PKCE
OAuth 2.0 — делегированная авторизация: authorization server выдаёт access token, resource server проверяет его и scopes. OIDC добавляет ID token и механизм аутентификации пользователя. Authorization Code + PKCE: клиент создаёт verifier, передаёт S256 challenge, callback возвращает code, обмен code требует verifier. Точный redirect URI, state для привязки транзакции (или соответствующий механизм защиты), nonce для OIDC, проверка issuer. ID token не используется как универсальный access token.

Client Credentials применяется для доверенного machine-to-machine клиента с собственным identity; refresh token защищают, применяют rotation или sender constraints. Resource Owner Password Credentials и implicit grant не подходят для нового решения, RFC 9700 описывает актуальные правила. FastAPI OAuth2PasswordBearer извлекает Bearer и описывает flow в OpenAPI, сам по себе токены не проверяет.

## JWT, claims и верификация
JWS подписывает данные; header.payload.signature закодированы base64url, payload доступен читающему. Валидируйте подпись с заранее заданным допустимым algorithm, issuer, audience, exp, обязательные claims, соответствующий тип токена. Используйте доверенный JWKS с rotation, не загружайте произвольный URL из заголовков токена. nbf и небольшой leeway согласуют часы, sub идентифицирует субъект только с issuer. Access token короткоживущий; для revocation при необходимости применяйте session version, introspection или denylist.

```python-backend
import jwt
from datetime import datetime, timedelta, timezone

secret = "demo-" + "x" * 48
now = datetime.now(timezone.utc)
token = jwt.encode(
    {
        "sub": "u1",
        "iss": "test-issuer",
        "aud": "orders",
        "exp": now + timedelta(minutes=5),
    },
    secret,
    algorithm="HS256",
)
claims = jwt.decode(
    token,
    secret,
    algorithms=["HS256"],
    issuer="test-issuer",
    audience="orders",
    options={"require": ["exp", "sub", "iss", "aud"]},
)
print(claims["sub"])
```

В примере секрет учебный; в сервисе он берётся из защищённой конфигурации. Для независимых сервисов предпочтительна проверка публичным ключом доверенного issuer.

## Авторизация FastAPI и ошибки
При отсутствии/невалидности credentials возвращайте 401 и WWW-Authenticate: Bearer, при недостаточных правах — 403 (или 404 для скрытия ресурса по контракту). Scope — разрешение на операцию, роль — набор разрешений/политика. В SQL фильтр tenant должен сопровождать выборку объекта и запись. Проверка только параметра user_id клиента не подтверждает права.

## CSRF, XSS, CORS и данные
CSRF актуален для автоматически отправляемых cookies; применяют CSRF token, SameSite и проверку origin where suitable. XSS защищают контекстным escaping и CSP, не вкладывают необработанные пользовательские строки в HTML. CORS управляет доступом JS из другого origin, но не права API. SQL/command injection предотвращают bind parameters и отказ от shell interpolation; API возвращает минимальный набор полей. Secrets не включаются в логи, URL и traces.

## Безопасность эксплуатационного контура
Тесты должны попробовать forgery, invalid signature, wrong audience/issuer, exp в прошлом, чужой tenant, отсутствие scope, повтор webhook. Устанавливайте лимиты тела, запросов и outbound соединений, проверяйте зависимость и ротацию ключей. Для систем с внешним провайдером применяйте его SDK и актуальные discovery endpoints, не реализуйте OAuth server самостоятельно ради одного API. Revocation/rotation проектируйте до выката.
