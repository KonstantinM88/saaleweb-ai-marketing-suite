# SaaleAI Marketing Suite

MVP веб-приложения для генерации маркетинговых стратегий, SEO-аудитов, структур Google Ads, ключевых слов, RSA-объявлений и CSV-файлов для Google Ads Editor. Основа будущего SaaS-продукта веб-студии SaaleWeb.

## Стек

- Next.js 16.2.7 (App Router, Turbopack, Server Components + Server Actions)
- React 19.2.5
- TypeScript (strict)
- Prisma 7.8.0 + PostgreSQL (driver adapter `@prisma/adapter-pg`)
- next-intl 4.12.0 (ru / de / en, локаль по умолчанию — ru)
- zod 4.3.6
- Tailwind CSS 4 + PostCSS 8.5.10
- ESLint 9 (flat config)

## Быстрый старт

```bash
# 1. Установить зависимости
npm install

# 2. Настроить окружение
cp .env.example .env
# указать в .env свой DATABASE_URL

# 3. Создать базу и применить схему
npm run prisma:migrate    # prisma migrate dev
npm run prisma:generate   # prisma generate (выполняется и после migrate)

# 4. Запустить dev-сервер
npm run dev
```

Приложение доступно на `http://localhost:3000` (редирект на `/ru`).

## Что уже работает

- Создание проекта через форму (Server Action + Zod-валидация).
- Дашборд со счётчиками проектов, отчётов и кампаний.
- Страница проекта: данные компании, генерация отчёта, генерация Google Ads, списки отчётов и кампаний.
- `POST /api/ai/generate-report` — собирает промпт из данных проекта, вызывает AI-провайдер, сохраняет `Report`.
- `POST /api/ai/generate-google-ads` — генерирует структуру кампании и сохраняет `AdsCampaign → AdGroup → Keyword/Ad`.
- `GET /api/export/google-ads-csv?campaignId=...` — отдаёт `campaign.csv` (UTF-8 + BOM, экранирование по RFC 4180) для импорта в Google Ads Editor.
- `API v1` для server-to-server интеграции другого сайта: создание проектов, запуск scan/analyze/intelligence/PageSpeed, генерация отчётов и Google Ads. Документация: [`docs/api-v1.md`](docs/api-v1.md).
- Полная локализация интерфейса: ru / de / en.

## Внешний API

Все защищённые endpoints `/api/v1/*` требуют server-side ключ:

```env
SAALEAI_API_KEY="long-random-secret"
```

Запросы отправляются с header:

```http
Authorization: Bearer long-random-secret
```

Health endpoint `GET /api/v1/health` публичный. Полный контракт и примеры запросов находятся в [`docs/api-v1.md`](docs/api-v1.md).

## AI-провайдер

Сейчас `lib/ai/provider.ts` — заглушка:

```ts
export async function generateAIText(prompt: string) {
  return `AI generation placeholder for prompt: ${prompt.slice(0, 500)}...`;
}
```

Подключение OpenAI API потребует изменений только в этом файле (ключ уже предусмотрен в `.env.example` как `OPENAI_API_KEY`).

Генератор Google Ads (`lib/ai/generate-google-ads.ts`) пытается распарсить JSON-ответ AI и валидирует его через Zod (`adsCampaignSchema`). Пока провайдер — заглушка, используется детерминированный fallback: структура строится из услуг проекта (услуги → группы объявлений, город → гео в ключах и заголовках, 3 RSA-объявления на группу с соблюдением лимитов 30/90 символов). Благодаря этому весь конвейер «генерация → БД → превью → CSV» работает уже сейчас, а после подключения OpenAI ничего переписывать не придётся.

## Особенности Prisma 7

Prisma 7 изменила конфигурацию по сравнению с v5/v6 — в проекте это уже учтено:

- `url` больше не указывается в `datasource` внутри `schema.prisma`;
- строка подключения для миграций задаётся в `prisma.config.ts` (загружает `.env` через `dotenv`);
- `PrismaClient` создаётся с driver adapter: `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })` — см. `lib/prisma.ts`.

## Структура проекта

```txt
app/
  [locale]/                 # ru | de | en
    layout.tsx              # Header + Sidebar + NextIntlClientProvider
    page.tsx                # лендинг
    dashboard/page.tsx      # счётчики + последние проекты
    projects/
      page.tsx              # список проектов
      new/page.tsx          # форма создания (Server Action)
      [id]/
        page.tsx            # проект: данные, генерация, отчёты, кампании
        reports/page.tsx    # все отчёты проекта
  api/
    ai/generate-report/route.ts
    ai/generate-google-ads/route.ts
    export/google-ads-csv/route.ts
components/
  layout/   header, sidebar
  projects/ project-form, project-card, project-list, generate-buttons
  reports/  report-view
  ads/      ads-campaign-preview, csv-export-button
  ui/       button, input, textarea, card, label, select
lib/
  prisma.ts                 # singleton c PrismaPg adapter
  actions/projects.ts       # Server Action создания проекта
  ai/
    provider.ts             # заглушка AI (точка подключения OpenAI)
    generate-report.ts
    generate-google-ads.ts
    prompts/                # marketing-master-prompt, google-ads-prompt, csv-prompt
  csv/google-ads-editor.ts  # генератор CSV (RFC 4180)
  validations/              # zod-схемы project и ads
i18n/                       # routing, navigation, request (next-intl)
messages/                   # ru.json, de.json, en.json
prisma/schema.prisma
prisma.config.ts
```

## Scripts

```json
{
  "dev": "next dev --turbopack",
  "build": "next build",
  "start": "next start",
  "lint": "eslint .",
  "prisma:generate": "prisma generate",
  "prisma:migrate": "prisma migrate dev"
}
```

Примечание: в Next.js 16 команда `next lint` удалена, поэтому `lint` вызывает ESLint напрямую (flat config в `eslint.config.mjs`).

## Подготовка к авторизации

Схема и код не привязаны к пользователю: чтобы добавить auth (например, Auth.js/NextAuth или Lucia), достаточно добавить модель `User`, поле `userId` в `Project` и проверку сессии в Server Actions и API routes. UI-слой менять не потребуется.
