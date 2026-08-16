"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { TodoListFormDialog } from "../todo-list-form";
import { TodoItemFormDialog } from "../todo-item-form";
import { TodoItemRow } from "../todo-item-row";
import type { TodoItemRow as TodoItemRowType } from "../types";
import { useGetTodoLists } from "@/infrastructure/hooks/use-get-todo-lists";
import { useGetTodoItems } from "@/infrastructure/hooks/use-get-todo-items";
import { useGetHouseholdMembers } from "@/infrastructure/hooks/use-get-household-members";
import { useDeleteTodoList } from "@/infrastructure/hooks/use-delete-todo-list";
import { useTodosRealtime } from "@/infrastructure/hooks/use-todos-realtime";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

export const TodoListDetailClient = ({ listId }: { listId: string }) => {
  useTodosRealtime();
  const router = useRouter();

  const { data: lists = [] } = useGetTodoLists();
  const { data: items = [] } = useGetTodoItems();
  const { data: members = [] } = useGetHouseholdMembers();
  const { mutate: deleteTodoList } = useDeleteTodoList();

  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TodoItemRowType | null>(
    null,
  );

  const list = lists.find((candidate) => candidate.id === listId);

  const membersById = useMemo(
    () => new Map(members.map((member) => [member.user_id, member])),
    [members],
  );

  const listItems = useMemo(
    () => items.filter((item) => item.list_id === listId),
    [items, listId],
  );

  const openAddItemDialog = () => {
    setEditingItem(null);
    setItemDialogOpen(true);
  };

  const openEditItemDialog = (item: TodoItemRowType) => {
    setEditingItem(item);
    setItemDialogOpen(true);
  };

  if (!list) {
    return (
      <div className="space-y-6">
        <Link
          href="/todos"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeftIcon className="size-4" />
          Back to lists
        </Link>
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            This list no longer exists.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/todos"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeftIcon className="size-4" />
          Back to lists
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{list.name}</h1>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setRenameDialogOpen(true)}
            >
              <PencilIcon />
              <span className="sr-only">Rename</span>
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
                    Delete &quot;{list.name}&quot;?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This deletes the list and all its items. This can&apos;t
                    be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      deleteTodoList(list.id);
                      router.push("/todos");
                    }}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
      <Card>
        <CardContent className="space-y-3">
          {listItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">No items yet.</p>
          ) : (
            <ul className="space-y-3">
              {listItems.map((item) => (
                <TodoItemRow
                  key={item.id}
                  item={item}
                  assignee={
                    item.assigned_to
                      ? membersById.get(item.assigned_to)
                      : undefined
                  }
                  onEdit={() => openEditItemDialog(item)}
                />
              ))}
            </ul>
          )}
          <Button onClick={openAddItemDialog}>
            <PlusIcon data-icon="inline-start" />
            Add item
          </Button>
        </CardContent>
      </Card>
      <TodoListFormDialog
        open={renameDialogOpen}
        onOpenChange={setRenameDialogOpen}
        list={list}
        onSaved={() => setRenameDialogOpen(false)}
      />
      <TodoItemFormDialog
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        listId={listId}
        members={members}
        item={editingItem}
        onSaved={() => setItemDialogOpen(false)}
      />
    </div>
  );
};
