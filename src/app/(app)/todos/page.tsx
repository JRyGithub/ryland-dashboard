import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function TodosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Todos</h1>
        <p className="text-sm text-muted-foreground">
          Shared lists for both of you (spec.md §7.5).
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Coming in phase 5</CardTitle>
          <CardDescription>
            Multiple named lists, add/check off/delete items, optional
            assignee and due date.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
