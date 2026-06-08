import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { ITask } from '../types';

interface MoveTaskParams {
  taskId: string;
  projectId: string;
  toStatus: 'Todo' | 'In Progress' | 'In Review' | 'Done';
  toOrder: number;
}

export const useOptimisticTasks = (projectId: string) => {
  const queryClient = useQueryClient();

  const moveTaskMutation = useMutation<
    any, // Response data type
    Error, // Error type
    MoveTaskParams, // Variables type
    { previousTasks: ITask[] | undefined } // Context type (snapshot)
  >({
    mutationFn: async ({ taskId, toStatus, toOrder }: MoveTaskParams) => {
      // Put request to backend move task endpoint
      const { data } = await axios.put(`/api/projects/${projectId}/tasks/${taskId}/move`, {
        status: toStatus,
        order: toOrder,
      });
      return data;
    },
    // Perform optimistic updates before executing backend query
    onMutate: async (newMove: MoveTaskParams) => {
      const queryKey = ['tasks', projectId];

      // Cancel outgoing refetches to prevent incoming network data overwriting our local changes
      await queryClient.cancelQueries({ queryKey });

      // Snapshot the current cache value
      const previousTasks = queryClient.getQueryData<ITask[]>(queryKey);

      // Perform the local optimistic update
      if (previousTasks) {
        const updatedTasks = [...previousTasks];
        const taskIndex = updatedTasks.findIndex((t) => t._id === newMove.taskId);

        if (taskIndex !== -1) {
          const targetTask = { ...updatedTasks[taskIndex] };
          const fromStatus = targetTask.status;
          const fromOrder = targetTask.order;

          // Mutate the target task
          targetTask.status = newMove.toStatus;
          targetTask.order = newMove.toOrder;
          updatedTasks[taskIndex] = targetTask;

          // Re-index remaining task orders based on movement type
          if (fromStatus !== newMove.toStatus) {
            // Moved to a different column
            updatedTasks.forEach((t) => {
              if (t._id !== targetTask._id) {
                // Decrement items in the old column that were below the moved task
                if (t.status === fromStatus && t.order > fromOrder) {
                  t.order -= 1;
                }
                // Increment items in the new column that are at or below the destination order
                if (t.status === newMove.toStatus && t.order >= newMove.toOrder) {
                  t.order += 1;
                }
              }
            });
          } else {
            // Moved within the same column
            updatedTasks.forEach((t) => {
              if (t._id !== targetTask._id && t.status === fromStatus) {
                if (fromOrder < newMove.toOrder) {
                  // Dragged down
                  if (t.order > fromOrder && t.order <= newMove.toOrder) {
                    t.order -= 1;
                  }
                } else {
                  // Dragged up
                  if (t.order >= newMove.toOrder && t.order < fromOrder) {
                    t.order += 1;
                  }
                }
              }
            });
          }

          // Sort the state list so components map them in correct order
          updatedTasks.sort((a, b) => a.order - b.order);

          // Update cache with the new optimistic list
          queryClient.setQueryData<ITask[]>(queryKey, updatedTasks);
        }
      }

      // Return context containing previous tasks for rollback
      return { previousTasks };
    },
    // Rollback to previous state if backend responds with an error
    onError: (err, newMove, context) => {
      console.error('Task move failed, rolling back UI state:', err);
      if (context?.previousTasks) {
        queryClient.setQueryData(['tasks', projectId], context.previousTasks);
      }
    },
    // Refetch the true state from the backend once finished to reconcile any sync variations
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
    },
  });

  return {
    moveTask: moveTaskMutation.mutate,
    isLoading: moveTaskMutation.isPending,
    error: moveTaskMutation.error,
  };
};

export default useOptimisticTasks;
