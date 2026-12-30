# News Search Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A reader searches recent news in French or English and sees the most relevant article, the latest one, and a ranked list.

**Architecture:** One `news` module in the API (domain, application, infrastructure) collects RSS feeds into PostgreSQL and searches them with full-text search. One `news` module in the web app has two pages. Zod contracts link the two.

**Tech Stack:** NestJS 12, Prisma 7, PostgreSQL 16, React 19, Vite, Tailwind 4, TanStack Query, Zod 4, Vitest. New: `fast-xml-parser` 5, `html-to-text` 10 (API); `@fontsource-variable/newsreader`, `@fontsource-variable/instrument-sans`, `@fontsource/dm-mono` (web).

**Spec:** `docs/superpowers/specs/2026-12-23-news-search-engine-design.md`

## Global Constraints

- Work on branch `feat/news-search-engine`. Do not push.
- Follow `.claude/rules`. In each task, write **all** tests first, see them fail, then write the code. No test-by-test cycle.
- Test names: `should <outcome> when <condition>`. No mocks of our own code. No test calls a real feed.
- No `any`, no `console`, no Nest `HttpException` in `domain` or `application`.
- Interface text in English. The interface says "outlet", the code says `source`.
- Text on sage `#7CA994` is ink `#242424`, never white. Do not use Linkup's fonts or logo.
- A task ends with `pnpm check` passing, plus `pnpm test:integration` for tasks 2, 3, 4 and 7.
- Commits follow Conventional Commits and end with the session's `Co-Authored-By` line.
- The original example stays readable with `git show f1ccaa7:apps/api/src/tasks/<file>`.

## Review Focus

1. **`q` repeated, blank, or containing a NUL character:** 400, never a database error. (Task 4)
2. **Query with only stop words, punctuation or an open quote (`"nvidia`):** 200, never 500. (Task 3)
3. **First launch without network:** the failed run is not recorded, so collection retries a minute later instead of leaving the app empty for 15 minutes. (Task 2)
4. **The same article in two feeds of one source** (50 real cases found): one article, no failed save. (Task 2)
5. **Hand-edited page URL (`?sort=foo`):** the page uses the default instead of crashing. (Task 5)

## File map

```
packages/contracts/src/news.ts
apps/api/src/news/
  domain/          article.ts  article.repository.ts  source-catalogue.ts  feed-reader.ts
                   collection-run.ts  collection-run.repository.ts
                   ranking.ts  article-search.ts
                   top-stories.ts  top-story.repository.ts
  application/     collect-news  get-index-status  list-sources  search-news  list-top-stories   (.use-case.ts)
  infrastructure/
    catalogue/     news-catalogue.ts
    feeds/         feed-parser.ts  rss-feed-reader.ts  in-memory-feed-reader.ts
    scheduling/    collection.scheduler.ts
    http/          news.controller.ts  news.presenter.ts  search-cursor.ts
    persistence/   prisma-*.ts  in-memory-*.ts  postgres-article-search.ts
  news.fixture.ts  news.module.ts
apps/api/src/shared/map-with-concurrency.ts
apps/web/src/
  pages/           HomePage.tsx  SearchPage.tsx
  modules/news/    api/  model/  ui/  widgets/
  shared/ui/       Button.tsx  ErrorNotice.tsx  PageLayout.tsx
```

---

### Task 1: Articles and feeds

**Files:** create `domain/article.ts`, `domain/source-catalogue.ts`, `domain/feed-reader.ts`, `infrastructure/catalogue/news-catalogue.ts`, `infrastructure/feeds/feed-parser.ts`, `infrastructure/feeds/rss-feed-reader.ts`, `news.fixture.ts`, with tests beside `article.ts`, `feed-parser.ts` and `rss-feed-reader.ts`.

**Interfaces produced:**

