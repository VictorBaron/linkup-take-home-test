import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { TasksPage } from '@/pages/TasksPage';

const queryClient = new QueryClient();

const router = createBrowserRouter([{ path: '/', element: <TasksPage /> }]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
