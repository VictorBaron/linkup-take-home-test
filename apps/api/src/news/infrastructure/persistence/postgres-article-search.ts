import { Injectable } from '@nestjs/common';
import { type Article as ArticleRow, Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import type {
  ArticleSearch,
  FoundArticle,
  Highlights,
  SearchCriteria,
  SearchResult,
  TextSegment,
} from '../../domain/article-search';
import { RANKING } from '../../domain/ranking';
import { toArticle } from './article.mapper';
import { removeFrenchStopWords } from './french-stop-words';

// Articles never contain these private-use characters, so they can safely surround the matched words.
const MATCH_START = '\uE000';
const MATCH_END = '\uE001';
const HEADLINE_OPTIONS = `HighlightAll=true, StartSel=${MATCH_START}, StopSel=${MATCH_END}`;

// Beyond this age freshness is already at its floor, and PostgreSQL fails on powers that are too small.
const MAX_HALF_LIVES = 100;

type MatchMode = SearchResult['matchMode'];

interface Search {
  criteria: SearchCriteria;
  matchMode: MatchMode;
}

interface Summary {
  matchCount: number;
  solidMatchCount: number;
  mostRelevantId: string | null;
  latestId: string | null;
}

type FoundRow = ArticleRow & { markedTitle: string; markedExcerpt: string };

// An excluded word ("!") must stay mandatory: "nvidia OR NOT chips" would match almost every article.
const anyWord = (query: Prisma.Sql): Prisma.Sql => Prisma.sql`
  CASE WHEN ${query}::text LIKE '%!%' THEN ${query} ELSE replace(${query}::text, ' & ', ' | ')::tsquery END`;

const textConfiguration = ({ language }: SearchCriteria): Prisma.Sql =>
  Prisma.sql`${`news_${language}`}::text::regconfig`;

// The French index keeps every word, so the common ones are removed here. PostgreSQL does it for English.
const searchedText = ({ language, query }: SearchCriteria): string =>
  language === 'fr' ? removeFrenchStopWords(query) : query;

const queryTable = ({ criteria, matchMode }: Search): Prisma.Sql => {
  const allWords = Prisma.sql`websearch_to_tsquery(${textConfiguration(criteria)}, ${searchedText(criteria)})`;
  return Prisma.sql`query AS (SELECT ${matchMode === 'all' ? allWords : anyWord(allWords)} AS words)`;
};

// Without it, a query made only of exclusions ("-chips") would match almost every article.
const asksForSomething = Prisma.sql`querytree(query.words) <> 'T'`;

const filters = ({ asOf, language, sourceId, publishedSince }: SearchCriteria): Prisma.Sql =>
  Prisma.join(
    [
      Prisma.sql`a.language = ${language}`,
      Prisma.sql`a.collected_at <= ${asOf}`,
      sourceId && Prisma.sql`a.source_id = ${sourceId}`,
      publishedSince && Prisma.sql`a.published_at >= ${publishedSince}`,
    ].filter((filter) => filter instanceof Prisma.Sql),
    ' AND ',
  );

const scoredTable = (search: Search): Prisma.Sql => {
  const { titleWeight, excerptWeight, freshnessFloor, freshnessHalfLifeHours, latestMinScoreRatio } = RANKING;
  const { criteria } = search;
  return Prisma.sql`
    ${queryTable(search)},
    matches AS (
      SELECT
        a.id,
        a.published_at,
        ts_rank(
          ARRAY[0, 0, ${excerptWeight}::real, ${titleWeight}::real]::real[],
          a.search_vector,
          query.words
        )::float8 AS text_score,
        greatest(extract(epoch FROM ${criteria.asOf}::timestamptz - a.published_at), 0)::float8 / 3600 AS age_hours
      FROM articles a CROSS JOIN query
      WHERE a.search_vector @@ query.words AND ${asksForSomething} AND ${filters(criteria)}
    ),
    scored AS (
      SELECT
        id,
        published_at,
        text_score,
        text_score * (
          ${freshnessFloor}::float8
          + (1 - ${freshnessFloor}::float8) * power(0.5::float8, least(age_hours / ${freshnessHalfLifeHours}::float8, ${MAX_HALF_LIVES}))
        ) AS relevance,
        text_score >= ${latestMinScoreRatio}::float8 * max(text_score) OVER () AS is_solid
      FROM matches
    )`;
};

const toSegments = (marked: string): TextSegment[] =>
  marked
    .split(new RegExp(`(${MATCH_START}[^${MATCH_END}]*${MATCH_END})`))
    .filter(Boolean)
    .map((part) =>
      part.startsWith(MATCH_START) ? { text: part.slice(1, -1), isMatch: true } : { text: part, isMatch: false },
    );

const toFoundArticle = ({ markedTitle, markedExcerpt, ...row }: FoundRow): FoundArticle => ({
  article: toArticle(row),
  title: toSegments(markedTitle),
  excerpt: toSegments(markedExcerpt),
});

@Injectable()
export class PostgresArticleSearch implements ArticleSearch {
  constructor(private readonly prisma: PrismaService) {}

  async search(criteria: SearchCriteria): Promise<SearchResult> {
    const { search, summary } = await this.findMatches(criteria);
    const isByRelevance = criteria.sort === 'relevance';
    const canHighlight = isByRelevance && search.matchMode === 'all';
    const highlightIds = canHighlight ? [summary.mostRelevantId, summary.latestId].filter((id) => id !== null) : [];

    const pageIds = await this.findPageIds({ search, excludedIds: highlightIds });
    const found = await this.loadArticles({ search, ids: [...highlightIds, ...pageIds] });

    const total = isByRelevance ? summary.matchCount : summary.solidMatchCount;
    const listLength = total - new Set(highlightIds).size;
    return {
      matchMode: search.matchMode,
      total,
      hasMore: criteria.offset + criteria.limit < listLength,
      highlights: this.pickHighlights({ found, highlightIds }),
      articles: pageIds.flatMap((id) => found.get(id) ?? []),
    };
  }

  private async findMatches(criteria: SearchCriteria): Promise<{ search: Search; summary: Summary }> {
    const strict: Search = { criteria, matchMode: 'all' };
    const strictSummary = await this.summarise(strict);
    if (strictSummary.matchCount > 0) return { search: strict, summary: strictSummary };

    const loose: Search = { criteria, matchMode: 'any' };
    const looseSummary = await this.summarise(loose);
    if (looseSummary.matchCount > 0) return { search: loose, summary: looseSummary };

    return { search: strict, summary: strictSummary };
  }

  private async summarise(search: Search): Promise<Summary> {
    const [summary] = await this.prisma.$queryRaw<[Summary]>`
      WITH ${scoredTable(search)}
      SELECT
        count(*)::int AS "matchCount",
        count(*) FILTER (WHERE is_solid)::int AS "solidMatchCount",
        (SELECT id FROM scored ORDER BY text_score DESC, published_at DESC, id LIMIT 1) AS "mostRelevantId",
        (SELECT id FROM scored WHERE is_solid ORDER BY published_at DESC, id LIMIT 1) AS "latestId"
      FROM scored`;
    return summary;
  }

  private async findPageIds({ search, excludedIds }: { search: Search; excludedIds: string[] }): Promise<string[]> {
    const { sort, limit, offset } = search.criteria;
    const selection =
      sort === 'latest'
        ? Prisma.sql`WHERE is_solid ORDER BY published_at DESC, id`
        : Prisma.sql`WHERE id <> ALL(${excludedIds}::uuid[]) ORDER BY relevance DESC, published_at DESC, id`;
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      WITH ${scoredTable(search)}
      SELECT id FROM scored ${selection} LIMIT ${limit} OFFSET ${offset}`;
    return rows.map(({ id }) => id);
  }

  private async loadArticles({ search, ids }: { search: Search; ids: string[] }): Promise<Map<string, FoundArticle>> {
    if (ids.length === 0) return new Map();

    const headline = (column: Prisma.Sql): Prisma.Sql =>
      Prisma.sql`ts_headline(${textConfiguration(search.criteria)}, ${column}, query.words, ${HEADLINE_OPTIONS})`;
    const rows = await this.prisma.$queryRaw<FoundRow[]>`
      WITH ${queryTable(search)}
      SELECT
        a.id, a.url, a.title, a.excerpt, a.language,
        a.image_url AS "imageUrl", a.source_id AS "sourceId",
        a.published_at AS "publishedAt", a.collected_at AS "collectedAt",
        ${headline(Prisma.sql`a.title`)} AS "markedTitle",
        ${headline(Prisma.sql`a.excerpt`)} AS "markedExcerpt"
      FROM articles a CROSS JOIN query
      WHERE a.id = ANY(${ids}::uuid[])`;
    return new Map(rows.map((row) => [row.id, toFoundArticle(row)]));
  }

  private pickHighlights({
    found,
    highlightIds: [mostRelevantId, latestId],
  }: {
    found: Map<string, FoundArticle>;
    highlightIds: string[];
  }): Highlights | null {
    const mostRelevant = found.get(mostRelevantId ?? '');
    const latest = found.get(latestId ?? '');
    return mostRelevant && latest ? { mostRelevant, latest } : null;
  }
}
