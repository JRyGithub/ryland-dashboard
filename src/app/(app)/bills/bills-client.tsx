"use client";

import { useMemo, useState } from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { BillFormDialog } from "./bill-form";
import { nextDueDate, isPaidThisPeriod } from "./bill-schedule";
import { getCategoryColor } from "@/lib/category-colors";
import type { BillRow } from "./types";
import { useGetBills } from "@/infrastructure/hooks/use-get-bills";
import { useGetCategories } from "@/infrastructure/hooks/use-get-categories";
import { useDeleteBill } from "@/infrastructure/hooks/use-delete-bill";
import { useSetBillPaid } from "@/infrastructure/hooks/use-set-bill-paid";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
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
import { cn } from "@/lib/utils";

const frequencyLabels = {
  monthly: "Monthly",
  yearly: "Yearly",
  one_off: "One-off",
} as const;

const DUE_SOON_DAYS = 7;

const daysUntil = (dateIso: string, today: Date) => {
  const due = new Date(`${dateIso}T00:00:00`);
  const diffMs = due.getTime() - new Date(today.toDateString()).getTime();
  return Math.round(diffMs / 86_400_000);
};

export const BillsClient = () => {
  const { data: categories = [] } = useGetCategories();
  const { data: bills = [] } = useGetBills();
  const {
    mutate: deleteBill,
    isPending: isDeleting,
    variables: deletingId,
  } = useDeleteBill();
  const { mutate: setBillPaid, isPending: isTogglingPaid, variables: togglingVars } =
    useSetBillPaid();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<BillRow | null>(null);

  const categoriesById = useMemo(
    () =>
      new Map(
        categories.map((category, index) => [
          category.id,
          { category, index },
        ]),
      ),
    [categories],
  );

  const today = useMemo(() => new Date(), []);

  const rows = useMemo(() => {
    return bills
      .map((bill) => {
        const dueOn = nextDueDate(
          { frequency: bill.frequency, dueDay: bill.due_day, dueDate: bill.due_date },
          today,
        );
        const paid = isPaidThisPeriod(bill.frequency, bill.last_paid_on, today);
        return { bill, dueOn, paid };
      })
      .sort((a, b) => (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999"));
  }, [bills, today]);

  const outstandingTotal = rows.reduce(
    (sum, row) => (row.paid ? sum : sum + Number(row.bill.amount)),
    0,
  );

  const openAddDialog = () => {
    setEditingBill(null);
    setDialogOpen(true);
  };

  const openEditDialog = (bill: BillRow) => {
    setEditingBill(bill);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Bills</h1>
          <p className="text-sm text-muted-foreground">
            Recurring and one-off bills, sorted by next due date.
          </p>
        </div>
        <Button onClick={openAddDialog}>
          <PlusIcon data-icon="inline-start" />
          Add bill
        </Button>
      </div>
      <Card>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No bills yet — add one to start tracking due dates.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-0">Paid</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead>Next due</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ bill, dueOn, paid }) => {
                  const categoryEntry = bill.category_id
                    ? categoriesById.get(bill.category_id)
                    : undefined;
                  const daysAway = dueOn ? daysUntil(dueOn, today) : null;
                  const overdue = !paid && daysAway !== null && daysAway < 0;
                  const dueSoon =
                    !paid &&
                    daysAway !== null &&
                    daysAway >= 0 &&
                    daysAway <= DUE_SOON_DAYS;
                  const isTogglingThisBill =
                    isTogglingPaid && togglingVars?.id === bill.id;
                  return (
                    <TableRow key={bill.id}>
                      <TableCell>
                        <Checkbox
                          checked={paid}
                          disabled={isTogglingThisBill}
                          onCheckedChange={(checked) =>
                            setBillPaid({ id: bill.id, isPaid: checked === true })
                          }
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        {bill.name}
                      </TableCell>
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
                        {frequencyLabels[bill.frequency]}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              overdue && "font-medium text-destructive",
                            )}
                          >
                            {dueOn ?? "—"}
                          </span>
                          {overdue && (
                            <Badge variant="destructive">Overdue</Badge>
                          )}
                          {dueSoon && (
                            <Badge variant="secondary">Due soon</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(bill.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditDialog(bill)}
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
                                  Delete this bill?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This can&apos;t be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteBill(bill.id)}
                                  disabled={isDeleting && deletingId === bill.id}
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
                  <TableCell colSpan={5} className="text-right font-medium">
                    Outstanding this period
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(outstandingTotal)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </CardContent>
      </Card>
      <BillFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categories={categories}
        bill={editingBill}
        onSaved={() => setDialogOpen(false)}
      />
    </div>
  );
};
