"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import type { CategoryRow, TransactionRow } from "./types";
import { useCreateTransaction } from "@/infrastructure/hooks/use-create-transaction";
import { useUpdateTransaction } from "@/infrastructure/hooks/use-update-transaction";
import { Button } from "@/components/ui/button";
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

const formSchema = z.object({
  categoryId: z.string().min(1),
  description: z.string().max(200).optional(),
  amount: z.number().positive("Enter an amount greater than 0"),
  occurredOn: z.string().min(1, "Choose a date"),
});

type FormValues = z.infer<typeof formSchema>;

const todayIso = () => new Date().toISOString().slice(0, 10);

export const TransactionFormDialog = ({
  open,
  onOpenChange,
  categories,
  transaction,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryRow[];
  transaction: TransactionRow | null;
  onSaved: () => void;
}) => {
  const isEdit = !!transaction;

  const { mutateAsync: createTransaction, isPending: isCreating } =
    useCreateTransaction();
  const { mutateAsync: updateTransaction, isPending: isUpdating } =
    useUpdateTransaction();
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
      categoryId: NONE,
      description: "",
      amount: 0,
      occurredOn: todayIso(),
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

  useEffect(() => {
    if (!open) return;

    clearErrors();
    if (transaction) {
      reset({
        categoryId: transaction.category_id ?? NONE,
        description: transaction.description ?? "",
        amount: Number(transaction.amount),
        occurredOn: transaction.occurred_on,
      });
    } else {
      reset({
        categoryId: NONE,
        description: "",
        amount: 0,
        occurredOn: todayIso(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, transaction]);

  const onSubmit = async (values: FormValues) => {
    const input = {
      categoryId: values.categoryId === NONE ? null : values.categoryId,
      description: values.description,
      amount: values.amount,
      occurredOn: values.occurredOn,
    };

    const result = isEdit
      ? await updateTransaction({ id: transaction!.id, input })
      : await createTransaction(input);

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
          <DialogTitle>
            {isEdit ? "Edit transaction" : "Add transaction"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this transaction."
              : "Log a household expense."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          {errors.root && (
            <Alert variant="destructive">
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          )}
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
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="e.g. Weekly shop"
              {...register("description")}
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
              <Label htmlFor="occurredOn">Date</Label>
              <Input id="occurredOn" type="date" {...register("occurredOn")} />
              {errors.occurredOn && (
                <p className="text-sm text-destructive">
                  {errors.occurredOn.message}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Add transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
