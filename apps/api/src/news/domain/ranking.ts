/**
 * relevance = text score × freshness
 * freshness = floor + (1 - floor) × 0.5 ^ (age / half-life)
 *
 * With these values an article that is four days old needs a text score about 1.8 times higher to beat a new one:
 * a clear gap in relevance wins, otherwise the newer article does.
 */
export const RANKING = {
  titleWeight: 1,
  excerptWeight: 0.4,
  freshnessFloor: 0.4,
  freshnessHalfLifeHours: 48,
  /** "Latest" ignores articles scoring under this share of the best text score: they only mention the topic. */
  latestMinScoreRatio: 0.5,
} as const;
