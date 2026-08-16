"use client";

import { PencilIcon, Trash2Icon } from "lucide-react";

import type { Member, TodoItemRow as TodoItemRowType } from "./types";
import { useSetTodoItemDone } from "@/infrastructure/hooks/use-set-todo-item-done";
import { useDeleteTodoItem } from "@/infrastructure/hooks/use-delete-todo-item";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export const TodoItemRow = ({
  item,
  assignee,
  onEdit,
}: {
  item: TodoItemRowType;
  assignee: Member | undefined;
  onEdit: () => void;
}) => {
  const {
    mutate: setTodoItemDone,
    isPending: isTogglingDone,
    variables: togglingVars,
  } = useSetTodoItemDone();
  const {
    mutate: deleteTodoItem,
    isPending: isDeleting,
    variables: deletingId,
  } = useDeleteTodoItem();

  const isTogglingThisItem = isTogglingDone && togglingVars?.id === item.id;
  const isDeletingThisItem = isDeleting && deletingId === item.id;

  const toggleDone = () => {
    if (isTogglingThisItem) return;
    setTodoItemDone({ id: item.id, isDone: !item.is_done });
  };

  return (
    <li
      className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-2 odd:bg-muted/40"
      onClick={toggleDone}
    >
      <div onClick={(event) => event.stopPropagation()}>
        <Checkbox
          checked={item.is_done}
          disabled={isTogglingThisItem}
          onCheckedChange={toggleDone}
        />
      </div>
      <div className="flex-1 space-y-1">
        <p
          className={cn(
            "text-sm",
            item.is_done && "text-muted-foreground line-through",
          )}
        >
          {item.text}
        </p>
        {(assignee || item.due_date) && (
          <div className="flex flex-wrap gap-1.5">
            {assignee && (
              <Badge variant="secondary">{assignee.display_name}</Badge>
            )}
            {item.due_date && (
              <Badge variant="outline">Due {item.due_date}</Badge>
            )}
          </div>
        )}
      </div>
      <div
        className="flex items-center gap-1"
        onClick={(event) => event.stopPropagation()}
      >
        <Button variant="ghost" size="icon-sm" onClick={onEdit}>
          <PencilIcon />
          <span className="sr-only">Edit</span>
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={isDeletingThisItem}
          onClick={() => deleteTodoItem(item.id)}
        >
          <Trash2Icon />
          <span className="sr-only">Delete</span>
        </Button>
      </div>
    </li>
  );
};
