import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/server";
import { getQueryClient } from "@/lib/query-client";
import { fetchIncome, incomeKeys } from "@/infrastructure/queries/income";
import {
  fetchMembers,
  memberKeys,
} from "@/infrastructure/queries/household-members";
import { IncomeClient } from "./income-client";

const IncomePage = async () => {
  const supabase = await createClient();
  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: incomeKeys.all,
      queryFn: () => fetchIncome(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: memberKeys.all,
      queryFn: () => fetchMembers(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <IncomeClient />
    </HydrationBoundary>
  );
};

export default IncomePage;
