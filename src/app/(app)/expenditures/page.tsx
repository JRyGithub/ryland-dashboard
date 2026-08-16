import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ExpendituresPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Expenditures</h1>
        <p className="text-sm text-muted-foreground">
          Log and categorize household transactions (spec.md §7.3).
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Coming in phase 3</CardTitle>
          <CardDescription>
            Filterable transaction table, add/edit/delete form, category
            management.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
