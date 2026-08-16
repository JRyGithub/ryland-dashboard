import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function BillsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Bills</h1>
        <p className="text-sm text-muted-foreground">
          Recurring and one-off bills, with due dates and paid status
          (spec.md §7.4).
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Coming in phase 4</CardTitle>
          <CardDescription>
            Bill list with due dates, mark-as-paid toggle, upcoming view.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
