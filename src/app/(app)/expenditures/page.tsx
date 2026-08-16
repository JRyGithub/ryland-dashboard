import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/server";
import { getQueryClient } from "@/lib/query-client";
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
import { ExpendituresClient } from "./expenditures-client";

const ExpendituresPage = async () => {
  const supabase = await createClient();
  const queryClient = getQueryClient();

  await Promise.all([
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
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ExpendituresClient />
    </HydrationBoundary>
  );
};

export default ExpendituresPage;
