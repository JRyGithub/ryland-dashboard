import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/server";
import { getQueryClient } from "@/lib/query-client";
import { fetchBills, billKeys } from "@/infrastructure/queries/bills";
import {
  fetchCategories,
  categoryKeys,
} from "@/infrastructure/queries/categories";
import { BillsClient } from "./bills-client";

const BillsPage = async () => {
  const supabase = await createClient();
  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: billKeys.all,
      queryFn: () => fetchBills(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: categoryKeys.all,
      queryFn: () => fetchCategories(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <BillsClient />
    </HydrationBoundary>
  );
};

export default BillsPage;