```ts
type Language = 'en' | 'fr';
interface Source { id: string; name: string }
interface Feed { url: string; sourceId: string; language: Language }
interface FeedItem { url: string; title: string; excerpt: string; imageUrl: string | null; publishedAt: Date | null } // plain text

class SourceCatalogue {
  constructor(catalogue: { sources: Source[]; feeds: Feed[] });
  listFeeds(): Feed[];
  listSources(): Source[];          // by name
  nameOf(sourceId: string): string; // falls back to the id
}
abstract class FeedReader { abstract read(feed: Feed): Promise<FeedItem[]> }

interface ArticleSnapshot { id; url; title; excerpt; imageUrl: string | null; language: Language; sourceId; publishedAt: Date; collectedAt: Date }
class Article {
  static collect(input: { item: FeedItem; feed: Feed; collectedAt: Date }): Article | null; // null = unusable item
  static fromSnapshot(snapshot: ArticleSnapshot): Article;
  toSnapshot(): ArticleSnapshot;
}
parseFeed(xml: string): FeedItem[];
anArticle(overrides?: Partial<ArticleSnapshot>): Article; // fixture with a unique id and url per call
```

- [ ] **Step 1: Write the tests**

`article.test.ts`:

| Test | Assertion |
| --- | --- |
| should remove tracking when the url has some | `https://WWW.bbc.com/a?id=1&utm_source=x&at_medium=RSS&maca=y&traffic_source=z#top` → `https://www.bbc.com/a?id=1` |
| should be refused when the url is not http | `javascript:alert(1)`, `ftp://a.b/c`, `nope` → `null` |
| should be refused when the title is blank | `'  '` → `null` |
| should drop the image when its url is not http | `data:image/png;base64,x` → `imageUrl: null`, article kept |
| should cut the excerpt when it is over 300 characters | length ≤ 300, ends with `…`, cut between words |
| should use the collection date when the date is missing or in the future | `publishedAt` equals `collectedAt` in both cases |
| should clean control and private-use characters | `'A\u0000B\uE000C\nD'` → `'ABC D'` |

`feed-parser.test.ts`, with short XML samples written for the test:

| Test | Assertion |
| --- | --- |
| should read an RSS item | all five fields; HTML and entities become plain text (`<p>AT&amp;amp;T &amp;eacute;t&amp;eacute;</p>` → `AT&T été`) |
| should read an RDF feed with dc:date | one item with the right date |
| should read an Atom entry | link from `href`; `published` preferred to `updated` |
| should keep the widest image | two `media:content` of width 140 and 700 → the 700 one; a `video/mp4` enclosure is ignored |
| should keep the item when its date is unreadable | `publishedAt: null` |
| should return the other items when one has no link | 1 item out of 2 |
| should throw when the document is not a feed | `<html></html>` |

`rss-feed-reader.test.ts`, against a local `node:http` server on port 0: reads a feed; rejects on status 500; rejects when the body exceeds the limit; rejects when the timeout passes. The constructor takes `{ timeoutMs, maxBytes }`, so tests use small values.

- [ ] **Step 2: Run them.** `pnpm --filter api test` → the new files fail on missing modules.

- [ ] **Step 3: Implement.** `pnpm --filter api add fast-xml-parser html-to-text` and `pnpm --filter api add -D @types/html-to-text`.
  - Tracking parameters: names starting with `utm_` or `at_`, plus `maca` and `traffic_source`.
  - Parser options, checked on 1,326 real items: `ignoreAttributes: false`, `removeNSPrefix: true`, `parseTagValue: false`, and `isArray` for `item`, `entry`, `link`, `content`, `thumbnail`, `enclosure`, `group`. Validate the parsed value with Zod. Text goes through `convert` with `wordwrap: false`, link targets ignored and images skipped.
  - Excerpt source: `description`, then `summary`, then `content`.
  - `RssFeedReader` defaults: 10 seconds, 5 MB counted while streaming, user agent `news-search-engine/1.0`, charset from the XML declaration or UTF-8.
  - `news-catalogue.ts` holds the 40 feeds and 28 sources of the spec. The URLs are in the appendix.

- [ ] **Step 4: Run** `pnpm check` → passes.
- [ ] **Step 5: Commit** `feat(api): read articles from news feeds`

---

### Task 2: Collection, visible on the page

**Files:** create the contract, repositories, `collect-news`, `get-index-status`, `list-sources`, the scheduler, controller, module, `shared/map-with-concurrency.ts`; web `HomePage.tsx`, `modules/news/api/*`, `widgets/IndexStatusWidget.tsx`. Delete everything listed in START.md section 3.2.

**Interfaces produced:**

