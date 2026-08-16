"use client";

import { useMemo, useState } from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { IncomeFormDialog } from "./income-form";
import type { IncomeRow } from "./types";
import { useGetIncome } from "@/infrastructure/hooks/use-get-income";
import { useGetHouseholdMembers } from "@/infrastructure/hooks/use-get-household-members";
import { useDeleteIncome } from "@/infrastructure/hooks/use-delete-income";
import { formatCurrency, monthName } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

const sum = (rows: IncomeRow[]) =>
  rows.reduce((total, row) => total + Number(row.amount), 0);

export const IncomeClient = () => {
  const { data: members = [] } = useGetHouseholdMembers();
  const { data: income = [] } = useGetIncome();
  const {
    mutate: deleteIncome,
    isPending: isDeleting,
    variables: deletingId,
  } = useDeleteIncome();

  const [personFilter, setPersonFilter] = useState<string>(ALL);
  const [yearFilter, setYearFilter] = useState<string>(ALL);
  const [monthFilter, setMonthFilter] = useState<string>(ALL);
  const [view, setView] = useState<"joint" | "per-person">("joint");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<IncomeRow | null>(null);

  const membersById = useMemo(
    () => new Map(members.map((member) => [member.user_id, member])),
    [members],
  );

  const years = useMemo(() => {
    const set = new Set(income.map((row) => row.received_on.slice(0, 4)));
    set.add(String(new Date().getFullYear()));
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [income]);

  const yearItems = useMemo(
    () => ({
      [ALL]: "All years",
      ...Object.fromEntries(years.map((year) => [year, year])),
    }),
    [years],
  );

  const monthItems = useMemo(
    () => ({
      [ALL]: "All months",
      ...Object.fromEntries(
        Array.from({ length: 12 }, (_, i) => i + 1).map((month) => [
          String(month).padStart(2, "0"),
          monthName(month),
        ]),
      ),
    }),
    [],
  );

  const personItems = useMemo(
    () => ({
      [ALL]: "Everyone",
      ...Object.fromEntries(
        members.map((member) => [member.user_id, member.display_name]),
      ),
    }),
    [members],
  );

  const periodFiltered = useMemo(() => {
    return income.filter((row) => {
      if (yearFilter !== ALL && row.received_on.slice(0, 4) !== yearFilter) {
        return false;
      }
      if (monthFilter !== ALL && row.received_on.slice(5, 7) !== monthFilter) {
        return false;
      }
      return true;
    });
  }, [income, yearFilter, monthFilter]);

  const tableRows = useMemo(() => {
    return periodFiltered
      .filter((row) => personFilter === ALL || row.user_id === personFilter)
      .sort((a, b) => b.received_on.localeCompare(a.received_on));
  }, [periodFiltered, personFilter]);

  // Wage amount = annual salary, before tax (see income-form.tsx). It's an
  // ongoing rate, not a per-month payment, so cashflow uses each person's
  // most recent wage entry / 12 regardless of the year/month filter — the
  // filter only narrows which "other" (one-off) entries count.
  const monthlyWageByPerson = useMemo(() => {
    const latestWageRows = [...income]
      .filter((row) => row.kind === "wage")
      .sort((a, b) => b.received_on.localeCompare(a.received_on));

    const map = new Map<string, number>();
    for (const row of latestWageRows) {
      if (!map.has(row.user_id)) {
        map.set(row.user_id, Number(row.amount) / 12);
      }
    }
    return map;
  }, [income]);

  const otherFiltered = useMemo(
    () => periodFiltered.filter((row) => row.kind === "other"),
    [periodFiltered],
  );

  const wageTotal = members.reduce(
    (total, member) => total + (monthlyWageByPerson.get(member.user_id) ?? 0),
    0,
  );
  const otherTotal = sum(otherFiltered);
  const jointTotal = wageTotal + otherTotal;

  const openAddDialog = () => {
    setEditingIncome(null);
    setDialogOpen(true);
  };

  const openEditDialog = (row: IncomeRow) => {
    setEditingIncome(row);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Income</h1>
          <p className="text-sm text-muted-foreground">
            Wage entries and one-off income, per person and joint.
          </p>
        </div>
        <Button onClick={openAddDialog}>
          <PlusIcon data-icon="inline-start" />
          Add income
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Select
          items={yearItems}
          value={yearFilter}
          onValueChange={(value) => setYearFilter(value ?? ALL)}
        >
          <SelectTrigger size="sm">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All years</SelectItem>
            {years.map((year) => (
              <SelectItem key={year} value={year}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={monthItems}
          value={monthFilter}
          onValueChange={(value) => setMonthFilter(value ?? ALL)}
        >
          <SelectTrigger size="sm">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All months</SelectItem>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
              <SelectItem key={month} value={String(month).padStart(2, "0")}>
                {monthName(month)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={personItems}
          value={personFilter}
          onValueChange={(value) => setPersonFilter(value ?? ALL)}
        >
          <SelectTrigger size="sm">
            <SelectValue placeholder="Person" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Everyone</SelectItem>
            {members.map((member) => (
              <SelectItem key={member.user_id} value={member.user_id}>
                {member.display_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-4">
        <Tabs
          value={view}
          onValueChange={(value) => setView(value as typeof view)}
        >
          <TabsList>
            <TabsTrigger value="joint">Joint</TabsTrigger>
            <TabsTrigger value="per-person">Per-person</TabsTrigger>
          </TabsList>
        </Tabs>
        {view === "joint" ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Household total</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-8">
              <div>
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="text-2xl font-semibold">
                  {formatCurrency(jointTotal)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Wage (monthly)</p>
                <p className="text-2xl font-semibold">
                  {formatCurrency(wageTotal)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Other</p>
                <p className="text-2xl font-semibold">
                  {formatCurrency(otherTotal)}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {members.map((member) => {
              const wage = monthlyWageByPerson.get(member.user_id) ?? 0;
              const other = sum(
                otherFiltered.filter((row) => row.user_id === member.user_id),
              );
              return (
                <Card key={member.user_id}>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {member.display_name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-8">
                    <div>
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(wage + other)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Wage (monthly)</p>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(wage)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Other</p>
                      <p className="text-2xl font-semibold">
                        {formatCurrency(other)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
      <Card>
        <CardContent className="p-0">
          {tableRows.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No income entries match these filters.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Person</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead>Label</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.received_on}</TableCell>
                    <TableCell>
                      {membersById.get(row.user_id)?.display_name ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={row.kind === "wage" ? "default" : "secondary"}
                        className="capitalize"
                      >
                        {row.kind}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.label || "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(row.amount)}
                      {row.kind === "wage" && (
                        <div className="text-xs font-normal text-muted-foreground">
                          {formatCurrency(Number(row.amount) / 12)}/mo
                        </div>
                      )}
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
                                Delete this income entry?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This can&apos;t be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteIncome(row.id)}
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
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <IncomeFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        members={members}
        income={editingIncome}
        onSaved={() => setDialogOpen(false)}
      />
    </div>
  );
};
