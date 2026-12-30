# News search engine: design

Approved by Victor on 23 December 2026. Items marked **(proposed)** were suggested while writing and approved with the document.

## Intent

A take-home for a full-stack position at Linkup. The brief asks for a news search engine and leaves everything else open ([summary](../../brief.md)).

The user is a reader who follows a topic and asks "what is happening with X right now?".

**Goals**
- A beautiful, easy web app in the visual style of linkup.so.
- A clear API with one use case per endpoint, easy to extend.
- Choices that Victor can explain line by line.

**Non-goals:** exhaustive coverage, archive research, semantic or cross-language search, full article text, accounts, alerts.

**Failure would be:** an empty page on first launch, a ranking nobody can explain, or code Victor cannot defend.

**Done when**
1. Both screens work on mobile and desktop, by keyboard, with loading, empty and error states.
2. Tests cover search, collection and top stories.
3. The README explains the decisions and what was left out.

Going online is undecided. Configuration stays in environment variables; no deployment code is written.

## Approaches

**Where articles come from**

| Option | Trade-off |
| --- | --- |
| **Own index from RSS (chosen)** | We own collection, search and ranking. Coverage is limited to chosen feeds. |
| Live external API | Wide coverage, but delegates the core of the exercise. |
| Index plus API | Best coverage, but two rankings to merge and more failures. |

**Search engine**

| Option | Trade-off |
| --- | --- |
| **PostgreSQL full-text search (chosen)** | Already in the repo, explainable, always in sync. No typo tolerance; needs raw SQL. |
| Meilisearch or Elasticsearch | Typo tolerance, but one more service and two stores to synchronise. |
| PostgreSQL plus embeddings | Search by meaning, but adds a model and results that are harder to explain. |

## Screens

The interface is in English. There are two routes: `/` and `/search`. Clicking an article opens the publisher's site in a new tab; there is no detail page.

### Home

- Serif headline, search bar, visible grid background.
- Live index line with real figures: article count, outlet count, time since the last collection.
- **Top stories:** up to 9 cards with image, title, outlet, age and "Covered by 5 outlets". The label is hidden when only one outlet covers the story.
- **First launch:** the index line shows that collection is running, polls every 2 seconds, then loads the stories.

### Results

```
                                    News in: ■ English □ Français
 Sort: ■ Relevance □ Latest                      Period  Outlet
 ─────────────────────────────────────────────────────────────────
 42 articles
┌─ MOST RELEVANT ──────────────┐ ┌─ LATEST ─────────────────────┐
│ Large serif title            │ │ Large serif title            │
│ Excerpt…                     │ │ Excerpt…                     │
│ The Guardian · 9 h ago       │ │ France 24 · 12 min ago       │
└──────────────────────────────┘ └──────────────────────────────┘
 More results
 ─────────────────────────────────────────────────────────────────
 Title · excerpt · outlet · age
                          [ Load more ]
```

- Sort and filters sit above the cards because they apply to them too, and stay in place when the cards disappear.
- The two cards appear only when sorting by relevance. If both would be the same article, one wide card carries both labels.
- A highlighted article is not repeated in the list, on any page. The total includes it.
- Language: English by default, or French. The choice sits in the header of both screens and applies to the stories, the search and the outlets. When nothing or only some words match, a button searches the other language. *Changed after the review: searching both languages at once read "AI police" with French rules, which ignore "ai".*
- Filters: period (24 hours, 7 days, all), outlet.
- Query, sort and filters live in the URL.
- Matched words are highlighted in titles and excerpts.
- When only some words match, the two cards are hidden: a partial match can be off topic, as "quantum computing breakthrough" showed on real news. A line says that no article has all the words, and the list is titled "Other news you might be interested in".
- The empty state suggests fewer words, cleared filters or the other language. While the first collection runs, it says so instead, and it says so too when nothing could be collected.
- One status line gives each step of a search (searching, number of articles), so screen readers announce it.
- A link with a query that is too long is cut to 200 characters instead of failing.

### Visual style

- Background `#F8F8F8`, white surfaces, ink `#242424`, lines `#D2D2D2`, sage `#7CA994`. Square corners, 1 px lines, small square markers.
- **(proposed)** Fonts: Newsreader for titles, Instrument Sans for text, DM Mono for metadata, all self-hosted and open source. Linkup's Season fonts appear to be commercial and are not copied. Neither is their logo.
- **(proposed)** Text on sage is ink, not white. White on `#7CA994` has a contrast of about 2.6:1, below the 4.5:1 accessibility minimum.
- **(proposed)** A missing or broken image falls back to a grid pattern. Images load from the publisher, without a referrer.

