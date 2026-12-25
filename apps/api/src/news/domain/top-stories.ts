import type { Article } from './article';

export interface TopStory {
  article: Article;
  /** Number of sources that cover the subject, including the one of this article. */
  sourceCount: number;
}

const MAX_STORIES = 9;
const SAME_SUBJECT_MIN_SIMILARITY = 0.25;
const WORD_MIN_LENGTH = 3;
/** Cutting words brings their endings together: "earthquake" and "earthquakes", "retraite" and "retraites". */
const STEM_LENGTH = 6;

const ENGLISH_COMMON_WORDS =
  'about after all and are because been before but can could did does for from had has have her him his how into its just more most new not now off one our out over say says she should some than that the their them then there they this those through under was were what when where which while who why will with would you your';
const FRENCH_COMMON_WORDS =
  'apres au aux avant avec car ces cette ceux chez comme comment dans depuis des deux dit donc elle elles encore entre est etait etre eux faire fait faut ils les leur leurs lors mais meme moins mon notre nous ont par pas pendant peu peut plus pour pourquoi quand que quel quelle qui sans ses son sont sous sur tous tout toute tres une vers vos votre vous';
const COMMON_WORDS = new Set(`${ENGLISH_COMMON_WORDS} ${FRENCH_COMMON_WORDS}`.split(' '));

type WordWeights = Map<string, number>;

interface Subject {
  article: Article;
  sourceCount: number;
  /** Positions of the articles about the same subject, this one included. */
  related: number[];
}

const titleWords = (article: Article): Set<string> => {
  const words =
    article
      .toSnapshot()
      .title.normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(
    words
      .filter((word) => word.length >= WORD_MIN_LENGTH && !COMMON_WORDS.has(word))
      .map((word) => word.slice(0, STEM_LENGTH)),
  );
};

const indexByWord = (titles: Set<string>[]): Map<string, number[]> => {
  const index = new Map<string, number[]>();
  titles.forEach((words, position) => {
    for (const word of words) index.set(word, [...(index.get(word) ?? []), position]);
  });
  return index;
};

/** The rarer a word, the more it tells about the subject. Dividing by the length makes long and short titles equal. */
const weighWords = ({ titles, index }: { titles: Set<string>[]; index: Map<string, number[]> }): WordWeights[] =>
  titles.map((words) => {
    const weights = [...words].map((word): [string, number] => [
      word,
      Math.log(1 + titles.length / (index.get(word)?.length ?? 1)),
    ]);
    const length = Math.hypot(...weights.map(([, weight]) => weight));
    return new Map(weights.map(([word, weight]) => [word, weight / length]));
  });

const findRelated = (titles: Set<string>[]): number[][] => {
  const index = indexByWord(titles);
  const weights = weighWords({ titles, index });
  return weights.map((words, position) => {
    const similarities = new Map<number, number>();
    for (const [word, weight] of words) {
      for (const other of index.get(word) ?? []) {
        const shared = weight * (weights[other]?.get(word) ?? 0);
        similarities.set(other, (similarities.get(other) ?? 0) + shared);
      }
    }
    const similar = [...similarities].filter(([, similarity]) => similarity >= SAME_SUBJECT_MIN_SIMILARITY);
    return [...new Set([position, ...similar.map(([other]) => other)])];
  });
};

const toSubjects = (articles: Article[]): Subject[] => {
  const sourceIds = articles.map((article) => article.toSnapshot().sourceId);
  const related = findRelated(articles.map(titleWords));
  return articles.map((article, position) => {
    const positions = related[position] ?? [position];
    return { article, related: positions, sourceCount: new Set(positions.map((other) => sourceIds[other])).size };
  });
};

const publicationTime = ({ article }: Subject): number => article.toSnapshot().publishedAt.getTime();

/** The subjects covered by the most sources, with one article for each. */
export const rankTopStories = (articles: Article[]): TopStory[] => {
  const ranked = toSubjects(articles).toSorted(
    (a, b) => b.sourceCount - a.sourceCount || publicationTime(b) - publicationTime(a),
  );

  const covered = new Set<number>();
  const stories: TopStory[] = [];
  for (const { article, sourceCount, related } of ranked) {
    if (stories.length === MAX_STORIES) break;
    if (related.some((position) => covered.has(position))) continue;
    stories.push({ article, sourceCount });
    for (const position of related) covered.add(position);
  }
  return stories;
};
