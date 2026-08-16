import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/server";
import { getQueryClient } from "@/lib/query-client";
import { fetchIncome, incomeKeys } from "@/infrastructure/queries/income";
import { fetchBills, billKeys } from "@/infrastructure/queries/bills";
import {
  fetchTransactions,
  transactionKeys,
} from "@/infrastructure/queries/transactions";
import {
  fetchCategories,
  categoryKeys,
} from "@/infrastructure/queries/categories";
import {
  fetchMembers,
  memberKeys,
} from "@/infrastructure/queries/household-members";
import {
  fetchTodoLists,
  todoListKeys,
} from "@/infrastructure/queries/todo-lists";
import {
  fetchTodoItems,
  todoItemKeys,
} from "@/infrastructure/queries/todo-items";
import { DashboardClient } from "./dashboard-client";

const DashboardPage = async () => {
  const supabase = await createClient();
  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: incomeKeys.all,
      queryFn: () => fetchIncome(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: billKeys.all,
      queryFn: () => fetchBills(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: transactionKeys.all,
      queryFn: () => fetchTransactions(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: categoryKeys.all,
      queryFn: () => fetchCategories(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: memberKeys.all,
      queryFn: () => fetchMembers(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: todoListKeys.all,
      queryFn: () => fetchTodoLists(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: todoItemKeys.all,
      queryFn: () => fetchTodoItems(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DashboardClient />
    </HydrationBoundary>
  );
};

export default DashboardPage;