## Domain

| Concept | Meaning |
| --- | --- |
| `Source` | A publisher, such as BBC. The interface says "outlet". It has one or several feeds. |
| `Feed` | A URL with its source and language. |
| `Article` | Title, excerpt, URL, optional image, outlet, language, publication and collection dates. |
| `TopStory` | An article, its rank and the number of outlets covering its subject. |
| `CollectionRun` | A finished collection: start, end, number of failed feeds. |

Outlets and feeds are a typed catalogue in the code, not a table: they change with a commit.

**Article rules**
- Its normalised URL is unique. Normalising removes the fragment and tracking parameters.
- Only `http` and `https` URLs are accepted, for links and images.
- Title and excerpt are plain text. The excerpt has at most 300 characters **(proposed)**.
- A missing publication date, or one before 1990, becomes the date of the next dated item in the feed, else of the previous one, else the collection date. *Changed after the review.*
- A future publication date becomes the collection date **(proposed)**.
- Collecting it again updates title, excerpt and image, and keeps the first dates **(proposed)**.

## Use cases

### `CollectNews`

- Internal: a scheduler calls it, no endpoint does.
- Checks every minute, and at startup, whether the last run is over 15 minutes old. A development restart therefore does not hit every feed again.
- A run in which every feed fails is not recorded, so it is retried a minute later.
- Never overlaps with itself inside the process. Several API instances would need a lock.
- Feeds are read concurrently, 8 at a time, with a 10-second timeout each **(proposed)**.
- A feed file over 5 MB is refused, to protect memory **(proposed)**. This covers the XML text only: we store the URL of an image, never download it, and the reader's browser loads it from the publisher.
- A failing feed is logged and counted; the others continue.
- An unusable item is skipped without losing its feed.
- When the database refuses an article (invalid data, or too large), the batch is halved until that article is found. It is logged and skipped, and the others are saved. Any other database error stops the collection, which is tried again a minute later. *Added after the review.*
- Articles are kept forever.
- Ends by recomputing top stories and recording the run.

### `SearchNews`

1. Match the articles of the chosen language that contain every query word, using the search rules of that language.
2. If none match, accept articles containing any word and report `matchMode: "any"`. This step is skipped when the query contains an exclusion (`-word`), which would otherwise match almost everything. For the same reason, a query made only of exclusions finds nothing.
3. A partial match highlights nothing.
4. Filters apply to both steps and to the two highlighted articles.

**Ranking**

```
text score  = ts_rank, with title weight 1.0 and excerpt weight 0.4
freshness   = 0.4 + 0.6 × 0.5 ^ (age in hours / 48)
relevance   = text score × freshness
```

- These constants are **(proposed)** starting values, to adjust on real results. They live in the domain and are passed to SQL.
- A four-day-old article keeps a factor of 0.55. It beats a brand-new one only if its text score is about 1.8 times higher: a clear gap in relevance wins, otherwise the newer one does.
- **Most relevant** card: best text score alone, without freshness; the newest wins a tie.
- **Latest** card and **Latest** sort: newest first, among articles with at least half of the best text score **(proposed)**. This excludes passing mentions. The total can therefore be lower when sorting by latest.

**Pagination:** 20 articles per page **(proposed)**. The opaque cursor holds the time of the first request and an offset. Later pages ignore articles collected after that time and compute freshness from it, so results neither shift nor repeat.

### `ListTopStories`

- Candidates are the articles of the last 24 hours, ranked separately for each language.
- Two titles are about the same subject when their shared words, weighted by rarity, give a cosine similarity of at least 0.25.
- Rank by number of outlets, then by date. Several feeds of one outlet count once.
- Skip an article when it, or an article close to it, is already covered by a pick.
- The ranking is a pure domain function. Its result is stored after each collection, not computed on each visit.

A first trial on 221 articles used a threshold of 0.2 and compared picks directly. On 765 articles from the 40 feeds it repeated subjects, so both rules were tightened: 8 of the 9 stories were then distinct. This was tuned on a single day of news, then checked on four periods of 24 hours from 23 to 25 December 2026: the main events came out each time. Known limits: one subject can still appear twice. Languages were ranked together until the review; French then dominated and some subjects appeared in both.

