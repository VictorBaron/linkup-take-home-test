import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { completeTask, createTask, fetchTasks } from './tasks.api';

const TASKS_KEY = ['tasks'] as const;

const useInvalidateTasks = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: TASKS_KEY });
};

export const useTasks = () => useQuery({ queryKey: TASKS_KEY, queryFn: () => fetchTasks() });

export const useCreateTask = () => useMutation({ mutationFn: createTask, onSuccess: useInvalidateTasks() });

export const useCompleteTask = () => useMutation({ mutationFn: completeTask, onSettled: useInvalidateTasks() });
