import type { IndexStatusDto } from '@repo/contracts';
import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render-with-providers';
import { server } from '@/test/server';
import { IndexStatusWidget } from './IndexStatusWidget';

const EMPTY: IndexStatusDto = { isCollecting: false, articleCount: 0, sourceCount: 0, lastCollectedAt: null };

const givenStatuses = (...statuses: IndexStatusDto[]): void => {
  const remaining = [...statuses];
  server.use(
    http.get('*/v1/index-status', () => HttpResponse.json(remaining.length > 1 ? remaining.shift() : remaining[0])),
  );
};

const aFilledIndex = (): IndexStatusDto => ({
  isCollecting: false,
  articleCount: 1284,
  sourceCount: 28,
  lastCollectedAt: new Date(Date.now() - 4 * 60_000).toISOString(),
});

describe('IndexStatusWidget', () => {
  it('should show the size and age of the index', async () => {
    givenStatuses(aFilledIndex());

    renderWithProviders(<IndexStatusWidget />);

    expect(await screen.findByText('1,284 articles · 28 outlets · updated 4 min ago')).toBeVisible();
  });

  it('should say that nothing was collected when the index is empty', async () => {
    givenStatuses(EMPTY);

    renderWithProviders(<IndexStatusWidget />);

    expect(await screen.findByText('No articles collected yet')).toBeVisible();
  });

  it('should update by itself once the first collection ends', async () => {
    givenStatuses({ ...EMPTY, isCollecting: true }, aFilledIndex());

    renderWithProviders(<IndexStatusWidget />);

    expect(await screen.findByText('Collecting the first articles…')).toBeVisible();
    expect(await screen.findByText(/1,284 articles/, {}, { timeout: 4_000 })).toBeVisible();
  });

  it('should say when the index status is unavailable', async () => {
    server.use(http.get('*/v1/index-status', () => HttpResponse.json(null, { status: 500 })));

    renderWithProviders(<IndexStatusWidget />);

    expect(await screen.findByText('Index status unavailable')).toBeVisible();
  });
});
