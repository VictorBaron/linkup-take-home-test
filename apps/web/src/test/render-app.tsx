import { type RenderResult, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '@/app/routes';
import { TestQueryProvider } from './render-with-providers';

interface RenderedApp extends RenderResult {
  currentUrl: () => string;
}

export const renderApp = ({ route }: { route: string }): RenderedApp => {
  const router = createMemoryRouter(routes, { initialEntries: [route] });
  const result = render(
    <TestQueryProvider>
      <RouterProvider router={router} />
    </TestQueryProvider>,
  );
  return { ...result, currentUrl: () => `${router.state.location.pathname}${router.state.location.search}` };
};
