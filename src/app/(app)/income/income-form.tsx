"use client";

import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import type { IncomeRow, Member } from "./types";
import { useCreateIncome } from "@/infrastructure/hooks/use-create-income";
import { useUpdateIncome } from "@/infrastructure/hooks/use-update-income";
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

const formSchema = z.object({
  userId: z.string().min(1, "Choose who this belongs to"),
  kind: z.enum(["wage", "other"]),
  label: z.string().max(200).optional(),
  amount: z.number().positive("Enter an amount greater than 0"),
  receivedOn: z.string().min(1, "Choose a date"),
});

type FormValues = z.infer<typeof formSchema>;

const todayIso = () => new Date().toISOString().slice(0, 10);

export const IncomeFormDialog = ({
  open,
  onOpenChange,
  members,
  income,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Member[];
  income: IncomeRow | null;
  onSaved: () => void;
}) => {
  const isEdit = !!income;

  const { mutateAsync: createIncome, isPending: isCreating } =
    useCreateIncome();
  const { mutateAsync: updateIncome, isPending: isUpdating } =
    useUpdateIncome();
  const isPending = isCreating || isUpdating;

  const memberItems = Object.fromEntries(
    members.map((member) => [member.user_id, member.display_name]),
  );
  const kindItems = { wage: "Wage", other: "Other" };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userId: members[0]?.user_id ?? "",
      kind: "wage",
      label: "",
      amount: 0,
      receivedOn: todayIso(),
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
    if (income) {
      reset({
        userId: income.user_id,
        kind: income.kind,
        label: income.label ?? "",
        amount: Number(income.amount),
        receivedOn: income.received_on,
      });
    } else {
      reset({
        userId: members[0]?.user_id ?? "",
        kind: "wage",
        label: "",
        amount: 0,
        receivedOn: todayIso(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, income]);

  const kind = useWatch({ control, name: "kind" });

  const onSubmit = async (values: FormValues) => {
    const result = isEdit
      ? await updateIncome({ id: income!.id, input: values })
      : await createIncome(values);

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
          <DialogTitle>{isEdit ? "Edit income" : "Add income"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this income entry."
              : "Log a wage entry or one-off income for a household member."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          {errors.root && (
            <Alert variant="destructive">
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label>Person</Label>
            <Controller
              control={control}
              name="userId"
              render={({ field }) => (
                <Select
                  items={memberItems}
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a person" />
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((member) => (
                      <SelectItem key={member.user_id} value={member.user_id}>
                        {member.display_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.userId && (
              <p className="text-sm text-destructive">
                {errors.userId.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Kind</Label>
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <Select
                  items={kindItems}
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="wage">Wage</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="label">Label</Label>
            <Input
              id="label"
              placeholder="e.g. August salary, Sold old bike"
              {...register("label")}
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
              {kind === "wage" && !errors.amount && (
                <p className="text-xs text-muted-foreground">
                  Annual salary, before tax
                </p>
              )}
              {errors.amount && (
                <p className="text-sm text-destructive">
                  {errors.amount.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="receivedOn">Date received</Label>
              <Input id="receivedOn" type="date" {...register("receivedOn")} />
              {errors.receivedOn && (
                <p className="text-sm text-destructive">
                  {errors.receivedOn.message}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Add income"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
