"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import type { Member, TodoItemRow } from "./types";
import { useCreateTodoItem } from "@/infrastructure/hooks/use-create-todo-item";
import { useUpdateTodoItem } from "@/infrastructure/hooks/use-update-todo-item";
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

const UNASSIGNED = "unassigned";

const formSchema = z.object({
  text: z.string().trim().min(1, "Text is required").max(500),
  assignedTo: z.string().min(1),
  dueDate: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export const TodoItemFormDialog = ({
  open,
  onOpenChange,
  listId,
  members,
  item,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listId: string;
  members: Member[];
  item: TodoItemRow | null;
  onSaved: () => void;
}) => {
  const isEdit = !!item;

  const { mutateAsync: createTodoItem, isPending: isCreating } =
    useCreateTodoItem();
  const { mutateAsync: updateTodoItem, isPending: isUpdating } =
    useUpdateTodoItem();
  const isPending = isCreating || isUpdating;

  const memberItems = {
    [UNASSIGNED]: "Unassigned",
    ...Object.fromEntries(
      members.map((member) => [member.user_id, member.display_name]),
    ),
  };

  const {
    control,
    register,
    handleSubmit,
    reset,
    clearErrors,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { text: "", assignedTo: UNASSIGNED, dueDate: "" },
  });

  useEffect(() => {
    if (!open) return;

    clearErrors();
    reset({
      text: item?.text ?? "",
      assignedTo: item?.assigned_to ?? UNASSIGNED,
      dueDate: item?.due_date ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item]);

  const onSubmit = async (values: FormValues) => {
    const input = {
      listId,
      text: values.text,
      assignedTo:
        values.assignedTo === UNASSIGNED ? null : values.assignedTo,
      dueDate: values.dueDate ? values.dueDate : null,
    };

    const result = isEdit
      ? await updateTodoItem({ id: item!.id, input })
      : await createTodoItem(input);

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
          <DialogTitle>{isEdit ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this item."
              : "Add an item to this list."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          {errors.root && (
            <Alert variant="destructive">
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="text">Item</Label>
            <Input
              id="text"
              placeholder="e.g. Buy milk"
              {...register("text")}
            />
            {errors.text && (
              <p className="text-sm text-destructive">{errors.text.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Assignee</Label>
              <Controller
                control={control}
                name="assignedTo"
                render={({ field }) => (
                  <Select
                    items={memberItems}
                    value={field.value}
                    onValueChange={(value) =>
                      field.onChange(value ?? UNASSIGNED)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                      {members.map((member) => (
                        <SelectItem key={member.user_id} value={member.user_id}>
                          {member.display_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due date</Label>
              <Input id="dueDate" type="date" {...register("dueDate")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Add item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