```ts
// contracts
sourceSchema = { id, name }
indexStatusSchema = { isCollecting: boolean, articleCount: int, sourceCount: int, lastCollectedAt: iso datetime | null }

// domain
abstract class ArticleRepository {
  abstract saveAll(articles: Article[]): Promise<void>;
  abstract findPublishedSince(date: Date): Promise<Article[]>;
  abstract count(): Promise<{ articleCount: number; sourceCount: number }>;
}
class CollectionRun { // snapshot: { id, startedAt, finishedAt, failedFeedCount }
  static finish(input: { startedAt: Date; finishedAt: Date; failedFeedCount: number }): CollectionRun;
  isOutdated(now: Date): boolean; // finished at least 15 minutes ago
}
abstract class CollectionRunRepository { abstract save(run): Promise<void>; abstract findLatest(): Promise<CollectionRun | null> }

// application
class CollectNews { get isCollecting(): boolean; execute(): Promise<void> }
mapWithConcurrency<T, R>(input: { items: T[]; limit: number; run: (item: T) => Promise<R> }): Promise<R[]>
```

- [ ] **Step 1: Remove the example, then create the schema**

After deleting `tasks`, `schema.prisma` holds:

```prisma
model Article {
  id           String    @id @db.Uuid
  url          String    @unique
  title        String
  excerpt      String
  imageUrl     String?   @map("image_url")
  language     String
  sourceId     String    @map("source_id")
  publishedAt  DateTime  @map("published_at") @db.Timestamptz(3)
  collectedAt  DateTime  @map("collected_at") @db.Timestamptz(3)
  searchVector Unsupported("tsvector")? @map("search_vector")
  topStory     TopStory?

  @@index([publishedAt])
  @@index([searchVector], type: Gin)
  @@map("articles")
}

model TopStory {
  rank        Int     @id
  articleId   String  @unique @map("article_id") @db.Uuid
  sourceCount Int     @map("source_count")
  article     Article @relation(fields: [articleId], references: [id])

  @@map("top_stories")
}

model CollectionRun {
  id              String   @id @db.Uuid
  startedAt       DateTime @map("started_at") @db.Timestamptz(3)
  finishedAt      DateTime @map("finished_at") @db.Timestamptz(3)
  failedFeedCount Int      @map("failed_feed_count")

  @@index([finishedAt])
  @@map("collection_runs")
}
```

Run `pnpm db:reset`, then `pnpm db:migration init --create-only`. The local volume only holds the example's data. Edit the migration: put this before the tables, and replace the `search_vector` column with the generated one. Then run `pnpm db:migrate`.

```sql
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE TEXT SEARCH CONFIGURATION news_en (COPY = english);
ALTER TEXT SEARCH CONFIGURATION news_en ALTER MAPPING FOR hword, hword_part, word WITH unaccent, english_stem;
CREATE TEXT SEARCH CONFIGURATION news_fr (COPY = french);
ALTER TEXT SEARCH CONFIGURATION news_fr ALTER MAPPING FOR hword, hword_part, word WITH unaccent, french_stem;

-- column of "articles"
"search_vector" tsvector GENERATED ALWAYS AS (
  CASE "language"
    WHEN 'fr' THEN setweight(to_tsvector('news_fr'::regconfig, "title"), 'A') || setweight(to_tsvector('news_fr'::regconfig, "excerpt"), 'B')
    ELSE setweight(to_tsvector('news_en'::regconfig, "title"), 'A') || setweight(to_tsvector('news_en'::regconfig, "excerpt"), 'B')
  END
) STORED,
```

- [ ] **Step 2: Write the tests**

`collect-news.use-case.test.ts`, with in-memory adapters. `InMemoryFeedReader` maps a feed URL to its items or to an error.

| Test | Assertion |
| --- | --- |
| should save the articles of every feed | both feeds' titles are stored; one run has `failedFeedCount: 0` |
| should keep the other articles when a feed fails | the healthy feed is stored; `failedFeedCount: 1` |
| should store one article when two feeds contain it | same URL with different `utm_source` → 1 article |
| should skip an unusable item | a blank title next to a valid one → 1 article |
| should do nothing when the last run is recent | run finished 14 minutes ago → no article |
| should collect again when the last run is outdated | 15 minutes ago → articles stored |
| should not record the run when every feed fails | `findLatest()` is `null` |
| should run once when called twice at the same time | reader held open: `isCollecting` is `true`, one run at the end, then `isCollecting` is `false` |
| should be ready to collect again when saving fails | `execute` rejects, `isCollecting` is `false` |

