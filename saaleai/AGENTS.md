# AGENTS.md

Рабочие заметки для Codex и других агентов по проекту SaaleAI Marketing Suite.

## Правило для следующих проходов

- В начале любой работы по этому проекту сначала прочитать этот файл.
- После значимых изменений обновлять этот файл: что изменено, какие команды запускались, что прошло проверку, что осталось открытым.
- Не удалять и не переписывать историю ниже без явной просьбы пользователя. Новые заметки добавлять в конец раздела "Журнал".
- Рабочий корень приложения: `D:\projects\SaaleWeb-Ai-marketing-suite\saaleai`.
- Внешний корень распаковки: `D:\projects\SaaleWeb-Ai-marketing-suite`.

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
NEXT_PUBLIC_APP_URL="http://localhost:3000"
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
        reports/
          page.tsx
  api/
    ai/
      generate-report/
        route.ts
      generate-google-ads/
        route.ts
    export/
      google-ads-csv/
        route.ts

components/
  ads/
    ads-campaign-preview.tsx
    csv-export-button.tsx
  layout/
    header.tsx
    sidebar.tsx
  projects/
    generate-buttons.tsx
    project-card.tsx
    project-form.tsx
    project-list.tsx
  reports/
    report-view.tsx
  ui/
    button.tsx
    card.tsx
    input.tsx
    label.tsx
    select.tsx
    textarea.tsx

i18n/
  navigation.ts
  request.ts
  routing.ts

lib/
  actions/
    projects.ts
  ai/
    generate-google-ads.ts
    generate-report.ts
    provider.ts
    prompts/
      csv-prompt.ts
      google-ads-prompt.ts
      marketing-master-prompt.ts
  csv/
    google-ads-editor.ts
  validations/
    ads.ts
    project.ts
  prisma.ts

messages/
  de.json
  en.json
  ru.json

prisma/
  migrations/
    20260706220618_init/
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
  - `app/[locale]/projects/[id]/reports/page.tsx`
- AI-провайдер сейчас заглушка в `lib/ai/provider.ts`; подключение OpenAI ожидается там.
- Генератор Google Ads пытается парсить JSON от AI и имеет deterministic fallback.
- CSV экспорт находится в `app/api/export/google-ads-csv/route.ts` и `lib/csv/google-ads-editor.ts`.
- Next.js 16 использует file convention `proxy.ts`; старый `middleware.ts` был переименован в `proxy.ts`, чтобы убрать deprecation warning.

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
