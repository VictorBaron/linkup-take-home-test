import { Outlet, type RouteObject, ScrollRestoration } from 'react-router';
import { HomePage } from '@/pages/HomePage';
import { SearchPage } from '@/pages/SearchPage';

function Root() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

export const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/search', element: <SearchPage /> },
    ],
  },
];
