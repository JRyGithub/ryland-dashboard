"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArchiveIcon, ArchiveRestoreIcon, PencilIcon, PlusIcon } from "lucide-react";

import type { CategoryRow } from "./types";
import { CATEGORY_COLOR_PALETTE, getCategoryColor } from "@/lib/category-colors";
import { useCreateCategory } from "@/infrastructure/hooks/use-create-category";
import { useUpdateCategory } from "@/infrastructure/hooks/use-update-category";
import { useSetCategoryArchived } from "@/infrastructure/hooks/use-set-category-archived";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  name: z.string().trim().min(1, "Name is required").max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid color"),
});

type FormValues = z.infer<typeof formSchema>;

const CategoryFormDialog = ({
  open,
  onOpenChange,
  category,
  defaultColor,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: CategoryRow | null;
  defaultColor: string;
  onSaved: () => void;
}) => {
  const isEdit = !!category;

  const { mutateAsync: createCategory, isPending: isCreating } =
    useCreateCategory();
  const { mutateAsync: updateCategory, isPending: isUpdating } =
    useUpdateCategory();
  const isPending = isCreating || isUpdating;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", color: defaultColor },
  });
  const {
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
    reset({
      name: category?.name ?? "",
      color: category?.color ?? defaultColor,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category]);

  const onSubmit = async (values: FormValues) => {
    const result = isEdit
      ? await updateCategory({ id: category!.id, input: values })
      : await createCategory(values);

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
          <DialogTitle>{isEdit ? "Edit category" : "Add category"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this category's name or color."
              : "Create a category for expenditures."}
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
          <div className="space-y-2">
            <Label htmlFor="color">Color</Label>
            <div className="flex items-center gap-2">
              <Input
                id="color"
                type="color"
                className="h-8 w-14 p-1"
                {...register("color")}
              />
              <span className="text-sm text-muted-foreground">
                Or pick a preset
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_PALETTE.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="size-6 rounded-full border-2 border-border"
                  style={{ backgroundColor: preset }}
                  onClick={() => form.setValue("color", preset)}
                  aria-label={`Use color ${preset}`}
                />
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Add category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export const CategoryManager = ({
  categories,
}: {
  categories: CategoryRow[];
}) => {
  const { mutate: setArchived, isPending: isArchiving, variables: archivingVars } =
    useSetCategoryArchived();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(
    null,
  );

  const openAddDialog = () => {
    setEditingCategory(null);
    setDialogOpen(true);
  };

  const openEditDialog = (category: CategoryRow) => {
    setEditingCategory(category);
    setDialogOpen(true);
  };

  const nextDefaultColor =
    CATEGORY_COLOR_PALETTE[categories.length % CATEGORY_COLOR_PALETTE.length];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Categories</CardTitle>
        <Button variant="outline" size="sm" onClick={openAddDialog}>
          <PlusIcon data-icon="inline-start" />
          Add category
        </Button>
      </CardHeader>
      <CardContent>
        {categories.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No categories yet — add one to start tagging transactions.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.map((category, index) => (
              <div
                key={category.id}
                className="flex items-center gap-2 rounded-none border-2 border-border px-2.5 py-1.5"
              >
                <span
                  className="size-3 rounded-full"
                  style={{
                    backgroundColor: getCategoryColor(category.color, index),
                  }}
                />
                <span className="text-sm">{category.name}</span>
                {category.is_archived && (
                  <Badge variant="secondary">Archived</Badge>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => openEditDialog(category)}
                >
                  <PencilIcon />
                  <span className="sr-only">Edit</span>
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={
                    isArchiving && archivingVars?.id === category.id
                  }
                  onClick={() =>
                    setArchived({
                      id: category.id,
                      isArchived: !category.is_archived,
                    })
                  }
                >
                  {category.is_archived ? (
                    <ArchiveRestoreIcon />
                  ) : (
                    <ArchiveIcon />
                  )}
                  <span className="sr-only">
                    {category.is_archived ? "Unarchive" : "Archive"}
                  </span>
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      <CategoryFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editingCategory}
        defaultColor={nextDefaultColor}
        onSaved={() => setDialogOpen(false)}
      />
    </Card>
  );
};
