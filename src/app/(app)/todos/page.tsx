import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/server";
import { getQueryClient } from "@/lib/query-client";
import { fetchTodoLists, todoListKeys } from "@/infrastructure/queries/todo-lists";
import { fetchTodoItems, todoItemKeys } from "@/infrastructure/queries/todo-items";
import {
  fetchMembers,
  memberKeys,
} from "@/infrastructure/queries/household-members";
import { TodosClient } from "./todos-client";

const TodosPage = async () => {
  const supabase = await createClient();
  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: todoListKeys.all,
      queryFn: () => fetchTodoLists(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: todoItemKeys.all,
      queryFn: () => fetchTodoItems(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: memberKeys.all,
      queryFn: () => fetchMembers(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TodosClient />
    </HydrationBoundary>
  );
};

export default TodosPage;
