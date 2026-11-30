import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Task } from "@repo/contracts";

import { useTRPC } from "@/lib/trpc";

/**
 * Task mutations that change the cached `tasks.list` before the server
 * answers, so the screen responds at once. A failed mutation restores the
 * previous list, and every mutation refetches the list once it settles.
 */
export function useTaskMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const listKey = trpc.tasks.list.queryKey();

  const updateList = async (update: (list: ReadonlyArray<Task>) => ReadonlyArray<Task>) => {
    await queryClient.cancelQueries({ queryKey: listKey });
    const previous = queryClient.getQueryData(listKey);
    queryClient.setQueryData(listKey, (list) => list && update(list));
    return previous;
  };
  const refetchTasks = () => queryClient.invalidateQueries({ queryKey: listKey });

  const toggleTask = useMutation(
    trpc.tasks.toggle.mutationOptions({
      onMutate: ({ id }) =>
        updateList((list) => list.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task))),
      onError: (_error, _input, previous) => queryClient.setQueryData(listKey, previous),
      onSettled: refetchTasks,
    }),
  );

  const removeTask = useMutation(
    trpc.tasks.remove.mutationOptions({
      onMutate: ({ id }) => updateList((list) => list.filter((task) => task.id !== id)),
      onError: (_error, _input, previous) => queryClient.setQueryData(listKey, previous),
      onSettled: refetchTasks,
    }),
  );

  const clearCompleted = useMutation(
    trpc.tasks.clearCompleted.mutationOptions({
      onMutate: () => updateList((list) => list.filter((task) => !task.completed)),
      onError: (_error, _input, previous) => queryClient.setQueryData(listKey, previous),
      onSettled: refetchTasks,
    }),
  );

  return { toggleTask, removeTask, clearCompleted };
}
