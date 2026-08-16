"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import type { TodoListRow } from "./types";
import { useCreateTodoList } from "@/infrastructure/hooks/use-create-todo-list";
import { useUpdateTodoList } from "@/infrastructure/hooks/use-update-todo-list";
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
import { Alert, AlertDescription } from "@/components/ui/alert";

const formSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
});

type FormValues = z.infer<typeof formSchema>;

export const TodoListFormDialog = ({
  open,
  onOpenChange,
  list,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  list: TodoListRow | null;
  onSaved: () => void;
}) => {
  const isEdit = !!list;

  const { mutateAsync: createTodoList, isPending: isCreating } =
    useCreateTodoList();
  const { mutateAsync: updateTodoList, isPending: isUpdating } =
    useUpdateTodoList();
  const isPending = isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    clearErrors,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "" },
  });

  useEffect(() => {
    if (!open) return;

    clearErrors();
    reset({ name: list?.name ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, list]);

  const onSubmit = async (values: FormValues) => {
    const result = isEdit
      ? await updateTodoList({ id: list!.id, input: values })
      : await createTodoList(values);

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
          <DialogTitle>{isEdit ? "Rename list" : "Add list"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this list's name."
              : "Create a new shared todo list."}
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
              placeholder="e.g. Groceries"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Add list"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
