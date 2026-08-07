# AGENTS.md

Рабочие заметки для Codex и других агентов по проекту SaaleAI Marketing Suite.

## Правило для следующих проходов

- В начале любой работы по этому проекту сначала прочитать этот файл.
- После значимых изменений обновлять этот файл: что изменено, какие команды запускались, что прошло проверку, что осталось открытым.
- Не удалять и не переписывать историю ниже без явной просьбы пользователя. Новые заметки добавлять в конец раздела "Журнал".
- Рабочий корень приложения: `D:\projects\SaaleWeb-Ai-marketing-suite\saaleai`.
- Внешний корень распаковки: `D:\projects\SaaleWeb-Ai-marketing-suite`.
- VS Code и Vercel дальше настраивать от рабочего корня `saaleai`; внешний корень нужен только как git root/контейнер репозитория.

## Назначение проекта

`saaleai-marketing-suite` - MVP веб-приложения SaaleAI Marketing Suite для генерации маркетинговых стратегий, SEO/AI-отчетов, структуры Google Ads, ключевых слов, RSA-объявлений и CSV-файлов для Google Ads Editor.

## Стек

- Next.js `16.2.7` с App Router и Turbopack.
- React `19.2.5`.
- TypeScript strict.
- Prisma `7.8.0` + PostgreSQL.
- Prisma adapter: `@prisma/adapter-pg`.
- `next-intl` `4.12.0` для локалей `ru`, `de`, `en`; дефолтная локаль по README - `ru`.
- Zod `4.3.6`.
- `react-markdown` + `remark-gfm` для Markdown/GFM-рендера отчётов.
- `cheerio` для server-side HTML-парсинга в Intelligence Layer.
- Tailwind CSS 4 + PostCSS.
- ESLint 9 flat config.

## Команды

Если `npm` не виден в текущей PowerShell-сессии, использовать прямой путь:

```powershell
& 'C:\Program Files\nodejs\npm.cmd' install
```

После перезапуска терминала PowerShell 7 должен быть доступен как `pwsh`.

Основные команды проекта:

```powershell
npm install
npm run dev
npm run build
npm run lint
npm run prisma:generate
npm run prisma:migrate
```

Для старой сессии, где Node не в `PATH`:

```powershell
$env:Path = 'C:\Program Files\nodejs;' + $env:Path
& 'C:\Program Files\nodejs\npm.cmd' run build
```

## Окружение

`.env.example` содержит:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/saaleai"
OPENAI_API_KEY=""
OPENAI_MODEL="gpt-4.1-mini"
OPENAI_ADMIN_KEY=""
OPENAI_MONTHLY_BUDGET_USD=""
OPENAI_COST_PROJECT_IDS=""
OPENAI_COSTS_TIMEOUT_MS="4000"
AI_CREDITS_INITIAL_BALANCE="100"
AI_CREDITS_REPORT_COST="5"
AI_CREDITS_ADS_COST="20"
AI_CREDITS_ENFORCE_LIMIT="false"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
SCANNER_MAX_PAGES="6"
SCANNER_MAX_DEPTH="2"
SCANNER_CONCURRENCY="2"
SCANNER_REQUEST_DELAY_MS="100"
SCANNER_FETCH_TIMEOUT_MS="5000"
SCANNER_TIME_BUDGET_MS="8000"
SCANNER_COMPETITOR_MAX_PAGES="12"
SCANNER_COMPETITOR_MAX_DEPTH="2"
SCANNER_ENABLE_JS_RENDERING="false"
SCANNER_JS_TIMEOUT_MS="10000"
PAGESPEED_API_KEY=""
```

Для `prisma:migrate` нужен реальный PostgreSQL и реальный `DATABASE_URL` в `.env`.
Не запускать миграции с примерной строкой подключения как будто это production-ready настройка.

Для `prisma:generate` можно временно задать `DATABASE_URL` только в процессе команды:

```powershell
$env:DATABASE_URL = 'postgresql://user:password@localhost:5432/saaleai'
npm run prisma:generate
```

## Структура проекта

Служебные и сгенерированные директории:

- `.next/` - результат `next build`, сгенерировано локально.
- `node_modules/` - зависимости после `npm install`.

Исходная структура:

```txt
app/
  globals.css
  [locale]/
    layout.tsx
    page.tsx
    dashboard/
      page.tsx
    projects/
      page.tsx
      new/
        page.tsx
      [id]/
        page.tsx
        edit/
          page.tsx
        campaigns/
          [campaignId]/
            page.tsx
        intelligence/
          page.tsx
        reports/
          page.tsx
  api/
    ai/
      generate-report/
        route.ts
      generate-google-ads/
        route.ts
    competitors/
      route.ts
    export/
      google-ads-csv/
        route.ts
    intelligence/
      analyze-competitors/
        route.ts
      analyze-website/
        route.ts
      generate/
        route.ts
      pagespeed/
        route.ts
      scan-website/
        route.ts

components/
  ads/
    ad-preview-card.tsx
    ads-campaign-viewer.tsx
    ads-campaign-preview.tsx
    campaign-quality-badge.tsx
    csv-export-button.tsx
    keyword-table.tsx
  intelligence/
    add-competitor-form.tsx
    crawled-pages-table.tsx
    findings-table.tsx
    intelligence-actions.tsx
  layout/
    header.tsx
    sidebar.tsx
  projects/
    generate-buttons.tsx
    project-actions.tsx
    project-card.tsx
    project-form.tsx
    project-list.tsx
    project-tabs.tsx
  reports/
    report-card.tsx
    report-list.tsx
    report-quality-badge.tsx
    report-view.tsx
    report-viewer.tsx
  ui/
    button.tsx
    card.tsx
    input.tsx
    label.tsx
    select.tsx
    spinner.tsx
    textarea.tsx

i18n/
  navigation.ts
  request.ts
  routing.ts

lib/
  actions/
    projects.ts
  ai/
    context/
      intelligence-context.ts
      project-context.ts
    credits.ts
    generate-google-ads.ts
    generate-report.ts
    openai-costs.ts
    provider.ts
    prompts/
      csv-prompt.ts
      google-ads-prompt.ts
      marketing-master-prompt.ts
    validators/
      report-quality.ts
  csv/
    google-ads-editor.ts
  ads/
    campaign-quality.ts
    export-warnings.ts
    google-ads-limits.ts
  intelligence/
    analytics/
      index.ts
    business/
      index.ts
    competitors/
      analyzer.ts
      comparator.ts
      crawl-job.ts
      scanner.ts
      types.ts
    cro/
      index.ts
    seo/
      index.ts
    performance/
      pagespeed.ts
    website/
      analyzer.ts
      crawl-job.ts
      crawler.ts
      extractor.ts
      parser.ts
      renderer.ts
      scanner.ts
      snapshot-view.ts
      types.ts
    generate.ts
  validations/
    ai-google-ads.ts
    ads.ts
    project.ts
  prisma.ts

messages/
  de.json
  en.json
  ru.json

types/
  ads.ts
  project.ts
  report.ts

prisma/
  migrations/
    20260706220618_init/
      migration.sql
    20260706233851_add_ai_credits/
      migration.sql
    20260707020000_report_quality_and_market_language/
      migration.sql
    20260707040000_intelligence_layer/
      migration.sql
    20260707060000_site_crawler/
      migration.sql
    20260707180000_resumable_crawl_and_performance/
      migration.sql
    20260708090000_competitor_crawl_job/
      migration.sql
    migration_lock.toml
  schema.prisma

.env.example
.gitignore
eslint.config.mjs
proxy.ts
next-env.d.ts
next.config.ts
package-lock.json
package.json
postcss.config.mjs
prisma.config.ts
README.md
tsconfig.json
AGENTS.md
vercel.json
.vscode/
  extensions.json
  launch.json
  settings.json
  tasks.json
