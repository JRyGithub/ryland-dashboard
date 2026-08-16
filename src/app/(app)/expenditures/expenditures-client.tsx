"use client";

import { useMemo, useState } from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { TransactionFormDialog } from "./transaction-form";
import { CategoryManager } from "./category-manager";
import { CategoryBreakdownChart } from "./category-breakdown-chart";
import { getCategoryColor } from "@/lib/category-colors";
import type { TransactionRow } from "./types";
import { useGetTransactions } from "@/infrastructure/hooks/use-get-transactions";
import { useGetCategories } from "@/infrastructure/hooks/use-get-categories";
import { useGetHouseholdMembers } from "@/infrastructure/hooks/use-get-household-members";
import { useDeleteTransaction } from "@/infrastructure/hooks/use-delete-transaction";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const ALL = "all";

export const ExpendituresClient = () => {
  const { data: categories = [] } = useGetCategories();
  const { data: transactions = [] } = useGetTransactions();
  const { data: members = [] } = useGetHouseholdMembers();
  const {
    mutate: deleteTransaction,
    isPending: isDeleting,
    variables: deletingId,
  } = useDeleteTransaction();

  const [categoryFilter, setCategoryFilter] = useState<string>(ALL);
  const [fromFilter, setFromFilter] = useState("");
  const [toFilter, setToFilter] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<TransactionRow | null>(null);

  const membersById = useMemo(
    () => new Map(members.map((member) => [member.user_id, member])),
    [members],
  );

  const categoriesById = useMemo(
    () => new Map(categories.map((category, index) => [category.id, { category, index }])),
    [categories],
  );

  const categoryItems = useMemo(
    () => ({
      [ALL]: "All categories",
      ...Object.fromEntries(
        categories.map((category) => [category.id, category.name]),
      ),
    }),
    [categories],
  );

  const filtered = useMemo(() => {
    return transactions
      .filter((row) => {
        if (categoryFilter !== ALL && row.category_id !== categoryFilter) {
          return false;
        }
        if (fromFilter && row.occurred_on < fromFilter) {
          return false;
        }
        if (toFilter && row.occurred_on > toFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));
  }, [transactions, categoryFilter, fromFilter, toFilter]);

  const total = filtered.reduce((sum, row) => sum + Number(row.amount), 0);

  const openAddDialog = () => {
    setEditingTransaction(null);
    setDialogOpen(true);
  };

  const openEditDialog = (row: TransactionRow) => {
    setEditingTransaction(row);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Expenditures</h1>
          <p className="text-sm text-muted-foreground">
            Household transactions, filterable by date range and category.
          </p>
        </div>
        <Button onClick={openAddDialog}>
          <PlusIcon data-icon="inline-start" />
          Add transaction
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="from" className="text-xs text-muted-foreground">
            From
          </Label>
          <Input
            id="from"
            type="date"
            className="h-8 w-36"
            value={fromFilter}
            onChange={(event) => setFromFilter(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to" className="text-xs text-muted-foreground">
            To
          </Label>
          <Input
            id="to"
            type="date"
            className="h-8 w-36"
            value={toFilter}
            onChange={(event) => setToFilter(event.target.value)}
          />
        </div>
        <Select
          items={categoryItems}
          value={categoryFilter}
          onValueChange={(value) => setCategoryFilter(value ?? ALL)}
        >
          <SelectTrigger size="sm">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(fromFilter || toFilter || categoryFilter !== ALL) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFromFilter("");
              setToFilter("");
              setCategoryFilter(ALL);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
      <CategoryBreakdownChart transactions={filtered} categories={categories} />
      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No transactions match these filters.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Logged by</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((row) => {
                  const categoryEntry = row.category_id
                    ? categoriesById.get(row.category_id)
                    : undefined;
                  return (
                    <TableRow key={row.id}>
                      <TableCell>{row.occurred_on}</TableCell>
                      <TableCell>
                        {categoryEntry ? (
                          <Badge
                            variant="secondary"
                            className="gap-1.5"
                            style={{
                              borderColor: getCategoryColor(
                                categoryEntry.category.color,
                                categoryEntry.index,
                              ),
                            }}
                          >
                            <span
                              className="size-2 rounded-full"
                              style={{
                                backgroundColor: getCategoryColor(
                                  categoryEntry.category.color,
                                  categoryEntry.index,
                                ),
                              }}
                            />
                            {categoryEntry.category.name}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">
                            Uncategorized
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {row.description || "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {(row.created_by &&
                          membersById.get(row.created_by)?.display_name) ??
                          "—"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(row.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditDialog(row)}
                          >
                            <PencilIcon />
                            <span className="sr-only">Edit</span>
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger
                              render={<Button variant="ghost" size="icon-sm" />}
                            >
                              <Trash2Icon />
                              <span className="sr-only">Delete</span>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Delete this transaction?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This can&apos;t be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteTransaction(row.id)}
                                  disabled={isDeleting && deletingId === row.id}
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={4} className="text-right font-medium">
                    Total
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(total)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </CardContent>
      </Card>
      <CategoryManager categories={categories} />
      <TransactionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categories={categories}
        transaction={editingTransaction}
        onSaved={() => setDialogOpen(false)}
      />
    </div>
  );
};