`prisma-article.repository.integration.test.ts`: round trip; saving a known URL updates title, excerpt and image but keeps id, `publishedAt` and `collectedAt`; `count` counts distinct sources; `findPublishedSince` includes the exact bound; an empty list is accepted. `prisma-collection-run.repository.integration.test.ts`: `findLatest` returns the latest finish.

`news.controller.test.ts`, following the example's setup and overriding the scheduler with `{}`: `GET /v1/index-status` and `GET /v1/sources` return the contract shapes.

`IndexStatusWidget.test.tsx`: shows `1,284 articles · 28 outlets · updated 4 min ago`; shows "Collecting the first articles…" when empty and collecting; shows "No articles collected yet" when empty and idle; updates by itself once collection ends.

- [ ] **Step 3: Run them.** `pnpm test` and `pnpm test:integration` → they fail on missing modules.

- [ ] **Step 4: Implement**
  - `CollectNews`: stop if already running or if the last run is not outdated; read feeds 8 at a time; take `collectedAt` **after** reading, just before saving; deduplicate by URL; save everything in one call; save the run. One save avoids deadlocks between feeds sharing articles. Failures are logged with Nest's `Logger`, from the reader's side of the port, so `application` only imports `@Injectable`: `RssFeedReader` logs then rethrows, `CollectNews` counts.
  - `saveAll`: a single `INSERT … SELECT … FROM jsonb_to_recordset($1::jsonb) … ON CONFLICT (url) DO UPDATE` limited to title, excerpt and image.
  - `CollectionScheduler`: on bootstrap and then every 60 seconds, calls `execute()` without waiting for it and logs a rejection. The timer is cleared on shutdown. Because the use case checks the age of the last run, this gives a collection about every 15 minutes, and a restart does not trigger one.
  - The web polls every 2 seconds while the index is empty or collecting, otherwise every 60 seconds.

- [ ] **Step 5: Verify.** `pnpm check`, `pnpm test:integration`, then `pnpm dev`: the home page goes from "Collecting" to real figures. Restart: no new collection in the logs.
- [ ] **Step 6: Commit** `feat: collect news and show the index status`

---

### Task 3: Search in PostgreSQL

**Files:** create `domain/ranking.ts`, `domain/article-search.ts`, `infrastructure/persistence/postgres-article-search.ts` and its integration test.

**Interfaces produced:**

```ts
const RANKING = { titleWeight: 1, excerptWeight: 0.4, freshnessFloor: 0.4, freshnessHalfLifeHours: 48, latestMinScoreRatio: 0.5 };

type SearchSort = 'relevance' | 'latest';
interface SearchCriteria {
  query: string; sort: SearchSort; asOf: Date; offset: number; limit: number;
  language?: Language; sourceId?: string; publishedSince?: Date;
}
interface TextSegment { text: string; isMatch: boolean }
interface FoundArticle { article: Article; title: TextSegment[]; excerpt: TextSegment[] }
interface SearchResult {
  matchMode: 'all' | 'any'; total: number; hasMore: boolean;
  highlights: { mostRelevant: FoundArticle; latest: FoundArticle } | null; // null when sort is latest or nothing matches
  articles: FoundArticle[]; // never contains a highlighted article
}
abstract class ArticleSearch { abstract search(criteria: SearchCriteria): Promise<SearchResult> }
```

- [ ] **Step 1: Write the integration tests**

| Test | Assertion |
| --- | --- |
| should ignore accents and plurals in French | `réformes retraite` finds "La reforme de la retraite" |
| should use the rules of each article's language | `Macron` finds one French and one English article |
| should rank a title match above an excerpt match | same date → title first |
| should prefer the newer article when relevance is close | two title matches, 1 h and 96 h old → newer first |
| should prefer the older article when it is clearly more relevant | title match 96 h old, excerpt match 1 h old → title first |
| should highlight the best text match and the latest solid match | the excerpt-only match from 1 minute ago is not `latest` |
| should not repeat highlights in the list, on any page | ids disjoint; `total` includes highlights |
| should highlight the same article twice when it wins both | equal ids, one excluded from the list |
| should sort by date without passing mentions when sorting by latest | order checked; mention absent from `articles` and `total`; `highlights` is `null` |
| should accept some words when no article has them all | `nvidia zebra` → `matchMode: 'any'`, 1 result |
| should not fall back when the query excludes a word | `nvidia -chips`, only "Nvidia chips" stored → total 0 |
| should filter by language, source and date | one case each; highlights respect the filter |
| should return nothing without failing | each of `the`, `???`, `"nvidia zebra`, `:*&\|!()` resolves; `the` gives total 0 |
| should keep pages stable when articles arrive | page 2 with the same `asOf` ignores an article collected later; pages share no id |
| should mark matched words | `[{text:'La ',isMatch:false},{text:'réforme',isMatch:true},…]`, and joining the texts gives the title |