```

## Важные архитектурные заметки

- В проекте нет `.git` на момент первичной установки; `git status` из `saaleai` возвращал `fatal: not a git repository`.
- UI-тексты локализованы через `messages/*.json`; для новой видимой копии сначала искать существующие ключи и добавлять переводы в `ru`, `de`, `en`.
- Prisma 7 использует `prisma.config.ts` для `DATABASE_URL`; в `schema.prisma` datasource без `url`.
- `lib/prisma.ts` создает `PrismaClient` через `PrismaPg` adapter и читает `process.env.DATABASE_URL`.
- Страницы, которые ходят в БД, помечены `dynamic = "force-dynamic"`:
  - `app/[locale]/dashboard/page.tsx`
  - `app/[locale]/projects/page.tsx`
  - `app/[locale]/projects/[id]/page.tsx`
  - `app/[locale]/projects/[id]/intelligence/page.tsx`
  - `app/[locale]/projects/[id]/reports/page.tsx`
- AI-провайдер в `lib/ai/provider.ts` подключен к OpenAI Responses API через пакет `openai`; без `OPENAI_API_KEY` приложение работает в fallback mode.
- `.env.example` и `.env` содержат `OPENAI_MODEL`, дефолт этапа 2: `gpt-4.1-mini`.
- Генератор Google Ads использует `generateAIJson<T>` и Zod-схемы из `lib/validations/ai-google-ads.ts`; fallback трёхъязычный `ru/de/en`.
- `generateGoogleAds(project)` теперь чистая функция без записи в БД; сохранение Campaign → AdGroups → Keywords/Ads выполняется в `app/api/ai/generate-google-ads/route.ts`.
- CSV экспорт находится в `app/api/export/google-ads-csv/route.ts` и `lib/csv/google-ads-editor.ts`.
- Next.js 16 использует file convention `proxy.ts`; старый `middleware.ts` был переименован в `proxy.ts`, чтобы убрать deprecation warning.
- Intelligence Layer работает как pipeline: Scan Website -> Analyze Website -> Add/Analyze Competitors -> Generate Intelligence -> Report/Ads.
- Scanner сайта делает один fetch главной страницы плюс `robots.txt` и `sitemap.xml`; JS-only SPA без SSR могут дать бедный snapshot, для них позже нужен headless-browser этап.
- Stage 6 crawler заменяет простой scan на BFS-обход сайта: same-origin, sitemap seeds, robots.txt Disallow, лимиты страниц/глубины/конкурентности/задержки, сохранение страниц в `CrawledPage`.
- Для Vercel defaults scanner уменьшены: `SCANNER_MAX_PAGES=6`, `SCANNER_MAX_DEPTH=2`, `SCANNER_CONCURRENCY=2`, `SCANNER_REQUEST_DELAY_MS=100`, `SCANNER_FETCH_TIMEOUT_MS=5000`, `SCANNER_TIME_BUDGET_MS=8000`.
- `SCANNER_ENABLE_JS_RENDERING` держать `false` на Vercel; код дополнительно игнорирует `true`, если `process.env.VERCEL === "1"`. Playwright JS-rendering предназначен только для VPS/Docker.
- Stage 8 заменяет scan-route на возобновляемый chunked crawl: состояние очереди хранится в `CrawlJob`, каждый вызов `POST /api/intelligence/scan-website` обрабатывает один chunk в пределах `SCANNER_TIME_BUDGET_MS` и возвращает `202` до завершения, затем `201`.
- `POST /api/intelligence/scan-website` имеет `runtime = "nodejs"` и `maxDuration = 10`, чтобы соответствовать Vercel Hobby limit и не запускаться как Edge.
- Stage 9 заменяет mini-обход конкурентов на chunked crawl jobs: `CompetitorCrawlJob` хранит очередь/счетчики по каждому конкуренту, `POST /api/intelligence/analyze-competitors` возвращает `202` с progress до завершения и `201` при `done=true`.
- Для Vercel `POST /api/intelligence/analyze-competitors` имеет `runtime = "nodejs"` и `maxDuration = 10`; scanner defaults для конкурентов: `SCANNER_COMPETITOR_MAX_PAGES=12`, `SCANNER_COMPETITOR_MAX_DEPTH=2`, общий `SCANNER_TIME_BUDGET_MS=8000`.
- PageSpeed/Core Web Vitals вынесены в `POST /api/intelligence/pagespeed`, `runtime = "nodejs"`, `maxDuration = 60`; `PAGESPEED_API_KEY` опционален и нужен только для повышения квоты Google PSI.
- Findings категории `PERFORMANCE` создаются только PageSpeed-модулем; `Analyze Website` их не трогает.
- Rule-based intelligence (`lib/intelligence/*`) работает без OpenAI и не списывает AI-кредиты; кредиты тратятся только на финальную AI-генерацию.
- Внутренние AI-кредиты по умолчанию работают как usage ledger, а не жесткий блокер: `AI_CREDITS_ENFORCE_LIMIT="false"`. Если нужно реально запрещать генерацию при нулевом балансе, поставить `AI_CREDITS_ENFORCE_LIMIT="true"`.
- `POST /api/ai/generate-report` возвращает `409 INTELLIGENCE_NOT_READY`, если Intelligence Layer не готов; проверка стоит до списания кредитов.
- Сценарий проекта без сайта сохранен: Generate Intelligence может разблокировать отчёт по данным проекта без website scan.
- Stage 7 добавил редактирование проекта через `/[locale]/projects/[id]/edit` и удаление проекта через server action `deleteProject`; каскады Prisma удаляют связанные отчёты, кампании, snapshot/findings/competitors/crawled pages/intelligence, а credit transactions отвязываются по `SET NULL`.
- `ProjectForm` используется и для create, и для edit; draft keys разные: create `saaleai:project-form:<locale>`, edit `saaleai:project-form:edit:<projectId>`.
- Долгие операции UI должны показывать `components/ui/spinner.tsx` и/или явный progress/timer, чтобы пользователь видел, что процесс жив.

## Что уже сделано

Дата: 2026-07-06.

1. В папке `D:\projects\SaaleWeb-Ai-marketing-suite` найден архив `saaleai-marketing-suite.zip`.
2. Архив распакован в `D:\projects\SaaleWeb-Ai-marketing-suite\saaleai`.
3. Исходный архив `saaleai-marketing-suite.zip` удален после распаковки.
4. Установлены зависимости проекта:

```powershell
& 'C:\Program Files\nodejs\npm.cmd' install
```

5. Первая попытка `npm install` через прямой `npm.cmd` упала, потому что postinstall/preinstall скрипт Prisma вызывал `node`, а `node` не был в `PATH` текущей PowerShell-сессии.
6. Установка успешно повторена с добавлением Node в `PATH` только для процесса:

```powershell
$env:Path = 'C:\Program Files\nodejs;' + $env:Path
& 'C:\Program Files\nodejs\npm.cmd' install
```

7. Выполнен `prisma generate` с временным `DATABASE_URL`:

```powershell
$env:Path = 'C:\Program Files\nodejs;' + $env:Path
$env:DATABASE_URL = 'postgresql://user:password@localhost:5432/saaleai'
& 'C:\Program Files\nodejs\npm.cmd' run prisma:generate
```

8. Проверки прошли:

```powershell
npm run lint
npm run build
```

9. `npm audit --omit=dev --audit-level=moderate` показал `5 moderate severity vulnerabilities`.
   Автоматический `npm audit fix --force` не запускался, потому что он предлагает breaking changes:
   - для `prisma` downgrade/изменение до `6.19.3`;
   - для `next` изменение до старой ветки.
10. PowerShell обновлен установкой PowerShell 7 рядом с Windows PowerShell:
    - установлено: `PowerShell 7-x64 7.6.3.0`;
    - путь: `C:\Program Files\PowerShell\7\pwsh.exe`;
    - MSI SHA256 проверен: `4F574FDDB567F4D0756094424A1E4E2B2BBDDE21DE9F0965C0F988D24DC658E4`;
    - `C:\Program Files\PowerShell\7` добавлен в системный `PATH`;
    - текущая унаследованная Codex/PowerShell-сессия может еще не видеть `pwsh` по короткому имени до перезапуска терминала.
11. Создан этот файл `AGENTS.md` с правилами, структурой и журналом.

## Текущее состояние проверки

Последняя известная проверка после установки зависимостей:

```txt
npm run prisma:generate - OK
npm run lint            - OK
npm run build           - OK
```

`prisma:migrate` не запускался, потому что нет настроенного реального `DATABASE_URL`.
Обновлено 2026-07-07: после заполнения `.env` пользователем первая миграция Prisma применена к Neon PostgreSQL, `prisma migrate status` показывает `Database schema is up to date!`.

## Журнал

### 2026-07-06

- Проект распакован из `saaleai-marketing-suite.zip`.
- Архив после распаковки удален.
- Установлены зависимости через `npm install`.
- Сгенерирован Prisma Client.
- Проверены lint и production build.
- Установлен PowerShell 7.6.3 x64 для более удобной работы.
- Добавлен `AGENTS.md` как постоянный файл истории и рабочих инструкций проекта.
- `.gitignore` приведен к стандартному набору для Next.js/Prisma: зависимости, build/output, env-файлы с сохранением `.env.example`, логи, tool caches, локальные DB-файлы и OS/editor artifacts.

### 2026-07-07

- Пользователь заполнил `.env`; секреты из `.env` не выводились в лог.
- Проверено наличие ключей окружения: `DATABASE_URL`, `OPENAI_API_KEY`, `NEXT_PUBLIC_APP_URL`.
- Создана и применена первая Prisma migration:
  - `prisma/migrations/20260706220618_init/migration.sql`
  - команда: `npx prisma migrate dev --name init`
  - база: Neon PostgreSQL `neondb`, schema `public`.
- Выполнено `npm run prisma:generate` после миграции.
- Выполнены проверки:
  - `npm run lint` - OK
  - `npm run build` - OK
  - `npx prisma migrate status` - `Database schema is up to date!`
- Порт `3000` был занят старым Node-процессом из другой работы; проект запущен на свободном порту `3001`.
- Dev server запущен в фоне через `npm run dev -- --port 3001`.
- Проверены страницы:
  - `http://127.0.0.1:3001/ru` - HTTP 200
  - `http://127.0.0.1:3001/ru/dashboard` - HTTP 200, включая DB-backed страницу.
- По просьбе пользователя dev server этого проекта остановлен, порты `3000-3003` проверены свободными, чтобы пользователь мог запустить проект сам и смотреть логи в своей консоли.
- Исправлена потеря данных в форме создания проекта:
  - `components/projects/project-form.tsx` переведен на controlled fields;
  - черновик формы сохраняется в `sessionStorage` под ключом `saaleai:project-form:<locale>`;
  - сначала использовался `useSyncExternalStore`, затем сохранение усилено до DOM-based draft persistence: форма сохраняет текущие значения из DOM на `input`, `change`, `pagehide` и `visibilitychange`, а после reload восстанавливает поля из `sessionStorage`;
  - `lib/actions/projects.ts` теперь возвращает введенные значения в `ProjectFormState` при server-side validation error;
  - черновик очищается при успешном уходе со страницы после валидной отправки.
- После исправления формы снова выполнены:
  - `npm run lint` - OK
  - `npm run build` - OK
- Пользователь запускал `npm run dev` из внешнего git root `D:\projects\SaaleWeb-Ai-marketing-suite`, где раньше не было `package.json`, из-за чего npm падал с `ENOENT ... D:\projects\SaaleWeb-Ai-marketing-suite\package.json`.
- Добавлен root-level `D:\projects\SaaleWeb-Ai-marketing-suite\package.json` с прокси-скриптами в `saaleai`:
  - `npm run dev`
  - `npm run build`
  - `npm run start`
  - `npm run lint`
  - `npm run install:app`
  - `npm run prisma:generate`
  - `npm run prisma:migrate`
- Smoke-тест из внешнего корня прошел: `npm run dev -- --port 3021` стартовал `next dev --turbopack --port 3021`, после проверки процесс остановлен и порт освобожден.
- Проверено из внешнего корня: `npm run lint` - OK.
- Настроен VS Code workspace во внешнем git root:
  - `.vscode/settings.json` задает ESLint working directory `saaleai`, workspace TypeScript SDK, исключения для `.next`/`node_modules`, code actions on save и терминальный cwd в root;
  - `.vscode/tasks.json` добавляет задачи `dev`, `dev:3001`, `lint`, `build`, `install:app`, `prisma:generate`, `prisma:migrate`;
  - `.vscode/launch.json` добавляет Next.js debug launch на стандартном порту и на `3001`, плюс Chrome launch для `/ru`;
  - `.vscode/extensions.json` рекомендует ESLint, Prisma, Tailwind CSS, Dotenv и Prettier;
  - root `.gitignore` добавлен на уровне `.git` root, чтобы `saaleai/.env`, generated dirs, логи, caches и OS/editor artifacts не попадали в git.
- Проверено после VS Code setup:
  - JSON конфиги `.vscode/*` и root `package.json` валидны;
  - `git check-ignore` подтверждает игнорирование `saaleai/.env`, при этом `.env.example`, `.vscode/settings.json` и root `package.json` не игнорируются;
  - `npm run lint` из внешнего корня - OK;
  - `npm run build` из внешнего корня - OK; на тот момент оставалось известное предупреждение Next.js 16 про deprecated `middleware.ts`, позже устранено переходом на `proxy.ts`.
- После просмотра build-логов предупреждение Next.js 16 про deprecated `middleware.ts` устранено:
  - `saaleai/middleware.ts` переименован в `saaleai/proxy.ts`;
  - содержимое `next-intl` proxy оставлено тем же: `createMiddleware(routing)` и прежний `matcher`;
  - `npm run lint` из внешнего корня - OK;
  - `npm run build` из внешнего корня - OK, warning больше не появляется.
- По логам dev-сервера пользователь открывал проект через `http://127.0.0.1:3000`, а Next dev server блокировал HMR resource `/_next/webpack-hmr` из origin `127.0.0.1`. Исправлено:
  - в `next.config.ts` добавлено `allowedDevOrigins: ["127.0.0.1"]`;
  - для применения этой настройки текущий `npm run dev` нужно перезапустить, потому что `next.config.ts` читается при старте dev-сервера;
  - форма создания проекта дополнительно переведена с React-state controlled draft на DOM-based persistence, чтобы ввод не терялся при full reload/dev refresh и при выборе города через browser autocomplete;
  - `npm run lint` из внешнего корня - OK;
  - `npm run build` из внешнего корня - OK.
- Применён Stage 2 patch из `saaleai/temp/APPLY-STAGE-2.md` и `saaleai/temp/saaleai-stage2-openai-patch.zip`:
  - установлен `openai@6.45.0`;
  - обновлены `.env.example`, `lib/ai/provider.ts`, `lib/ai/prompts/google-ads-prompt.ts`, `lib/ai/generate-google-ads.ts`, `lib/ai/generate-report.ts`, API routes генерации, `components/projects/generate-buttons.tsx`, `messages/ru.json`, `messages/de.json`, `messages/en.json`;
  - добавлен `lib/validations/ai-google-ads.ts`;
  - в реальный `.env` добавлен `OPENAI_MODEL="gpt-4.1-mini"` без вывода секретов;
  - API ошибки генерации теперь возвращают `{error: true, message}`;
  - UI генерации показывает success/error статус и делает `router.refresh()` без полной перезагрузки;
  - Prisma schema не менялась, миграция не требовалась;
  - `saaleai/temp/` добавлен в root `.gitignore` и app `.gitignore`; временная распакованная папка удалена, исходные `APPLY-STAGE-2.md` и zip оставлены;
  - `npm run lint` из внешнего корня - OK;
  - `npm run build` из внешнего корня - OK.
- По dev-логам реальный OpenAI ответ для Google Ads иногда возвращает headlines длиннее лимита Google Ads 30 символов, что давало `AI response failed validation` и HTTP 500 на `/api/ai/generate-google-ads`.
  - Исправлено в `lib/validations/ai-google-ads.ts`: `headline1/2/3`, `description1/2`, `path1/2` теперь сначала `trim` и обрезаются до лимитов `30/90/15`, затем валидируются.
  - Структурная валидация Zod сохранена: пустые обязательные тексты, неверные matchType и битая структура всё ещё считаются ошибками.
  - `npm run lint` из внешнего корня - OK.
  - `npm run build` из внешнего корня - OK.
- Добавлен внутренний баланс AI-кредитов для генерации отчётов и Google Ads:
  - в Prisma добавлена модель `AiCreditTransaction` и связь `Project.aiCreditTransactions`;
  - создан сервис `lib/ai/credits.ts` с ledger-балансом, стартовым начислением, проверкой доступности и списанием кредитов;
  - настройки окружения добавлены в `.env.example` и реальный `.env` без вывода секретов: `AI_CREDITS_INITIAL_BALANCE`, `AI_CREDITS_REPORT_COST`, `AI_CREDITS_ADS_COST`;
  - дефолты: стартовый баланс `100`, отчёт `5`, Google Ads `20`;
  - API routes `/api/ai/generate-report` и `/api/ai/generate-google-ads` проверяют баланс и возвращают HTTP `402` с кодом `INSUFFICIENT_AI_CREDITS`, если кредитов не хватает;
  - дашборд показывает текущий баланс кредитов отдельной карточкой, страница проекта показывает баланс и стоимость операций рядом с кнопками генерации;
  - добавлены переводы для новых UI-ключей в `messages/ru.json`, `messages/de.json`, `messages/en.json`;
  - создана и применена миграция `prisma/migrations/20260706233851_add_ai_credits/migration.sql` к Neon PostgreSQL;
  - проверки после изменения: `npx prisma generate` - OK, `npx prisma migrate status` - `Database schema is up to date!`, `npm run lint` - OK, `npm run build` - OK.
  - runtime smoke: `npm run dev -- --port 3022`, `http://127.0.0.1:3022/ru/dashboard` вернул HTTP 200, после проверки процесс остановлен и порт `3022` освобождён.
- Добавлен блок реальных расходов OpenAI на дашборд:
  - создан server-side сервис `lib/ai/openai-costs.ts`, который читает OpenAI Costs API `GET https://api.openai.com/v1/organization/costs`;
  - добавлены env-ключи `OPENAI_ADMIN_KEY`, `OPENAI_MONTHLY_BUDGET_USD`, `OPENAI_COST_PROJECT_IDS` в `.env.example` и реальный `.env` без вывода секретов;
  - `OPENAI_ADMIN_KEY` нужен именно для Admin/Costs API и не передаётся в браузер;
  - дашборд показывает расходы OpenAI за текущий месяц, сегодня, последние 7 дней и примерный остаток от `OPENAI_MONTHLY_BUDGET_USD`;
  - если `OPENAI_ADMIN_KEY` не заполнен, блок показывает состояние настройки вместо ошибки страницы;
  - точный prepaid balance из Billing page через официальный публичный endpoint не используется; остаток в UI является оценкой `budget - monthToDate`;
  - добавлены переводы RU/EN/DE для нового блока;
  - проверки после изменения: `npm run lint` - OK, `npm run build` - OK;
  - runtime smoke: `npm run dev -- --port 3023`, `http://127.0.0.1:3023/ru/dashboard` вернул HTTP 200, после проверки процесс остановлен и порт `3023` освобождён.
- Применён Stage 3 UI patch из `saaleai/temp/APPLY-STAGE-3.md` и `saaleai/temp/saaleai-stage3-ui-patch.zip`:
  - установлены зависимости `react-markdown` и `remark-gfm`;
  - добавлены типы `types/ads.ts`, `types/project.ts`, `types/report.ts`;
  - добавлены helpers `lib/ads/google-ads-limits.ts`, `lib/ads/campaign-quality.ts`, `lib/ads/export-warnings.ts`;
  - отчёты теперь отображаются через Markdown/GFM viewer `components/reports/report-viewer.tsx`, добавлены `report-card.tsx` и `report-list.tsx`;
  - добавлен детальный просмотр Google Ads кампании: `components/ads/ads-campaign-viewer.tsx`, `ad-preview-card.tsx`, `keyword-table.tsx`, `campaign-quality-badge.tsx`;
  - добавлен маршрут `app/[locale]/projects/[id]/campaigns/[campaignId]/page.tsx` с проверкой, что кампания принадлежит проекту из URL;
  - `components/ads/ads-campaign-preview.tsx` стал компактной карточкой кампании с quality score, счётчиками, CSV export и ссылкой на детальный просмотр;
  - `components/ads/csv-export-button.tsx` показывает confirm с предупреждениями перед экспортом, но экспорт не блокирует; предупреждающий emoji из пакета заменён на текстовый `!` в кнопке;
  - `app/[locale]/dashboard/page.tsx` расширен счётчиками keywords/ads, quick actions и recent reports, при этом OpenAI spend block сохранён;
  - `app/[locale]/projects/[id]/page.tsx` разделён на Overview, AI Actions, Marketing Reports, Campaigns + CSV Export, блок AI-кредитов сохранён;
  - `messages/ru.json`, `messages/de.json`, `messages/en.json` заменены версией пакета с сохранёнными ключами AI credits/OpenAI spend и новыми секциями `adsViewer`, `quality`, `exportWarnings`;
  - временная распакованная папка `saaleai/temp/stage3-ui-patch-extracted` удалена после применения, исходные `APPLY-STAGE-3.md` и zip оставлены в `temp`;
  - проверки после изменения: JSON messages parse - OK, `npm run lint` - OK, `npm run build` - OK;
  - runtime smoke: `npm run dev -- --port 3024`, HTTP 200 для `/ru/dashboard`, `/ru/projects/cmr9x2vec0000s8v6jph07fhy` и `/ru/projects/cmr9x2vec0000s8v6jph07fhy/campaigns/cmr9x51l90003s8v684qxq3mv`, после проверки процесс остановлен и порт `3024` освобождён.
- Применён Stage 4 AI quality patch из `saaleai/temp/APPLY-STAGE-4.md` и `saaleai/temp/saaleai-stage4-ai-quality-patch.zip`:
  - добавлена и применена миграция `prisma/migrations/20260707020000_report_quality_and_market_language/migration.sql`;
  - Prisma schema расширена полями `Project.marketLanguage String @default("de")` и `Report.qualityScore Int?`;
  - создан общий AI-контекст проекта `lib/ai/context/project-context.ts`, который включает язык отчёта и язык рынка;
  - добавлен валидатор качества отчёта `lib/ai/validators/report-quality.ts` и бейдж `components/reports/report-quality-badge.tsx`;
  - `lib/ai/generate-report.ts` теперь валидирует качество отчёта, делает один improvement-pass при score ниже `85` и сохраняет `qualityScore`;
  - `lib/ai/prompts/marketing-master-prompt.ts` переписан под Consultant Mode с обязательной структурой отчёта и запретом слабых формулировок;
  - `lib/ai/prompts/google-ads-prompt.ts` и `lib/ai/generate-google-ads.ts` теперь учитывают `marketLanguage`;
  - API route `/api/ai/generate-google-ads` сохраняет `campaign.language = project.marketLanguage`, при этом списание AI-кредитов сохранено;
  - `components/projects/project-form.tsx`, `lib/actions/projects.ts` и `lib/validations/project.ts` получили поле `marketLanguage`; DOM/sessionStorage черновик формы сохранён и расширен новым полем;
  - страницы проекта и кампании передают `marketLanguage` в проверку качества кампаний; в Project Overview добавлена строка языка рекламы;
  - `lib/ads/campaign-quality.ts` расширен предупреждениями `wrongMarketLanguage` и `mixedLanguages`;
  - `messages/ru.json`, `messages/de.json`, `messages/en.json` обновлены новыми ключами для языков, качества отчётов и предупреждений кампаний;
  - временная распакованная папка `saaleai/temp/stage4-ai-quality-patch-extracted` удалена после применения, исходные `APPLY-STAGE-4.md` и zip оставлены в `temp`;
  - проверки после изменения: JSON messages parse - OK, `npx prisma migrate dev` - OK, `npx prisma generate` - OK, `npx prisma migrate status` - `Database schema is up to date!`, `npm run lint` - OK, `npm run build` - OK;
  - runtime smoke: `npm run dev -- --port 3025`, HTTP 200 для `/ru/dashboard`, `/ru/projects/new`, `/ru/projects/cmr9x2vec0000s8v6jph07fhy` и `/ru/projects/cmr9x2vec0000s8v6jph07fhy/campaigns/cmr9zuqs000025wv6vmb9e2mz`, после проверки процесс остановлен и порт `3025` освобождён.
- Применён Stage 5 Intelligence Layer из `saaleai/temp/APPLY-STAGE-5.md` и `saaleai/temp/saaleai-stage5-intelligence-patch.zip`:
  - установлен `cheerio` для server-side HTML-парсинга сайта;
  - добавлена и применена миграция `prisma/migrations/20260707040000_intelligence_layer/migration.sql`;
  - Prisma schema расширена моделями `WebsiteSnapshot`, `AuditFinding`, `Competitor`, `CompetitorSnapshot`, `IntelligenceResult` и связями с `Project`;
  - добавлены модули `lib/intelligence/website`, `competitors`, `business`, `seo`, `cro`, `analytics` и оркестратор `lib/intelligence/generate.ts`;
  - добавлен AI-контекст `lib/ai/context/intelligence-context.ts`; `lib/ai/generate-report.ts` теперь строит отчет из сохраненных snapshot/findings/competitors/intelligence и выбрасывает `IntelligenceNotReadyError`, если слой не готов;
  - `app/api/ai/generate-report/route.ts` обрабатывает `409 INTELLIGENCE_NOT_READY` без списания AI-кредитов;
  - добавлены API routes `/api/intelligence/scan-website`, `/api/intelligence/analyze-website`, `/api/intelligence/analyze-competitors`, `/api/intelligence/generate` и `/api/competitors`;
  - добавлена страница `app/[locale]/projects/[id]/intelligence/page.tsx`, tabs Overview/Intelligence через `components/projects/project-tabs.tsx`, workflow actions, форма конкурентов и таблица findings;
  - `components/projects/generate-buttons.tsx` получил `intelligenceReady` и блокирует Report/Ads до готовности Intelligence Layer, сохраняя текущую логику AI-кредитов;
  - `lib/ai/prompts/marketing-master-prompt.ts` расширен Findings Mode, обязательными Website Audit Findings, Competitor Analysis и Action Plan;
  - `lib/ai/validators/report-quality.ts` расширен проверками `missingCompetitorAnalysis`, `missingFindings`, `missingActionPlan`;
  - `messages/ru.json`, `messages/de.json`, `messages/en.json` обновлены ключами Intelligence UI и новых ошибок;
  - временная распакованная папка `saaleai/temp/stage5-intelligence-patch-extracted` удаляется после применения, исходные `APPLY-STAGE-5.md` и zip оставлены в `temp`;
  - проверки после изменения: JSON messages parse - OK, `npx prisma migrate dev` - OK, `npx prisma generate` - OK, `npx prisma migrate status` - `Database schema is up to date!`, `npm run lint` - OK, `npm run build` - OK, `git diff --check` - только предупреждения LF->CRLF без ошибок whitespace;
  - runtime smoke: `npm run dev -- --port 3027`, HTTP 200 для `/ru/dashboard`, `/ru/projects`, `/ru/projects/new`, `/ru/projects/cmr9x2vec0000s8v6jph07fhy` и `/ru/projects/cmr9x2vec0000s8v6jph07fhy/intelligence`, после проверки процесс остановлен и порт `3027` освобождён.
- По Vercel build-логу деплой коммита `63313e1` запускался из внешнего root:
  - Vercel выполнил install во внешнем root, где `package.json` содержит только proxy scripts и не содержит зависимостей Next.js;
  - затем запускался `npm run build`, который проксирует в `saaleai`, но в чистом окружении зависимости `saaleai` не были установлены;
  - в root `package.json` добавлен lifecycle script `postinstall: npm --prefix saaleai install`, чтобы Vercel при install ставил зависимости вложенного приложения;
  - проверено локально: `npm run postinstall` из внешнего root - OK, `npm run build` из внешнего root - OK.
  - Более чистая настройка Vercel на будущее: в Project Settings -> Build and Deployment -> Root Directory указать `saaleai`, тогда Vercel будет устанавливать и собирать Next.js приложение напрямую из рабочей папки.
- По следующему Vercel build-логу коммита `d64f5fd` install зависимостей уже прошел, но Next.js 16 показал warning:
  - `Next.js inferred your workspace root... selected /vercel/path0/package-lock.json`, дополнительный lockfile: `/vercel/path0/saaleai/package-lock.json`;
  - причина: root `npm install` на Vercel создает временный root `package-lock.json`, а приложение лежит в `saaleai`;
  - в `saaleai/next.config.ts` добавлено `turbopack.root: process.cwd()`, чтобы Next/Turbopack всегда считал workspace root папкой `saaleai`;
  - проверено локально из внешнего root: `npm run build` - OK, warning про workspace root больше не появляется, TypeScript завершается.
- Пользователь перешел на работу из `D:\projects\SaaleWeb-Ai-marketing-suite\saaleai`:
  - добавлены локальные настройки `saaleai/.vscode/*` для открытия именно папки `saaleai` в VS Code;
  - `saaleai/.gitignore` разрешает коммитить `settings.json`, `extensions.json`, `launch.json`, `tasks.json` внутри `saaleai/.vscode`;
  - команды VS Code теперь запускаются без `saaleai/` proxy: `npm run dev`, `npm run build`, `npm run lint`, `npm run prisma:generate`, `npm run prisma:migrate`;
  - добавлен `saaleai/vercel.json` с прямыми командами `npm ci`, `npm run build`, `npm run dev`;
  - для Vercel нужно выставить Project Settings -> Build and Deployment -> Root Directory = `saaleai`, чтобы он больше не собирал внешний proxy-root;
  - git root при этом остается `D:\projects\SaaleWeb-Ai-marketing-suite`, поэтому commit/push можно делать как из внешнего root, так и из вложенной папки `saaleai`.
- По Vercel build-логу коммита `2282561` TypeScript упал на `app/[locale]/projects/[id]/intelligence/page.tsx:227` с `Parameter 'competitor' implicitly has an 'any' type`;
  - причина: Prisma `findUnique` результат на Intelligence page не был закреплен явным payload-типом, и strict TS на Vercel не дал контекстный тип для `project.competitors.map`;
  - исправлено через `projectInclude satisfies Prisma.ProjectInclude` и `type IntelligenceProject = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>`;
  - проверено из `saaleai`: `npm run lint` - OK, `npx tsc --noEmit` - OK, `npm run build` - OK.
- По Vercel build-логу коммита `037a227` TypeScript упал на `import type { Prisma } from "@prisma/client"`:
  - причина: в свежем Vercel/Prisma 7 окружении namespace `Prisma` не экспортируется из `@prisma/client`, хотя локально с уже сгенерированным client это проходило;
  - удалены все зависимости от `Prisma.*`: `app/[locale]/projects/[id]/intelligence/page.tsx`, `lib/intelligence/generate.ts`, `lib/ai/credits.ts`;
  - вместо `Prisma.ProjectGetPayload` используется явный intersection type из model-типов, вместо `Prisma.InputJsonValue/InputJsonObject` - локальные JSON-типы;
  - проверено из `saaleai`: `rg` по `Prisma.` без рабочих совпадений, `npx tsc --noEmit` - OK, `npm run lint` - OK, `npm run build` - OK.
- По Vercel build-логу коммита `e689e37` TypeScript упал на `Module '"@prisma/client"' has no exported member 'AuditFinding'`:
  - причина: в чистом Vercel окружении Prisma Client не был сгенерирован перед `next build`, поэтому TypeScript видел дефолтный/stub `@prisma/client` без моделей схемы;
  - в `saaleai/package.json` добавлены `postinstall: prisma generate` и `prebuild: prisma generate`;
  - теперь и install-фаза, и build-фаза гарантированно генерируют Prisma Client перед typecheck;
  - проверено из `saaleai`: `npm run prisma:generate` - OK, `npx tsc --noEmit` - OK, `npm run lint` - OK, `npm run build` - OK; в build-логе видно выполнение `prebuild`.
- По Vercel build-логу коммита `6cdb61b` Next.js build полностью прошел, но деплой упал после route table:
  - ошибка: `No Output Directory named "public" found after the Build completed`;
  - причина: Vercel искал output directory `public`, хотя Next.js генерирует production output в `.next`; код приложения, Prisma generate, TypeScript и static pages в этом логе прошли успешно;
  - добавлен root `vercel.json` для текущей сборки из внешнего git root: `installCommand: npm --prefix saaleai ci`, `buildCommand: npm --prefix saaleai run build`, `devCommand: npm --prefix saaleai run dev`, `framework: nextjs`, `outputDirectory: saaleai/.next`;
  - обновлен `saaleai/vercel.json` для будущего сценария, когда Vercel Root Directory будет `saaleai`: добавлены `$schema`, `framework: nextjs` и `outputDirectory: .next`;
  - локальная проверка из внешнего root: `npm --prefix saaleai run build` прошла OK после добавления `C:\Program Files\nodejs` в PATH текущей PowerShell-сессии; `saaleai/.next` существует.
- По Vercel build-логу коммита `2a63724` install command из root `vercel.json` применился (`npm --prefix saaleai ci`) и `prisma generate` прошел, но Vercel framework detector остановился до build:
  - ошибка: `No Next.js version detected. Make sure your package.json has "next"... Also check your Root Directory setting matches the directory of your package.json file`;
  - причина: Vercel Project Root Directory всё ещё внешний git root, где `package.json` содержит только proxy scripts, а зависимость `next` находится в `saaleai/package.json`;
  - правильная настройка: Vercel Project Settings -> Build and Deployment -> Root Directory = `saaleai`; после этого Vercel будет читать `saaleai/package.json` и `saaleai/vercel.json` напрямую;
  - не добавлять фиктивную зависимость `next` во внешний root без необходимости: это маскирует неверный Root Directory и усложняет install/build.
- Деплой прошел после ручной смены Vercel Root Directory на `saaleai`.
  - Открытый план на позже: стандартизировать структуру репозитория/деплоя так, чтобы Vercel не требовал ручного выбора пути. Варианты: перенести содержимое `saaleai/` в git root как настоящий app root или оформить monorepo-конфигурацию без root proxy-обходов; после решения удалить лишние root-level proxy scripts/configs.
- Применён Stage 6 Site Crawler patch из `saaleai/temp/APPLY-STAGE-6.md` и `saaleai/temp/saaleai-stage6-crawler-patch.zip`:
  - добавлена и применена миграция `prisma/migrations/20260707060000_site_crawler/migration.sql`;
  - Prisma schema расширена моделью `CrawledPage` и связью `Project.crawledPages`;
  - добавлены `lib/intelligence/website/crawler.ts`, `renderer.ts` и `components/intelligence/crawled-pages-table.tsx`;
  - `scan-website` теперь делает full-site crawl, сохраняет `CrawledPage`, обновляет `WebsiteSnapshot.contacts.crawl` и возвращает `crawl.stats`;
  - `analyze-website` теперь работает по сохраненным snapshot/crawled pages без повторного сетевого обхода;
  - страница Intelligence получила секцию обхода сайта с таблицей URL, HTTP status, title, word count, проблемами и JS badge;
  - `next.config.ts` получил `serverExternalPackages: ["playwright"]`, Playwright остается optional runtime dependency и не устанавливался;
  - Vercel-safe настройки внесены поверх пакета: defaults scanner уменьшены до `SCANNER_MAX_PAGES=6`, `SCANNER_MAX_DEPTH=2`, `SCANNER_CONCURRENCY=2`, `SCANNER_REQUEST_DELAY_MS=100`, `SCANNER_FETCH_TIMEOUT_MS=5000`, `SCANNER_TIME_BUDGET_MS=8000`; `SCANNER_ENABLE_JS_RENDERING=false`;
  - `renderer.ts` игнорирует `SCANNER_ENABLE_JS_RENDERING=true` на Vercel (`process.env.VERCEL === "1"`), чтобы serverless не пытался запускать Chromium;
  - `app/api/intelligence/scan-website/route.ts` получил `runtime = "nodejs"` и `maxDuration = 10`;
  - для дашборда добавлен server-side timeout OpenAI Costs API: `OPENAI_COSTS_TIMEOUT_MS=4000`, чтобы внешний OpenAI billing/costs fetch не держал Vercel function до лимита;
  - временная распакованная папка `saaleai/temp/stage6-crawler-patch-extracted` удалена после применения; первая попытка build падала только из-за этой временной папки, попавшей в TypeScript include;
  - проверки после изменения: JSON messages parse - OK, `npx prisma migrate dev` - OK, `npx prisma generate` - OK, `npx prisma migrate status` - `Database schema is up to date!`, `npm run lint` - OK, `npm run build` - OK, `git diff --check` - только предупреждения LF->CRLF без ошибок whitespace;
  - runtime smoke: `next start --port 3029`, HTTP 200 для `/ru/dashboard`, `/ru/projects`, `/ru/projects/new`, после проверки порт `3029` освобожден.
- Исправлена ситуация, когда после исчерпания внутренних AI-кредитов кнопка генерации отчёта становилась disabled и не отправляла `POST /api/ai/generate-report`:
  - по БД для проекта `cmr9x2vec0000s8v6jph07fhy` было `intelligenceReady=true`, `reportCount=7`, но `creditBalance=0`; поэтому в dev-логах были только `GET /ru/projects/...` без POST;
  - добавлен env-флаг `AI_CREDITS_ENFORCE_LIMIT` с дефолтом `false`; при `false` AI-кредиты считаются как usage ledger и могут уйти в минус, но не блокируют генерацию;
  - если `AI_CREDITS_ENFORCE_LIMIT=true`, API и UI сохраняют прежнее поведение: блокируют операцию при недостатке кредитов и показывают `insufficientCredits`;
  - `components/projects/generate-buttons.tsx` теперь выключает кнопки по кредитам только при включенном enforce-limit;
  - локальный `.env` дополнен несекретным `AI_CREDITS_ENFORCE_LIMIT="false"`;
  - проверки: JSON messages parse - OK, `npm run lint` - OK, `npm run build` - OK; runtime check без генерации: при `balance=0`, `reportCost=5`, `enforceLimit=false` получилось `reportAllowed=true`.
- Применён Stage 7 edit/delete UX patch из `saaleai/temp/APPLY-STAGE-7.md` и `saaleai/temp/saaleai-stage7-edit-delete-ux-patch.zip`:
  - миграции не требовались;
  - добавлен маршрут `app/[locale]/projects/[id]/edit/page.tsx` с предзаполненной `ProjectForm`;
  - `ProjectForm` получил edit-режим, отдельный draft key на проект, spinner на submit и тексты `submitEdit/submittingEdit/notFoundError`;
  - `lib/actions/projects.ts` расширен `updateProject` и `deleteProject`; update сохраняет только поля проекта, не трогая отчеты/кампании/intelligence; delete полагается на Prisma cascade/SET NULL;
  - добавлен `components/projects/project-actions.tsx` с кнопками Edit/Delete и confirm перед удалением;
  - добавлен `components/ui/spinner.tsx`; spinner/timer добавлены в генерацию отчёта/Google Ads и workflow-кнопки Intelligence;
  - `components/projects/generate-buttons.tsx` сохранил нашу логику `AI_CREDITS_ENFORCE_LIMIT`: кнопки блокируются по кредитам только при `enforceLimit=true`;
  - карточка кампании и страница кампании показывают дату создания через `next-intl` formatter;
  - обновлены переводы `messages/ru.json`, `messages/en.json`, `messages/de.json`;
  - временная распакованная папка `saaleai/temp/stage7-edit-delete-ux-patch-extracted` удалена после применения;
  - проверки после изменения: JSON messages parse - OK, `npm run lint` - OK, `npm run build` - OK; build manifest включает `/[locale]/projects/[id]/edit`;
  - runtime smoke: `next start --port 3030`, HTTP 200 для `/ru/projects/cmrat42dm002904jx6nid92d3`, `/ru/projects/cmrat42dm002904jx6nid92d3/edit`, `/ru/projects/cmrat42dm002904jx6nid92d3/campaigns/cmrataf3n000g04l7gh17fwz9`; после проверки порт `3030` освобождён.
- Применён Stage 8 competitor crawl + PageSpeed patch из `saaleai/temp/APPLY-STAGE-8.md` и `saaleai/temp/saaleai-stage8-competitor-crawl-pagespeed-patch.zip`:
  - добавлена и применена миграция `prisma/migrations/20260707180000_resumable_crawl_and_performance/migration.sql`;
  - Prisma schema расширена `Project.crawlJob`, моделью `CrawlJob` и полем `CompetitorSnapshot.crawl`;
  - `app/api/intelligence/scan-website/route.ts` теперь вызывает `runCrawlChunk(project)` и возвращает `202` с progress, пока очередь не обработана, и `201`, когда `done=true`;
  - добавлен `lib/intelligence/website/crawl-job.ts`: хранит queue/enqueued/counters в БД, пишет `CrawledPage` инкрементально, финализирует `WebsiteSnapshot.contacts.crawl`;
  - `components/intelligence/intelligence-actions.tsx` теперь повторяет scan endpoint до завершения и показывает progress `pagesDone/queued`, добавлена кнопка PageSpeed;
  - добавлен `lib/intelligence/performance/pagespeed.ts` и route `app/api/intelligence/pagespeed/route.ts`; PSI metrics сохраняются в `IntelligenceResult kind="performance"`, findings пишутся в категорию `PERFORMANCE`;
  - `lib/intelligence/competitors/scanner.ts` получил мини-обход конкурента и сохраняет crawl-статистику в snapshot;
  - `app/[locale]/projects/[id]/intelligence/page.tsx` показывает карточку Performance/Core Web Vitals и crawl-строку конкурентов;
  - `.env.example` обновлен без дубликата `SCANNER_TIME_BUDGET_MS`; добавлены `SCANNER_COMPETITOR_MAX_PAGES="5"` и `PAGESPEED_API_KEY=""`;
  - локальный `.env` дополнен несекретными scanner/PageSpeed defaults без вывода секретов;
  - временная распакованная папка `saaleai/temp/stage8-competitor-crawl-pagespeed-patch-extracted` удалена после применения;
  - проверки: `npx prisma migrate dev` - OK, `npx prisma generate` - OK, `npx prisma migrate status` - `Database schema is up to date!`, JSON messages parse - OK, `npm run lint` - OK, `npm run build` - OK; build manifest включает `/api/intelligence/pagespeed`;
  - runtime smoke: `next start --port 3031`, HTTP 200 для `/ru/projects` и `/ru/projects/cmrb2tb920002dkv6kftaxhnn/intelligence`, `POST /api/intelligence/pagespeed` с пустым body вернул HTTP 400; после проверки порт `3031` освобождён.
- Применён Stage 9 competitor chunked crawl + Google Ads Editor CSV patch из `saaleai/temp/APPLY-STAGE-9.md` и `saaleai/temp/saaleai-stage9-competitor-chunked-csv-patch.zip`:
  - добавлена и применена миграция `prisma/migrations/20260708090000_competitor_crawl_job/migration.sql`;
  - Prisma schema расширена связью `Competitor.crawlJob` и моделью `CompetitorCrawlJob` с queue/enqueued/counters/robots state;
  - добавлен `lib/intelligence/competitors/crawl-job.ts`: chunked-обход конкурентов идет сквозь всех конкурентов проекта в пределах `SCANNER_TIME_BUDGET_MS`, сохраняет progress и финализирует агрегаты в `CompetitorSnapshot.crawl`;
  - `app/api/intelligence/analyze-competitors/route.ts` переведен на `runCompetitorCrawlChunk(project, restart)`, возвращает `202` до завершения и `201` при `done=true`; поверх пакета добавлены `runtime = "nodejs"` и `maxDuration = 10` для Vercel;
  - `components/intelligence/intelligence-actions.tsx` запускает первый chunk с `restart: true`, затем повторяет endpoint до `done`, показывая progress конкурентов;
  - CSV экспорт Google Ads переписан в entity-row формат Google Ads Editor: 36 колонок, строка Campaign paused, Ad Group, Keywords, Negative Phrase без `cautious:`, один агрегированный RSA на группу, бюджет парсится из бюджета проекта как месячный/30;
  - `.env.example` и локальный `.env` обновлены несекретными scanner keys: `SCANNER_COMPETITOR_MAX_PAGES="12"`, `SCANNER_COMPETITOR_MAX_DEPTH="2"`; если эти ключи заданы вручную в Vercel, их нужно обновить там тоже;
  - временная распакованная папка `saaleai/temp/stage9-competitor-chunked-csv-patch-extracted` удалена после применения, исходные `APPLY-STAGE-9.md` и zip оставлены в `temp`;
  - первая попытка `npx prisma migrate dev` не дошла до Prisma, потому что текущая PowerShell-сессия не видела `node` в PATH; повтор с `$env:Path = 'C:\Program Files\nodejs;' + $env:Path` прошел OK;
  - проверки: JSON messages parse - OK, `npx prisma migrate dev` - OK, `npx prisma generate` - OK, `npx prisma migrate status` - `Database schema is up to date!`, `npm run lint` - OK, `npm run build` - OK, `git diff --check` - только предупреждения LF->CRLF без ошибок whitespace;
  - runtime smoke: `next start --port 3032`, HTTP 200 для `/ru/projects/cmrb2tb920002dkv6kftaxhnn/intelligence`, HTTP 200 для `/api/export/google-ads-csv?campaignId=cmrb353mc0011dkv6dtr1iyau` с 36 колонками и filename `de-halle-salon-elen-search-google-ads-editor.csv`, `POST /api/intelligence/analyze-competitors` с missing projectId вернул HTTP 400; после проверки порт `3032` освобождён.
- Hotfix CSV export после Stage 9:
  - по dev-логам экспорт кампании `cmrck40vf0011z0v607gc3v13` падал с `TypeError: Cannot convert argument to a ByteString...`, потому что `Content-Disposition` содержал кириллицу из campaign name `VIP-SITE | Поиск | Днепр | Создание сайтов`;
  - `app/api/export/google-ads-csv/route.ts` теперь использует ASCII-safe `filename` fallback и RFC 5987 `filename*` с percent-encoded UTF-8 именем; тело CSV кодируется через `TextEncoder` с UTF-8 BOM;
  - проверки: header construction smoke - OK, `npm run lint` - OK, `npm run build` - OK;
  - runtime smoke: `next start --port 3033`, `GET /api/export/google-ads-csv?campaignId=cmrck40vf0011z0v607gc3v13` вернул HTTP 200, 36 колонок, header `filename="vip-site-google-ads-editor.csv"; filename*=UTF-8''...`; после проверки порт `3033` освобождён.
- Hotfix PageSpeed error handling:
  - по dev-логу `PageSpeed API returned HTTP 400 ... FAILED_DOCUMENT_REQUEST` означает, что Google Lighthouse не смог надежно загрузить URL проекта (`VIP-SITE`, `https://vip-site.org.ua`) со стороны Google; локально сайт и `robots.txt` отвечали HTTP 200, поэтому причина может быть временной или связанной с Cloudflare/WAF/бот-защитой/редиректами/геодоступностью для Lighthouse;
  - `lib/intelligence/performance/pagespeed.ts` добавил `PageSpeedUnavailableError` и классификацию `FAILED_DOCUMENT_REQUEST`;
  - `app/api/intelligence/pagespeed/route.ts` теперь возвращает HTTP 422 с `code: "PAGESPEED_UNAVAILABLE"` вместо HTTP 500 для этой ожидаемой внешней ошибки;
  - `components/intelligence/intelligence-actions.tsx` показывает локализованное сообщение `pageSpeedUnavailable`, переводы добавлены в `messages/ru.json`, `messages/en.json`, `messages/de.json`;
  - проверки: JSON messages parse - OK, `npm run lint` - OK, `npm run build` - OK;
  - runtime smoke: `next start --port 3034`, `POST /api/intelligence/pagespeed` для проекта `cmrak8vb4000004i5n9foqoij` на повторной проверке вернул HTTP 201 и PageSpeed score `98`; порт `3034` освобожден.
- Hotfix workflow completion badges:
  - по логам проекта `cmrdwsd7e000004i9z1lm54lh` все POST-шаги Intelligence возвращали `201`, но кнопки `Analyze Competitors`, `Generate Intelligence`, `PageSpeed` оставались без галочки, потому что в `components/intelligence/intelligence-actions.tsx` для этих трех шагов было жестко задано `completed: false`;
  - `app/[locale]/projects/[id]/intelligence/page.tsx` теперь вычисляет completion из БД: competitors complete при наличии snapshot или done `CompetitorCrawlJob`, generate complete по обязательным `INTELLIGENCE_KINDS`, PageSpeed complete по `performance` IntelligenceResult;
  - `components/intelligence/intelligence-actions.tsx` получил props `hasCompetitorAnalysis`, `hasGeneratedIntelligence`, `hasPerformance` и использует их в `completed`;
  - проверки: `npm run lint` - OK, `npm run build` - OK; DB-check для проекта `StudentWay` вернул все пять workflow-флагов `true`; runtime smoke страницы `/ru/projects/cmrdwsd7e000004i9z1lm54lh/intelligence` вернул HTTP 200, порт `3035` освобожден.
- Добавлен выбор страны проекта:
  - создан `lib/projects/countries.ts` со стабильными кодами `DE`, `UA`, `PL`, `CZ`, дефолт `DE`, локализованные названия и aliases для старых значений (`Германия`, `Украина`, `Poland`, `Tschechien` и т.д.);
  - `components/projects/project-form.tsx` заменил свободный input `country` на select: Германия по умолчанию, далее Украина, Польша, Чехия; draft/sessionStorage и edit-режим нормализуют старые значения;
  - `lib/validations/project.ts` теперь валидирует country как enum доступных стран, `lib/actions/projects.ts` сохраняет код страны, а overview и AI prompt выводят человекочитаемое название через `getProjectCountryLabel`;
  - миграция БД не нужна: поле `Project.country` уже строковое, новые проекты сохраняют код, старые значения читаются через aliases;
  - проверки: JSON messages parse - OK, `npm run lint` - OK, `npm run build` - OK;
  - runtime smoke: `next start --port 3036`, `/ru/projects/new` показал Германия/Украина/Польша/Чехия, `/ru/projects/cmrak8vb4000004i5n9foqoij` показал Украину, edit-форма содержит варианты стран; порт `3036` освобожден.
- Hotfix Strategy Score 0/100 после StudentWay scan:
  - причина `0/100` была в сумме штрафов `AuditFinding`: resumable crawler сохранял XML sitemap index (`post-sitemap*.xml`) как обычные HTML-страницы, из-за чего появлялись ложные findings `Страницы без title/meta/H1`;
  - добавлен общий фильтр `isCrawlableHtmlUrl` в `lib/intelligence/website/crawler.ts` для пропуска sitemap/XML/GZ/assets/document URLs;
  - фильтр подключен в `lib/intelligence/website/crawl-job.ts`, `lib/intelligence/competitors/crawl-job.ts` и `lib/intelligence/website/analyzer.ts`, чтобы новые scans не ставили XML в очередь, а старые XML-строки из БД не участвовали в анализе;
  - для проекта `cmrdwsd7e000004i9z1lm54lh` выполнен повторный `Scan Website` и `Analyze Website` через временный `next start`; `CrawledPage` теперь содержит реальные HTML URL без `post-sitemap*.xml`;
  - после пересчета score стал `12/100`, а не `0/100`; оставшиеся штрафы реальные: GA4, CTA, LCP/CLS, GTM/Consent, FAQ, Maps/LocalBusiness и др.;
  - во время повторного scan один реальный URL `https://studentway.org.ua/vse-vuzy-polshi` упал по timeout; временные порты `3037` и `3038` освобождены;
  - проверки: `npm run lint` - OK, `npm run build` - OK.
- UX tooltip для Strategy Score:
  - `app/[locale]/projects/[id]/intelligence/page.tsx` получил `StrategyScoreBadge` с hover/focus tooltip и `aria-describedby`;
  - tooltip объясняет смысл оценки и формулу: старт 100, штрафы Critical -15, High -10, Medium -5, Low -2, Info -0;
  - тексты добавлены в `messages/ru.json`, `messages/en.json`, `messages/de.json`;
  - проверки: JSON messages parse - OK, `npm run lint` - OK, `npm run build` - OK;
  - runtime smoke: `next start --port 3042`, страница `/ru/projects/cmrdwsd7e000004i9z1lm54lh/intelligence` содержит tooltip-текст и `strategy-score-tooltip`; порт `3042` освобожден.
- Добавлен внешний server-to-server API v1:
  - защищенные endpoints `/api/v1/*` используют Bearer API key из `SAALEAI_API_KEY`; также поддержан header `X-SaaleAI-API-Key`;
  - публичный health endpoint: `GET /api/v1/health`;
  - добавлены endpoints для интеграции другого сайта: `GET/POST /api/v1/projects`, `GET /api/v1/projects/[id]`, `POST /scan`, `POST /analyze`, `GET/POST /competitors`, `POST /competitors/analyze`, `POST /intelligence`, `POST /pagespeed`, `GET/POST /reports`, `POST /google-ads`;
  - общие helpers находятся в `lib/api/auth.ts` и `lib/api/external.ts`;
  - `.env.example` получил `SAALEAI_API_KEY=""`; подробная документация и примеры запросов добавлены в `docs/api-v1.md`, README ссылается на этот документ;
  - workflow endpoints переиспользуют существующую бизнес-логику scan/analyze/PageSpeed/intelligence/report/Google Ads и внутренние AI credits;
  - проверки: JSON messages parse - OK, `npm run lint` - OK, `npm run build` - OK;
  - runtime smoke: `next start --port 3043` с временным `SAALEAI_API_KEY`, `GET /api/v1/health` вернул 200, `GET /api/v1/projects` без ключа вернул 401, с `Authorization: Bearer ...` вернул 200; порт `3043` освобожден.

### 2026-08-07

- Обновлены framework и security-зависимости:
  - `next` и `eslint-config-next`: `16.2.7` -> `16.3.0`;
  - `@prisma/adapter-pg`, `@prisma/client` и `prisma`: `7.8.0` -> `7.9.1`;
  - прямой `postcss`: `8.5.10` -> `8.5.26`;
  - `npm audit fix` без `--force` обновил уязвимые транзитивные `brace-expansion`, `js-yaml` и `undici`.
- Исходный audit содержал 13 уязвимостей: 8 high, 5 moderate, 0 critical; после обновления `npm audit --audit-level=low` возвращает `found 0 vulnerabilities`.
- `components/ads/csv-export-button.tsx` переведен с `window.location.href` на программную download-ссылку, чтобы удовлетворить новое правило ESLint Next.js 16.3 без изменения поведения CSV-экспорта.
- Миграция БД не требовалась; Prisma Client успешно сгенерирован версией `7.9.1`.
- Проверки: `npm run prisma:generate` - OK, `npm run lint` - OK, `npm run build` - OK на Next.js `16.3.0`, `npm audit --audit-level=low` - 0 уязвимостей.
