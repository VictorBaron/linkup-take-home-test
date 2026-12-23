import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type RenderResult, render } from '@testing-library/react';
import { type PropsWithChildren, type ReactElement, useState } from 'react';

export function TestQueryProvider({ children }: PropsWithChildren) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

export const renderWithProviders = (element: ReactElement): RenderResult =>
  render(<TestQueryProvider>{element}</TestQueryProvider>);