- [ ] **Step 2: Run them.** `pnpm test:integration` → they fail on the missing module.

- [ ] **Step 3: Implement**, with `Prisma.sql` fragments and bound parameters only. Three short queries: summary, page of ids, then articles with `ts_headline`. The scoring part shared by the first two:

```sql
WITH queries AS (
  SELECT websearch_to_tsquery('news_en', $q) AS en, websearch_to_tsquery('news_fr', $q) AS fr
), scored AS (
  SELECT a.id, a.published_at, s.text_score,
         s.text_score * ($floor + (1 - $floor) * power(0.5,
           greatest(extract(epoch FROM $asOf - a.published_at), 0) / 3600.0 / $halfLife)) AS relevance,
         max(s.text_score) OVER () AS best_score
  FROM articles a
  CROSS JOIN queries q
  CROSS JOIN LATERAL (SELECT CASE a.language WHEN 'fr' THEN q.fr ELSE q.en END AS tsq) l
  CROSS JOIN LATERAL (
    SELECT ts_rank(ARRAY[0, 0, $excerptWeight, $titleWeight]::real[], a.search_vector, l.tsq)::float8 AS text_score
  ) s
  WHERE ((a.language = 'en' AND a.search_vector @@ q.en) OR (a.language = 'fr' AND a.search_vector @@ q.fr))
    AND a.collected_at <= $asOf -- plus the optional filters
)
```

  - Any-word query: `CASE WHEN t::text LIKE '%!%' THEN t ELSE replace(t::text, ' & ', ' | ')::tsquery END`. Use it only when the first summary finds nothing, and keep `matchMode: 'all'` if it finds nothing either.
  - Most relevant: `text_score DESC, published_at DESC, id`. Latest: `text_score >= ratio * best_score`, then `published_at DESC, id`. Every order ends with `id`.
  - `ts_headline` uses `HighlightAll=true` with U+E000 and U+E001 as markers. Articles never contain them (Task 1). Split on them to build the segments.

- [ ] **Step 4: Run** `pnpm check && pnpm test:integration` → passes.
- [ ] **Step 5: Commit** `feat(api): search articles with full-text ranking`

---

### Task 4: Search endpoint

**Files:** create `search-news.use-case.ts`, `search-cursor.ts`, `in-memory-article-search.ts`; modify the contract, controller, presenter and module.

**Interfaces produced:**

```ts
// contracts
articleSchema       = { id, url, title, excerpt, imageUrl | null, language, source, publishedAt }
foundArticleSchema  = articleSchema + { titleSegments, excerptSegments }   // [{ text, isMatch }]
searchNewsQuerySchema = { q, sort = 'relevance', language?, since?: '24h' | '7d', source?, cursor? }
searchNewsResponseSchema = { matchMode, total, highlights: { mostRelevant, latest } | null, articles, nextCursor | null }

// application
interface PagePosition { asOf: Date; offset: number }
SearchNews.execute(command: { query; sort; language?; since?; sourceId?; position?: PagePosition }): Promise<{
  matchMode; total; highlights; articles; nextPosition: PagePosition | null }>

// http
encodeCursor(position: PagePosition): string;   // base64url JSON
decodeCursor(cursor: string): PagePosition;     // BadRequestException('cursor: Invalid cursor')
```

- [ ] **Step 1: Write the tests**

`search-news.use-case.test.ts`: the first page has highlights and the second does not; `nextPosition` keeps `asOf` and adds 20; it is `null` on the last page; `since: '24h'` counts back from `asOf`, not from now. `InMemoryArticleSearch` matches by substring, sorts by date and records nothing.

