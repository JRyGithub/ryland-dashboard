"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { TodoListFormDialog } from "./todo-list-form";
import { TodoItemFormDialog } from "./todo-item-form";
import type { TodoListRow } from "./types";
import { useGetTodoLists } from "@/infrastructure/hooks/use-get-todo-lists";
import { useGetHouseholdMembers } from "@/infrastructure/hooks/use-get-household-members";
import { useDeleteTodoList } from "@/infrastructure/hooks/use-delete-todo-list";
import { useTodosRealtime } from "@/infrastructure/hooks/use-todos-realtime";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

export const TodosClient = () => {
  useTodosRealtime();
  const router = useRouter();

  const { data: lists = [] } = useGetTodoLists();
  const { data: members = [] } = useGetHouseholdMembers();
  const { mutate: deleteTodoList } = useDeleteTodoList();

  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [editingList, setEditingList] = useState<TodoListRow | null>(null);
  const [itemDialogListId, setItemDialogListId] = useState<string | null>(
    null,
  );

  const openAddListDialog = () => {
    setEditingList(null);
    setListDialogOpen(true);
  };

  const openEditListDialog = (list: TodoListRow) => {
    setEditingList(list);
    setListDialogOpen(true);
  };

  const openAddItemDialog = (listId: string) => {
    setItemDialogListId(listId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Todos</h1>
          <p className="text-sm text-muted-foreground">
            Shared lists for both of you.
          </p>
        </div>
        <Button onClick={openAddListDialog}>
          <PlusIcon data-icon="inline-start" />
          Add list
        </Button>
      </div>
      {lists.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            No lists yet — add one to start tracking tasks.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {lists.map((list) => {
            return (
              <Card
                key={list.id}
                role="link"
                tabIndex={0}
                className="cursor-pointer transition-colors hover:border-primary/50"
                onClick={() => router.push(`/todos/${list.id}`)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  router.push(`/todos/${list.id}`);
                }}
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <CardTitle className="min-w-0 flex-1 truncate text-base">
                    {list.name}
                  </CardTitle>
                  <div
                    className="flex items-center gap-1"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEditListDialog(list)}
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
                      <AlertDialogContent
                        onClick={(event) => event.stopPropagation()}
                      >
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete &quot;{list.name}&quot;?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This deletes the list and all its items. This
                            can&apos;t be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteTodoList(list.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardHeader>
                <CardContent onClick={(event) => event.stopPropagation()}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openAddItemDialog(list.id)}
                  >
                    <PlusIcon data-icon="inline-start" />
                    Add item
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      <TodoListFormDialog
        open={listDialogOpen}
        onOpenChange={setListDialogOpen}
        list={editingList}
        onSaved={() => setListDialogOpen(false)}
      />
      <TodoItemFormDialog
        open={itemDialogListId !== null}
        onOpenChange={(open) => {
          if (!open) setItemDialogListId(null);
        }}
        listId={itemDialogListId ?? ""}
        members={members}
        item={null}
        onSaved={() => setItemDialogListId(null)}
      />
    </div>
  );
};
