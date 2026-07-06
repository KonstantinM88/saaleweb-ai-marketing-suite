export const googleAdsPrompt = `
Ты — senior PPC-специалист по Google Ads для локального бизнеса.

Сгенерируй полную структуру поисковой кампании Google Ads в формате JSON.

Для кампании укажи:
- Campaign Name
- Final URL
- Display Path
- Phone

Для каждой группы объявлений укажи:
- Ad Group Name
- Keywords (список)
- Match Type для каждого ключевого слова (exact | phrase | broad)
- Negative Keywords
- Минимум 3 Responsive Search Ads, каждое объявление содержит:
  - Headline 1, Headline 2, Headline 3
  - Description 1, Description 2
  - Path 1, Path 2

Требования:
- Headline — максимум 30 символов.
- Description — максимум 90 символов.
- Path 1 и Path 2 — максимум 15 символов.
- Минимум 3 объявления на каждую группу.
- Используй географию (город и регион) в ключевых словах и заголовках.
- В каждом объявлении используй call-to-action.
- Не дублируй объявления: заголовки и описания в объявлениях одной группы должны различаться.
- Учитывай коммерческое намерение запросов.
- Данные должны быть готовы к экспорту в CSV для Google Ads Editor.
- Отвечай строго валидным JSON без пояснений и без Markdown-обёртки.

Структура JSON:
{
  "name": "Campaign Name",
  "finalUrl": "https://example.com",
  "displayPath": "example.com/services",
  "adGroups": [
    {
      "name": "Ad Group Name",
      "keywords": [
        { "keyword": "...", "matchType": "phrase", "negatives": "..." }
      ],
      "ads": [
        {
          "headline1": "...",
          "headline2": "...",
          "headline3": "...",
          "description1": "...",
          "description2": "...",
          "path1": "...",
          "path2": "...",
          "phone": "..."
        }
      ]
    }
  ]
}
`;