`news.controller.test.ts`: default search returns a body accepted by `searchNewsResponseSchema`; following `nextCursor` returns the rest without repetition. It answers 400 for: missing `q`, blank `q`, 201 characters, `q=a&q=b`, `q=%00`, `sort=foo`, `language=de`, `since=1y`, `cursor=nope`, and a cursor with a negative offset.

- [ ] **Step 2: Run them.** `pnpm --filter api test` → they fail.
- [ ] **Step 3: Implement.** `PAGE_SIZE = 20`. The contract refuses control characters in `q`. The cursor is checked with Zod: ISO date, integer offset from 0 to 10,000.
- [ ] **Step 4: Verify.** `pnpm check`, `pnpm test:integration`, then `curl 'localhost:3000/v1/search?q=trump'` with `pnpm dev` running. Read the first ten results and note any that look wrong for Task 9.
- [ ] **Step 5: Commit** `feat(api): expose the search endpoint`

---

### Task 5: Search page

**Files:** modify `index.css`, `index.html`, `App.tsx`, `Button.tsx`, `test/render-with-providers.tsx`; create `SearchPage.tsx`, `PageLayout.tsx`, `ErrorNotice.tsx`, `model/search-params.ts`, `model/relative-time.ts`, `ui/SearchBar.tsx`, `ui/HighlightCard.tsx`, `ui/ArticleRow.tsx`, `ui/HighlightedText.tsx`, `ui/ArticleImage.tsx`, `widgets/SearchBarWidget.tsx`, `widgets/SearchResultsWidget.tsx`, with tests.

**Interfaces produced:**

```ts
interface SearchParams { q: string; sort: 'relevance' | 'latest'; language?: 'en' | 'fr'; since?: '24h' | '7d'; source?: string }
parseSearchParams(params: URLSearchParams): SearchParams;  // unknown values fall back to the default
toSearchPath(params: SearchParams): string;                // '/search?q=…', defaults omitted
formatAge(input: { date: string; now: Date }): string;     // 'just now', '12 min ago', '9 h ago', '3 d ago'
useSearchNews(params: SearchParams)                        // useInfiniteQuery on nextCursor
renderWithProviders(element, { route?: string })           // adds a MemoryRouter
```

- [ ] **Step 1: Write the tests**

`search-params.test.ts`: round trip; `?sort=foo&language=de&since=1y` gives the defaults. `relative-time.test.ts`: the four formats and their limits.

`SearchPage.test.tsx`:

| Test | Assertion |
| --- | --- |
| should show both highlights and the list | headings "Most relevant" and "Latest", list items, "42 articles" |
| should show one card when both highlights are the same article | one card carrying both labels |
| should open the publisher in a new tab | link has `target="_blank"` and `rel` containing `noopener` |
| should mark the matched words | `<mark>` contains "Nvidia" |
| should offer other news when only some words matched | "No article has all your words."; list titled "Other news you might be interested in"; no highlight card |
| should search again when a new query is submitted | the request carries the new `q`; the field keeps it |
| should not search when the field is blank | no request |
| should show a loading state, then an error with retry | `status`, then `alert`; Retry loads results; the query stays |
| should name the index when nothing matches | contains `1,284 articles` and "Try fewer words" |
| should say that the index is filling when it is empty | "Collecting the first articles…" |
| should go home when the query is missing | `/search` renders the home page |

- [ ] **Step 2: Run them.** `pnpm --filter web test` → they fail.

- [ ] **Step 3: Implement.** Install the three font packages. Tokens in `index.css`:

```css
@theme {
  --color-paper: #f8f8f8; --color-surface: #ffffff; --color-ink: #242424;
  --color-muted: #6b6b6b; --color-line: #d2d2d2; --color-sage: #7ca994;
  --font-serif: "Newsreader Variable", Georgia, serif;
  --font-sans: "Instrument Sans Variable", system-ui, sans-serif;
  --font-mono: "DM Mono", ui-monospace, monospace;
}
```

  - Square corners, 1 px `line` borders, no shadow except on the search bar. Metadata in mono. The primary button is sage with ink text and a small square before its label. `mark` uses a pale sage background.
  - Article titles and excerpts carry `lang`. Images are lazy, use `referrerPolicy="no-referrer"` and an empty `alt`, and fall back to a CSS grid pattern when missing or broken.
  - Queries retry once and stay fresh for 60 seconds.

