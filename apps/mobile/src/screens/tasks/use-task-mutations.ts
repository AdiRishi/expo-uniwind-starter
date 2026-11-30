import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Task } from "@repo/contracts";

import { useTRPC } from "@/lib/trpc";

/**
 * Task mutations that change the cached `tasks.list` before the server
 * answers, so the screen responds at once. The refetch afterwards replaces the
 * list with the server's, which also undoes a change that failed.
 */
export function useTaskMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const listKey = trpc.tasks.list.queryKey();

  const updateList = async (update: (list: ReadonlyArray<Task>) => ReadonlyArray<Task>) => {
    await queryClient.cancelQueries({ queryKey: listKey });
    queryClient.setQueryData(listKey, (list) => list && update(list));
  };
  const refetchTasks = () => queryClient.invalidateQueries({ queryKey: listKey });

  const toggleTask = useMutation(
    trpc.tasks.toggle.mutationOptions({
      onMutate: ({ id }) =>
        updateList((list) => list.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task))),
      onSettled: refetchTasks,
    }),
  );

  const removeTask = useMutation(
    trpc.tasks.remove.mutationOptions({
      onMutate: ({ id }) => updateList((list) => list.filter((task) => task.id !== id)),
      onSettled: refetchTasks,
    }),
  );

  const clearCompleted = useMutation(
    trpc.tasks.clearCompleted.mutationOptions({
      onMutate: () => updateList((list) => list.filter((task) => !task.completed)),
      onSettled: refetchTasks,
    }),
  );

  return { toggleTask, removeTask, clearCompleted };
}
