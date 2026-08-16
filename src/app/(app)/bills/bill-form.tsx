"use client";

import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import type { BillFrequency, BillRow, CategoryRow } from "./types";
import { useCreateBill } from "@/infrastructure/hooks/use-create-bill";
import { useUpdateBill } from "@/infrastructure/hooks/use-update-bill";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

const NONE = "none";

// due_day is clamped to each month's actual last day (bill-schedule.ts), so
// 31 always lands on the last day whether that's the 28th, 30th, or 31st —
// no separate sentinel needed, just a friendlier UI for picking it.
const LAST_DAY_OF_MONTH = 31;

const frequencyItems: Record<BillFrequency, string> = {
  monthly: "Monthly",
  yearly: "Yearly",
  one_off: "One-off",
};

const formSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(200),
    categoryId: z.string().min(1),
    amount: z.number().positive("Enter an amount greater than 0"),
    frequency: z.enum(["monthly", "yearly", "one_off"]),
    dueDay: z.number().int().min(1).max(31).optional(),
    useLastDayOfMonth: z.boolean(),
    dueDate: z.string().optional(),
  })
  .refine(
    (data) =>
      data.frequency !== "monthly" || data.useLastDayOfMonth || !!data.dueDay,
    { message: "Choose a day of month", path: ["dueDay"] },
  )
  .refine((data) => data.frequency === "monthly" || !!data.dueDate, {
    message: "Choose a due date",
    path: ["dueDate"],
  });

type FormValues = z.infer<typeof formSchema>;

const todayIso = () => new Date().toISOString().slice(0, 10);

export const BillFormDialog = ({
  open,
  onOpenChange,
  categories,
  bill,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryRow[];
  bill: BillRow | null;
  onSaved: () => void;
}) => {
  const isEdit = !!bill;

  const { mutateAsync: createBill, isPending: isCreating } = useCreateBill();
  const { mutateAsync: updateBill, isPending: isUpdating } = useUpdateBill();
  const isPending = isCreating || isUpdating;

  const categoryItems = {
    [NONE]: "Uncategorized",
    ...Object.fromEntries(
      categories.map((category) => [
        category.id,
        category.is_archived ? `${category.name} (archived)` : category.name,
      ]),
    ),
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      categoryId: NONE,
      amount: 0,
      frequency: "monthly",
      dueDay: 1,
      useLastDayOfMonth: false,
      dueDate: todayIso(),
    },
  });
  const {
    control,
    register,
    handleSubmit,
    reset,
    clearErrors,
    setError,
    formState: { errors },
  } = form;

  const frequency = useWatch({ control, name: "frequency" });
  const useLastDayOfMonth = useWatch({ control, name: "useLastDayOfMonth" });

  useEffect(() => {
    if (!open) return;

    clearErrors();
    if (bill) {
      reset({
        name: bill.name,
        categoryId: bill.category_id ?? NONE,
        amount: Number(bill.amount),
        frequency: bill.frequency,
        dueDay: bill.due_day ?? 1,
        useLastDayOfMonth: bill.due_day === LAST_DAY_OF_MONTH,
        dueDate: bill.due_date ?? todayIso(),
      });
    } else {
      reset({
        name: "",
        categoryId: NONE,
        amount: 0,
        frequency: "monthly",
        dueDay: 1,
        useLastDayOfMonth: false,
        dueDate: todayIso(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bill]);

  const onSubmit = async (values: FormValues) => {
    const input = {
      name: values.name,
      categoryId: values.categoryId === NONE ? null : values.categoryId,
      amount: values.amount,
      frequency: values.frequency,
      dueDay:
        values.frequency === "monthly"
          ? values.useLastDayOfMonth
            ? LAST_DAY_OF_MONTH
            : (values.dueDay ?? null)
          : null,
      dueDate: values.frequency === "monthly" ? null : (values.dueDate ?? null),
    };

    const result = isEdit
      ? await updateBill({ id: bill!.id, input })
      : await createBill(input);

    if (result.error) {
      setError("root", { message: result.error });
      return;
    }

    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit bill" : "Add bill"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this bill."
              : "Log a recurring or one-off bill."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          {errors.root && (
            <Alert variant="destructive">
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="e.g. Council tax"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Select
                  items={categoryItems}
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Uncategorized</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.is_archived
                          ? `${category.name} (archived)`
                          : category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (GBP)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                {...register("amount", { valueAsNumber: true })}
              />
              {errors.amount && (
                <p className="text-sm text-destructive">
                  {errors.amount.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Controller
                control={control}
                name="frequency"
                render={({ field }) => (
                  <Select
                    items={frequencyItems}
                    value={field.value}
                    onValueChange={(value) =>
                      field.onChange(value ?? "monthly")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(frequencyItems).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
          {frequency === "monthly" ? (
            <div className="space-y-2">
              <Label htmlFor="dueDay">Due day of month</Label>
              <Input
                id="dueDay"
                type="number"
                step="1"
                min="1"
                max="31"
                disabled={useLastDayOfMonth}
                {...register("dueDay", { valueAsNumber: true })}
              />
              {errors.dueDay && (
                <p className="text-sm text-destructive">
                  {errors.dueDay.message}
                </p>
              )}
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Controller
                  control={control}
                  name="useLastDayOfMonth"
                  render={({ field }) => (
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked) =>
                        field.onChange(checked === true)
                      }
                    />
                  )}
                />
                Due on the last day of the month
              </label>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due date</Label>
              <Input id="dueDate" type="date" {...register("dueDate")} />
              {errors.dueDate && (
                <p className="text-sm text-destructive">
                  {errors.dueDate.message}
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Add bill"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