- [ ] **Step 4: Verify.** `pnpm check`, then the browser at 375 px and 1280 px: search "trump" and "retraites", check the focus ring with the keyboard, and check that a very long word does not widen the page.
- [ ] **Step 5: Commit** `feat(web): add the search page`

---

### Task 6: Sort, filters and more results

**Files:** create `ui/SearchToolbar.tsx`; modify `SearchResultsWidget.tsx`, `news.queries.ts`; extend `SearchPage.test.tsx`.

- [ ] **Step 1: Write the tests**

| Test | Assertion |
| --- | --- |
| should sort by latest when chosen | the URL and request have `sort=latest`; no highlight card |
| should filter by language, period and outlet | each control adds its parameter to the URL and request |
| should restore the controls from the URL | `?q=x&since=7d&language=fr` → both selected |
| should append articles when loading more | both pages shown; the button disappears at the end |
| should keep the articles when loading more fails | loaded articles stay, an alert offers Retry, which works |
| should offer to clear filters when they leave nothing | "Clear filters" removes them and keeps `q` and the sort |
| should still search when the outlets fail to load | results shown, outlet control disabled |

- [ ] **Step 2: Run them** → they fail.
- [ ] **Step 3: Implement** `SearchToolbar({ params, sources, total, onChange })`. Sort is a radio group styled as squares. The filters are native `<select>` elements with visible labels: accessible and good on mobile. Changing one replaces the URL, so Back returns to the previous search.
- [ ] **Step 4: Verify.** `pnpm check`; in the browser, reload a filtered URL, then use the page with the keyboard only.
- [ ] **Step 5: Commit** `feat(web): sort, filter and page through results`

---

### Task 7: Top stories

**Files:** create `domain/top-stories.ts`, `domain/top-story.repository.ts`, `list-top-stories.use-case.ts`, the Prisma and in-memory repositories, with tests; modify `collect-news`, the contract, controller and presenter.

**Interfaces produced:**

```ts
interface TopStory { article: Article; sourceCount: number }
rankTopStories(articles: Article[]): TopStory[]; // at most 9
abstract class TopStoryRepository { abstract replaceAll(stories: TopStory[]): Promise<void>; abstract findAll(): Promise<TopStory[]> }
topStorySchema = { article: articleSchema, sourceCount: int } // GET /v1/top-stories returns an array
```

- [ ] **Step 1: Write the tests**

`top-stories.test.ts`: the subject covered by more sources comes first; two articles of one source count once; equal counts put the newest first; one article per subject; a subject is also skipped when it is only linked through a shared neighbour; unrelated titles sharing only "after" and "says" are not grouped; at most 9; an empty list gives an empty list.

`collect-news`: stories are recomputed after a run, from the last 24 hours only. Integration: `replaceAll` replaces the previous stories and keeps the order. HTTP: the contract shape, and `[]` before the first collection.

- [ ] **Step 2: Run them** → they fail.

- [ ] **Step 3: Implement** this algorithm, tried on 765 real articles (9 ms, 8 distinct subjects out of 9):
  1. Words of a title: lower case, no accents, at least 3 characters, minus a short French and English stop list, cut to 6 characters.
  2. Weight of a word: `ln(1 + articles / articles containing it)`.
  3. Two articles are neighbours when the cosine similarity of their weighted words is at least `0.25`. Go through an index from word to articles instead of comparing every pair.
  4. `sourceCount` is the number of distinct sources among an article and its neighbours. Sort by it, then by date.
  5. Take articles in order. Skip one if it, or any neighbour, was already picked or is a neighbour of a pick.

  `replaceAll` deletes and inserts in one transaction.

- [ ] **Step 4: Verify.** `pnpm check && pnpm test:integration`, then read the real `GET /v1/top-stories`.
- [ ] **Step 5: Commit** `feat(api): rank the top stories of the day`

---

### Task 8: Home page

**Files:** modify `HomePage.tsx`; create `ui/TopStoryCard.tsx`, `widgets/TopStoriesWidget.tsx`, and `HomePage.test.tsx`.

