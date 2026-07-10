# SaaleAI API v1

Внешний API предназначен для server-to-server подключения другого сайта к SaaleAI Marketing Suite.

## Авторизация

Задайте на сервере:

```env
SAALEAI_API_KEY="long-random-secret"
```

Передавайте ключ в каждом защищенном запросе:

```http
Authorization: Bearer long-random-secret
```

Также поддерживается header:

```http
X-SaaleAI-API-Key: long-random-secret
```

Не вызывайте защищенные endpoints напрямую из браузера клиента: ключ должен оставаться на сервере другого сайта.

## Health

```http
GET /api/v1/health
```

Публичный endpoint для проверки доступности деплоя.

## Projects

### List projects

```http
GET /api/v1/projects?limit=20
Authorization: Bearer <SAALEAI_API_KEY>
```

### Create project

```http
POST /api/v1/projects
Authorization: Bearer <SAALEAI_API_KEY>
Content-Type: application/json

{
  "name": "StudentWay",
  "website": "https://studentway.org.ua",
  "industry": "education",
  "city": "Dnipro",
  "country": "UA",
  "phone": "+380...",
  "email": "mail@example.com",
  "services": "university admission, study abroad",
  "advantages": "25 years of experience",
  "budget": "777",
  "language": "ru",
  "marketLanguage": "ru"
}
```

Required fields: `name`, `city`, `services`.

Defaults:

- `country`: `DE`
- `language`: `ru`
- `marketLanguage`: `de`

Supported countries: `DE`, `UA`, `PL`, `CZ`. Country aliases such as `Germany`, `Украина`, `Poland`, `Tschechien` are normalized.

### Get project

```http
GET /api/v1/projects/{projectId}
Authorization: Bearer <SAALEAI_API_KEY>
```

The response includes project data, `strategyScore`, workflow flags, latest reports, campaigns, findings, crawl pages, competitors and counters.

## Workflow

### Scan Website

```http
POST /api/v1/projects/{projectId}/scan
Authorization: Bearer <SAALEAI_API_KEY>
```

The scan is chunked for Vercel/serverless limits.

- HTTP `202`: still running, repeat the same request.
- HTTP `201`: done.

### Analyze Website

```http
POST /api/v1/projects/{projectId}/analyze
Authorization: Bearer <SAALEAI_API_KEY>
```

Requires scan first when the project has a website.

### Add Competitor

```http
POST /api/v1/projects/{projectId}/competitors
Authorization: Bearer <SAALEAI_API_KEY>
Content-Type: application/json

{
  "name": "Competitor name",
  "website": "https://example.com",
  "city": "Berlin",
  "notes": "Optional notes"
}
```

### Analyze Competitors

```http
POST /api/v1/projects/{projectId}/competitors/analyze
Authorization: Bearer <SAALEAI_API_KEY>
Content-Type: application/json

{ "restart": true }
```

This is also chunked:

- HTTP `202`: still running, repeat with `{ "restart": false }` or an empty body.
- HTTP `201`: done.

### Generate Intelligence

```http
POST /api/v1/projects/{projectId}/intelligence
Authorization: Bearer <SAALEAI_API_KEY>
```

Requires scan and analyze first for projects with a website.

### PageSpeed

```http
POST /api/v1/projects/{projectId}/pagespeed
Authorization: Bearer <SAALEAI_API_KEY>
```

May return HTTP `422` with `PAGESPEED_UNAVAILABLE` if Google Lighthouse cannot load the target site.

## AI generation

### Generate report

```http
POST /api/v1/projects/{projectId}/reports
Authorization: Bearer <SAALEAI_API_KEY>
```

Uses the same AI credit settings as the UI.

### List reports

```http
GET /api/v1/projects/{projectId}/reports
Authorization: Bearer <SAALEAI_API_KEY>
```

### Generate Google Ads campaign

```http
POST /api/v1/projects/{projectId}/google-ads
Authorization: Bearer <SAALEAI_API_KEY>
```

Returns a campaign with ad groups, keywords and responsive search ads.

## Typical integration flow

1. `POST /api/v1/projects`
2. `POST /api/v1/projects/{id}/scan` until HTTP `201`
3. `POST /api/v1/projects/{id}/analyze`
4. Optional: add competitors and run competitor analysis.
5. `POST /api/v1/projects/{id}/pagespeed`
6. `POST /api/v1/projects/{id}/intelligence`
7. `POST /api/v1/projects/{id}/reports`
8. Optional: `POST /api/v1/projects/{id}/google-ads`