### `ListSources` and `GetIndexStatus`

Plain reads, for the outlet filter and the live index line.

## API

| Endpoint | Response |
| --- | --- |
| `GET /v1/search` | `{ matchMode, total, highlights, articles, nextCursor }` |
| `GET /v1/top-stories?language=` | `[{ article, sourceCount }]` |
| `GET /v1/sources?language=` | `[{ id, name }]` |
| `GET /v1/index-status` | `{ isCollecting, articleCount, sourceCount, lastCollectedAt }` |

- Search parameters: `q` (1 to 200 characters), `sort=relevance|latest`, `language=en|fr` (`en` by default), `since=24h|7d`, `source`, `cursor`.
- `highlights` is `{ mostRelevant, latest }` on the first page sorted by relevance when articles have all the words, otherwise `null`.
- Highlighted words are returned as segments, `[{ text, isMatch }]`, never as HTML. Feed content cannot inject markup.
- An invalid parameter or cursor returns 400. A query made only of stop words, such as "the", returns 200 with no results.

## Structure

One `news` module in the API, following the layout of the starter. Ports in `domain`:

| Port | Adapter |
| --- | --- |
| `FeedReader` | RSS and Atom reader |
| `ArticleRepository` | Prisma |
| `ArticleSearch` | PostgreSQL full-text search, raw parameterised SQL |
| `TopStoryRepository`, `CollectionRunRepository` | Prisma |

Moving collection to a worker, or changing the search engine, replaces an adapter and leaves the use cases alone.

**Storage:** the `tsvector` is a generated column with a GIN index, so it cannot go stale. Two search configurations, French and English, ignore accents. A trial confirmed that `réformes retraite` finds "reforme de la retraite".

**Words to ignore:** PostgreSQL removes them in English. In French its list also removes nouns such as "avions" (planes), and misses "à" once the accent is gone. So the French index keeps every word, and the API removes the words of Lucene's list from the query, with or without accents. Quoted phrases, excluded words and compound words such as "Notre-Dame" are left whole. *Changed after the review.*

**Web:** one `news` module with search, top stories and index status widgets. The `tasks` example is removed from all packages once the first slice works.

## Feed catalogue

40 feeds from 28 outlets, all checked on 23 December 2026.

- **English (23 feeds):** BBC (world, business, technology, science), The Guardian (world, business, sport, culture), The New York Times (world, business, science), Al Jazeera, NPR, DW, France 24, CBS News, ABC News, MarketWatch, TechCrunch, The Verge, Ars Technica, Wired, ESPN.
- **French (17 feeds):** Le Monde (front page, international, economy), Le Figaro (news, economy), France 24, franceinfo, RFI, Libération, 20 Minutes, Ouest-France, BFM TV, L'Équipe, Numerama, Frandroid, Courrier international, Futura.
- **Rejected:** The Independent, Politico Europe, CNBC, Le Nouvel Obs and Le Point did not return a usable feed. Sky News and ScienceDaily had almost nothing recent. Nature and L'Express had few or no excerpts.

## Errors

| Situation | What the user sees |
| --- | --- |
| API unreachable or failing | A message with a retry button; the query is kept |
| Top stories fail | Only that block shows an error; search still works |
| "Load more" fails | Loaded articles stay, with a retry |
| Some feeds fail | Nothing; it is logged |

## Tests

- **Use cases:** collection survives a failing feed and creates no duplicates; top story ranking, subject deduplication and outlet counting.
- **HTTP:** validation, response shape, cursor errors.
- **PostgreSQL:** both languages, accents, title over excerpt, freshness trade-off, thresholds, fallback, exclusions, filters, stable pagination.
- **RSS reader:** stored samples written for the tests, covering RSS, RDF, Atom, bad dates and broken items. No test calls a real feed.
- **Web:** searching, sorting, filtering, the single merged card, load more, and the loading, empty and error states.

## With more time

Semantic search: compare the meaning of the query and of the articles with embeddings (pgvector), so that "Other news you might be interested in" shows close subjects instead of shared words. A language model could then answer from those articles (RAG).

Also: online demo, full grouping by event, full-text articles, cross-language search, typo tolerance, a separate collection worker.

## Left to the builder

The XML library, the outlet filter control, exact spacing and motion, and how to keep the top story calculation from blocking the API as volume grows.
