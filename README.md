# News search engine

Search recent news in English or in French. Each search highlights the most relevant article and the latest one, then lists the rest.

![Architecture: feeds are collected into PostgreSQL, which answers searches](docs/architecture.svg)

## Run it

Requirements: Node 24, pnpm 10, Docker, and internet access to read the feeds.

```bash
pnpm install
pnpm dev
```

- Web: http://localhost:5173
- API: http://localhost:3000/v1

`pnpm dev` creates `.env`, starts PostgreSQL on port 5433 and applies the migrations. The API then collects about 1,300 articles, in 2 to 40 seconds depending on the connection; there is no key to configure. To use other ports, edit `.env`.

## Check it

```bash
pnpm check               # lint, types, unit tests, build
pnpm test:integration    # repositories and search against PostgreSQL (needs Docker)
```

## What it does

- **Home:** a search bar and the top stories of the last 24 hours, ranked by how many outlets cover them.
- **Language:** English by default, or French. It applies to the stories, the search and the outlets.
- **Results:** two highlighted articles, then a list. Sort by relevance or date; filter by period and outlet. Everything is in the URL, so a search can be shared.
- **No exact match:** when no article has all the words, there is no highlighted article and the page offers "Other news you might be interested in".
- Articles open on the publisher's site.

The brief asks for depth where it matters for the role. Here that is full stack: the interface and the API. Data, ML and operations stay simple on purpose.

## How it works

1. **Collect.** Every 15 minutes the API reads 40 RSS feeds from 28 outlets. A failing feed does not stop the others, and an article the database refuses is skipped alone.
2. **Index.** PostgreSQL keeps title, excerpt, image URL and link. A generated column holds the search index, so it cannot go stale.
3. **Search.** One language at a time: its rules decide which words to ignore, and match words without accents or plurals.
4. **Rank.** `relevance = text score × freshness`. A word in the title counts 2.5 times more than in the excerpt. Freshness goes from 1 for a new article down towards 0.4: 0.7 after 48 hours, 0.55 after 96.

| Endpoint | Purpose |
| --- | --- |
| `GET /v1/search?q=` | `language` (`en` by default), `sort`, `since`, `source`, `cursor` are optional |
| `GET /v1/top-stories` | Up to 9 stories in one `language`, with their number of outlets |
| `GET /v1/sources` | Outlets that publish in one `language` |
| `GET /v1/index-status` | Size and age of the index |

Code organisation:

- `apps/api`: NestJS. The `news` module separates `domain` (rules and ports), `application` (use cases) and `infrastructure` (HTTP, RSS, PostgreSQL).
- `apps/web`: React. Pages place widgets, widgets load the data, UI components only receive props.
- `packages/contracts`: Zod schemas shared by both, so the API and the UI cannot drift apart.

## Decisions

| Decision | Why | Trade-off |
| --- | --- | --- |
| Own index from RSS, not a news API | Collection, search and ranking are the exercise | Only 28 outlets, and only what their feeds contain |
| PostgreSQL full-text search | Already there, always in sync, easy to explain | No typo tolerance, no search by meaning, some raw SQL |
| One language per search | Common words to ignore depend on the language. Reading "AI police" in both dropped "ai", a French verb form, and highlighted unrelated French articles | No mixed results. The other language is one click away |
| Lucene's list of French words to ignore | PostgreSQL's own list also ignores nouns: "avions" (planes) found nothing | The index keeps every French word, and the API cleans the query. "Est" (is, or east) now counts as a word |
| An article without a usable date takes the date of the next one in its feed | On 1,309 real articles this estimate was 2 hours off (median), against 18 for the collection date, which makes old news look new | The date shown is a guess, and nothing says so. No article needed it on 30 December 2026 |
| "Most relevant" ignores freshness | It answers "what is this topic about?" while "Latest" answers "what is new?" | It can be weeks old on a quiet topic |
| "Latest" needs half of the best text score | Otherwise a passing mention wins because it is recent | A threshold to tune; fewer results in that sort |
| No highlight on a partial match | A search for "quantum computing breakthrough" highlighted an obituary | The list can still be off topic |
| Top stories by number of outlets | Several newsrooms agreeing is a simple sign of importance | An event that few outlets cover can be missed |
| Collection runs inside the API | One process to run and explain | Must become a worker before running several API instances |
| Pagination frozen at the time of the first search | New articles neither shift nor repeat results | The cursor is an offset, which slows down on very deep pages |
| Matched words sent as segments, not HTML | Feed content cannot inject markup | Slightly heavier responses |
| Images loaded from the publisher | Nothing to store or resize | Some are missing, and publishers see the visitor's address |
| Dark text on green buttons | White on this green has a contrast of 2.6:1, below the 4.5:1 minimum | Differs slightly from Linkup's site, which inspired the style |

Real searches are judged in [docs/ranking-check.md](docs/ranking-check.md). The full design is in [docs/superpowers/specs](docs/superpowers/specs/2026-12-23-news-search-engine-design.md).

## Assumptions

- The reader follows a topic and wants recent news, not archives.
- French and English are enough. The interface stays in English.
- One reader at a time on one machine: no accounts, rate limiting or cache.

## Known limits

- French word endings are cut too far at times: "retraites" (pensions) also finds "retraits" (withdrawals).
- A French word with two meanings finds both: "été" (summer) mostly finds "a été" (has been).
- A search is not translated.
- Some acronyms are also common words, and are ignored: "WHO report" only searches "report".
- Several words are matched anywhere in the article. Quotes search for the exact phrase.
- The same event can appear twice in the top stories when two titles share few words.
- Similar articles from different outlets are not grouped in the results.

## With more time

1. **Search by meaning.** Compare the query and the articles with embeddings (pgvector). It would find close subjects, bridge both languages and stop top stories from repeating. A language model could then answer from those articles (RAG).
2. Rank with BM25, the method of Elasticsearch, where a rare word counts more than a common one. PostgreSQL needs an extension for it.
3. Group results by event.
4. Tolerate typos.
5. Collect in a separate worker, and put a demo online.

## Starting point and use of AI

The setup (tooling, project structure, shared error handling, Claude rules) comes from my own starter. A few of its parts are not used here, such as the domain errors and the request body in the HTTP client. The work for this project starts after commit `93fdb14`.

I worked with Claude Code. It questioned me on the product first, and I made the decisions above: source, highlights, home page, what to leave out. It then wrote a design and a plan, which I approved, and the code, with the tests of each part written first. Work paused at three points so that I could try the app and correct the direction. The full conversation is handed in with this repository.
