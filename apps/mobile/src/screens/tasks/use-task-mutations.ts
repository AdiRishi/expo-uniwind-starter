import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Task } from "@repo/contracts";

import { useTRPC } from "@/lib/trpc";

/**
 * Optimistic task mutations backed by the `tasks.list` query cache.
 * Each mutation updates the cached list immediately and invalidates on settle
 * so server state replaces or rolls back the optimistic change.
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

  const updateTask = useMutation(
    trpc.tasks.update.mutationOptions({
      onMutate: ({ id, title, notes, priority }) =>
        updateList((list) =>
          list.map((task) =>
            task.id === id
              ? {
                  ...task,
                  ...(title !== undefined ? { title } : {}),
                  ...(notes !== undefined ? { notes } : {}),
                  ...(priority !== undefined ? { priority } : {}),
                }
              : task,
          ),
        ),
      onSettled: refetchTasks,
    }),
  );

  const removeTask = useMutation(
    trpc.tasks.remove.mutationOptions({
      onSettled: refetchTasks,
    }),
  );

  const clearCompleted = useMutation(
    trpc.tasks.clearCompleted.mutationOptions({
      onMutate: () => updateList((list) => list.filter((task) => !task.completed)),
      onSettled: refetchTasks,
    }),
  );

  return { toggleTask, updateTask, removeTask, clearCompleted };
}
