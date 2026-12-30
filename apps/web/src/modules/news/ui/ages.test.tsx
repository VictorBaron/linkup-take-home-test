import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { anArticle } from '../news.fixture';
import { ArticleMeta } from './ArticleMeta';
import { IndexStatusLine } from './IndexStatusLine';

const NOON = '2026-01-10T12:00:00.000Z';

const waitMinutes = (minutes: number): void =>
  act(() => {
    vi.advanceTimersByTime(minutes * 60_000);
  });

describe('ages', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-01-10T12:09:00.000Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should keep the age of the index up to date while the page stays open', () => {
    const status = { isCollecting: false, articleCount: 1284, sourceCount: 28, lastCollectedAt: NOON };
    render(<IndexStatusLine status={status} />);
    expect(screen.getByText(/updated 9 min ago/)).toBeVisible();

    waitMinutes(2);

    expect(screen.getByText(/updated 11 min ago/)).toBeVisible();
  });

  it('should keep the age of an article up to date while the page stays open', () => {
    render(<ArticleMeta article={anArticle({ publishedAt: NOON })} />);
    expect(screen.getByText('9 min ago')).toBeVisible();

    waitMinutes(51);

    expect(screen.getByText('1 h ago')).toBeVisible();
  });
});