- [ ] **Step 1: Write the tests:** shows stories with "Covered by 5 outlets"; hides that label for one outlet; submitting the search opens `/search?q=…`; a stories error shows an alert with Retry while the search bar still works; stories appear by themselves once the first collection ends; an empty, idle index says "No stories yet".
- [ ] **Step 2: Run them** → they fail.
- [ ] **Step 3: Implement.** Serif headline "News, as it happens", the search bar over a CSS grid background, the index line, then a grid of 1, 2 or 3 columns. When `isCollecting` turns false, invalidate the top stories. Respect `prefers-reduced-motion`.
- [ ] **Step 4: Verify.** `pnpm check`; compare with linkup.so side by side at 375 px and 1280 px.
- [ ] **Step 5: Commit** `feat(web): add top stories to the home page`

---

### Task 9: Tune, document, review

- [ ] **Step 1: Judge the ranking** on ten real queries, five per language, in a table: query, first three results, verdict. If a constant in `RANKING` changes, update its tests and the spec.
- [ ] **Step 2: Fill in the README:** purpose, how to run, decisions with trade-offs (source, search engine, ranking formula, highlights, top stories, no image hosting, ink on sage), assumptions, known limits, how AI was used, "With more time". Remove every placeholder.
- [ ] **Step 3: Clean up:** delete START.md; in CLAUDE.md, replace the paragraph about `tasks` with `news` as the reference module; update the `tasks` mentions in `.claude`.
- [ ] **Step 4: Review** the whole repository with the `review` skill. Report the findings to Victor before fixing them.
- [ ] **Step 5: Follow the README** from a fresh clone in a temporary folder, on other ports and another Docker project name, so the working database is untouched.
- [ ] **Step 6: Commit** `docs: explain the decisions and limits`

---

## Appendix: feeds

All prefixed with `https://`.

| Source | Feeds |
| --- | --- |
| BBC (en) | `feeds.bbci.co.uk/news/world/rss.xml`, `…/news/business/rss.xml`, `…/news/technology/rss.xml`, `…/news/science_and_environment/rss.xml` |
| The Guardian (en) | `www.theguardian.com/world/rss`, `…/uk/business/rss`, `…/uk/sport/rss`, `…/uk/culture/rss` |
| The New York Times (en) | `rss.nytimes.com/services/xml/rss/nyt/World.xml`, `…/Business.xml`, `…/Science.xml` |
| Al Jazeera (en) | `www.aljazeera.com/xml/rss/all.xml` |
| NPR (en) | `feeds.npr.org/1001/rss.xml` |
| DW (en) | `rss.dw.com/rdf/rss-en-all` |
| France 24 (en, fr) | `www.france24.com/en/rss`, `www.france24.com/fr/rss` |
| CBS News (en) | `www.cbsnews.com/latest/rss/main` |
| ABC News (en) | `abcnews.go.com/abcnews/topstories` |
| MarketWatch (en) | `feeds.content.dowjones.io/public/rss/mw_topstories` |
| TechCrunch (en) | `techcrunch.com/feed/` |
| The Verge (en) | `www.theverge.com/rss/index.xml` |
| Ars Technica (en) | `feeds.arstechnica.com/arstechnica/index` |
| Wired (en) | `www.wired.com/feed/rss` |
| ESPN (en) | `www.espn.com/espn/rss/news` |
| Le Monde (fr) | `www.lemonde.fr/rss/une.xml`, `…/international/rss_full.xml`, `…/economie/rss_full.xml` |
| Le Figaro (fr) | `www.lefigaro.fr/rss/figaro_actualites.xml`, `…/rss/figaro_economie.xml` |
| franceinfo (fr) | `www.francetvinfo.fr/titres.rss` |
| RFI (fr) | `www.rfi.fr/fr/rss` |
| Libération (fr) | `www.liberation.fr/arc/outboundfeeds/rss-all/?outputType=xml` |
| 20 Minutes (fr) | `www.20minutes.fr/feeds/rss-une.xml` |
| Ouest-France (fr) | `www.ouest-france.fr/rss/une` |
| BFM TV (fr) | `www.bfmtv.com/rss/news-24-7/` |
| L'Équipe (fr) | `dwh.lequipe.fr/api/edito/rss?path=/` |
| Numerama (fr) | `www.numerama.com/feed/` |
| Frandroid (fr) | `www.frandroid.com/feed` |
| Courrier international (fr) | `www.courrierinternational.com/feed/all/rss.xml` |
| Futura (fr) | `www.futura-sciences.com/rss/actualites.xml` |
